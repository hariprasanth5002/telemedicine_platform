package com.telemedicine.appointment;

import com.telemedicine.audit.AuditLogService;
import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Appointment;
import com.telemedicine.common.entity.AppointmentRepository;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Service
public class AppointmentService {

    // ── Active statuses for double-booking / schedule checks ─────────────────
    private static final List<String> ACTIVE_STATUSES = List.of(
            "PENDING_PATIENT_CONFIRMATION", "CONFIRMED", "ONGOING"
    );

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private NotificationService notificationService;
    @Autowired private AuditLogService auditLogService;
    @Autowired private UserRepository userRepository;

    // ─────────────────────────────────────────────────────────────────────────
    // 1. Patient submits an appointment request
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> requestAppointment(Appointment appointment, String patientId) {
        if (appointment.getDoctorId() == null || appointment.getDoctorId().isBlank()) {
            throw new RuntimeException("Doctor ID is required.");
        }
        if (appointment.getConsultationType() == null || appointment.getConsultationType().isBlank()) {
            throw new RuntimeException("Consultation type is required.");
        }
        if (appointment.getReasonForConsultation() == null || appointment.getReasonForConsultation().isBlank()) {
            throw new RuntimeException("Reason for consultation is required.");
        }

        appointment.setPatientId(patientId);
        appointment.setStatus("REQUESTED");
        Appointment saved = appointmentRepository.save(appointment);

        // Notify the doctor
        notificationService.notifyNewAppointmentRequest(saved.getDoctorId(), patientId, saved.getId());

        auditLogService.logAction(patientId, patientId, saved.getId(),
                "APPOINTMENT_REQUESTED", null, "REQUESTED");

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment request submitted successfully.")
                .data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. Doctor schedules the appointment (assigns date + time)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> scheduleAppointment(String appointmentId, String doctorId,
                                                         ScheduleRequest req) {
        Appointment appt = findById(appointmentId);
        assertDoctor(appt, doctorId);

        if (!"REQUESTED".equals(appt.getStatus()) && !"RESCHEDULED".equals(appt.getStatus())) {
            throw new RuntimeException("Only REQUESTED appointments can be scheduled.");
        }
        if (req.getScheduledDate() == null) {
            throw new RuntimeException("Scheduled date is required.");
        }
        if (req.getScheduledTime() == null || req.getScheduledTime().isBlank()) {
            throw new RuntimeException("Scheduled time is required.");
        }
        if (req.getScheduledDate().isBefore(LocalDate.now())) {
            throw new RuntimeException("Scheduled date cannot be in the past.");
        }

        // Double-booking guard
        List<Appointment> conflicts = appointmentRepository
                .findByDoctorIdAndScheduledDateAndScheduledTime(
                        doctorId, req.getScheduledDate(), req.getScheduledTime());
        boolean hasConflict = conflicts.stream()
                .anyMatch(c -> !c.getId().equals(appointmentId)
                        && ACTIVE_STATUSES.contains(c.getStatus()));
        if (hasConflict) {
            throw new RuntimeException(
                    "You already have an appointment at " + req.getScheduledTime()
                    + " on " + req.getScheduledDate() + ". Please choose a different time.");
        }

        appt.setScheduledDate(req.getScheduledDate());
        appt.setScheduledTime(req.getScheduledTime());
        if (req.getDoctorInstructions() != null) {
            appt.setDoctorInstructions(req.getDoctorInstructions());
        }
        appt.setStatus("PENDING_PATIENT_CONFIRMATION");
        Appointment saved = appointmentRepository.save(appt);

        // Notify patient
        notificationService.notifyAppointmentScheduled(appt.getPatientId(), doctorId, saved.getId(),
                req.getScheduledDate(), req.getScheduledTime());

        auditLogService.logAction(doctorId, appt.getPatientId(), saved.getId(),
                "APPOINTMENT_SCHEDULED", "REQUESTED", "PENDING_PATIENT_CONFIRMATION");

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment scheduled. Awaiting patient confirmation.")
                .data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 3. Patient confirms or declines the scheduled appointment
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> patientRespond(String appointmentId, String patientId,
                                                    boolean accepted, String reason) {
        Appointment appt = findById(appointmentId);
        assertPatient(appt, patientId);

        if (!"PENDING_PATIENT_CONFIRMATION".equals(appt.getStatus())) {
            throw new RuntimeException("This appointment is not awaiting your confirmation.");
        }

        if (accepted) {
            appt.setStatus("CONFIRMED");
            Appointment saved = appointmentRepository.save(appt);
            notificationService.notifyPatientConfirmed(appt.getDoctorId(), patientId, saved.getId(),
                    saved.getScheduledDate(), saved.getScheduledTime());
            auditLogService.logAction(patientId, patientId, saved.getId(),
                    "APPOINTMENT_CONFIRMED", "PENDING_PATIENT_CONFIRMATION", "CONFIRMED");
            return ApiResponse.<Appointment>builder().success(true)
                    .message("Appointment confirmed.").data(saved).build();
        } else {
            appt.setStatus("DECLINED");
            appt.setCancellationReason(reason);
            appt.setCancelledBy("PATIENT");
            Appointment saved = appointmentRepository.save(appt);
            notificationService.notifyPatientDeclined(appt.getDoctorId(), patientId, saved.getId());
            auditLogService.logAction(patientId, patientId, saved.getId(),
                    "APPOINTMENT_DECLINED", "PENDING_PATIENT_CONFIRMATION", "DECLINED");
            return ApiResponse.<Appointment>builder().success(true)
                    .message("Appointment declined.").data(saved).build();
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 4. Doctor starts the appointment (CONFIRMED → ONGOING)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> startAppointment(String appointmentId, String doctorId) {
        Appointment appt = findById(appointmentId);
        assertDoctor(appt, doctorId);

        if (!"CONFIRMED".equals(appt.getStatus())) {
            throw new RuntimeException("Only CONFIRMED appointments can be started.");
        }
        appt.setStatus("ONGOING");
        Appointment saved = appointmentRepository.save(appt);

        notificationService.notifyAppointmentOngoing(appt.getPatientId(), saved.getId());

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment is now ongoing.").data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 5. Doctor completes the appointment (ONGOING → COMPLETED)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> completeAppointment(String appointmentId, String doctorId) {
        Appointment appt = findById(appointmentId);
        assertDoctor(appt, doctorId);

        if (!"ONGOING".equals(appt.getStatus())) {
            throw new RuntimeException("Only ONGOING appointments can be completed.");
        }
        appt.setStatus("COMPLETED");
        Appointment saved = appointmentRepository.save(appt);

        notificationService.notifyAppointmentCompleted(appt.getPatientId(), saved.getId());
        auditLogService.logAction(doctorId, appt.getPatientId(), saved.getId(),
                "APPOINTMENT_COMPLETED", "ONGOING", "COMPLETED");

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment completed.").data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 6. Patient cancels (only until day before; not on appointment day)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> patientCancel(String appointmentId, String patientId, String reason) {
        Appointment appt = findById(appointmentId);
        assertPatient(appt, patientId);

        if (!List.of("CONFIRMED", "PENDING_PATIENT_CONFIRMATION", "REQUESTED").contains(appt.getStatus())) {
            throw new RuntimeException("This appointment cannot be cancelled in its current state.");
        }

        // Enforce: cannot cancel on or after the appointment day
        if (appt.getScheduledDate() != null) {
            if (!appt.getScheduledDate().isAfter(LocalDate.now())) {
                throw new RuntimeException(
                        "You cannot cancel on or after the appointment date. "
                        + "Please contact the doctor directly.");
            }
        }

        appt.setStatus("CANCELLED_BY_PATIENT");
        appt.setCancellationReason(reason);
        appt.setCancelledBy("PATIENT");
        Appointment saved = appointmentRepository.save(appt);

        notificationService.notifyAppointmentCancelledByPatient(appt.getDoctorId(), patientId, saved.getId(), reason);
        auditLogService.logAction(patientId, patientId, saved.getId(),
                "APPOINTMENT_CANCELLED_PATIENT", appt.getStatus(), "CANCELLED_BY_PATIENT");

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment cancelled.").data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 7. Doctor cancels (any time)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> doctorCancel(String appointmentId, String doctorId, String reason) {
        Appointment appt = findById(appointmentId);
        assertDoctor(appt, doctorId);

        List<String> cancellable = List.of("REQUESTED", "PENDING_PATIENT_CONFIRMATION", "CONFIRMED", "ONGOING");
        if (!cancellable.contains(appt.getStatus())) {
            throw new RuntimeException("This appointment cannot be cancelled in its current state.");
        }

        appt.setStatus("CANCELLED_BY_DOCTOR");
        appt.setCancellationReason(reason);
        appt.setCancelledBy("DOCTOR");
        Appointment saved = appointmentRepository.save(appt);

        notificationService.notifyAppointmentCancelledByDoctor(appt.getPatientId(), doctorId, saved.getId(), reason);
        auditLogService.logAction(doctorId, appt.getPatientId(), saved.getId(),
                "APPOINTMENT_CANCELLED_DOCTOR", appt.getStatus(), "CANCELLED_BY_DOCTOR");

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment cancelled.").data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 8. Doctor reschedules — resets back to PENDING_PATIENT_CONFIRMATION
    //    with new date/time; old slot is freed automatically
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> reschedule(String appointmentId, String doctorId, ScheduleRequest req) {
        Appointment appt = findById(appointmentId);
        assertDoctor(appt, doctorId);

        List<String> reschedulable = List.of("CONFIRMED", "PENDING_PATIENT_CONFIRMATION");
        if (!reschedulable.contains(appt.getStatus())) {
            throw new RuntimeException("Only CONFIRMED or PENDING_PATIENT_CONFIRMATION appointments can be rescheduled.");
        }
        if (req.getScheduledDate() == null || req.getScheduledTime() == null) {
            throw new RuntimeException("New date and time are required for rescheduling.");
        }
        if (req.getScheduledDate().isBefore(LocalDate.now())) {
            throw new RuntimeException("Rescheduled date cannot be in the past.");
        }

        // Double-booking guard (exclude this appointment itself)
        List<Appointment> conflicts = appointmentRepository
                .findByDoctorIdAndScheduledDateAndScheduledTime(
                        doctorId, req.getScheduledDate(), req.getScheduledTime());
        boolean hasConflict = conflicts.stream()
                .anyMatch(c -> !c.getId().equals(appointmentId)
                        && ACTIVE_STATUSES.contains(c.getStatus()));
        if (hasConflict) {
            throw new RuntimeException(
                    "You already have an appointment at " + req.getScheduledTime()
                    + " on " + req.getScheduledDate() + ". Please choose a different time.");
        }

        appt.setScheduledDate(req.getScheduledDate());
        appt.setScheduledTime(req.getScheduledTime());
        if (req.getDoctorInstructions() != null) {
            appt.setDoctorInstructions(req.getDoctorInstructions());
        }
        appt.setStatus("PENDING_PATIENT_CONFIRMATION");
        Appointment saved = appointmentRepository.save(appt);

        notificationService.notifyAppointmentRescheduled(appt.getPatientId(), doctorId, saved.getId(),
                req.getScheduledDate(), req.getScheduledTime());
        auditLogService.logAction(doctorId, appt.getPatientId(), saved.getId(),
                "APPOINTMENT_RESCHEDULED", appt.getStatus(), "PENDING_PATIENT_CONFIRMATION");

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment rescheduled. Awaiting patient confirmation.")
                .data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 9. Read endpoints
    // ─────────────────────────────────────────────────────────────────────────

    /** Patient: all their appointments */
    public ApiResponse<List<Appointment>> getPatientAppointments(String patientId) {
        return ApiResponse.<List<Appointment>>builder().success(true)
                .data(appointmentRepository.findByPatientIdOrderByCreatedAtDesc(patientId)).build();
    }

    /** Doctor: all requests (default) or filtered by status */
    public ApiResponse<List<Appointment>> getDoctorAppointments(String doctorId, String status) {
        List<Appointment> list = (status != null && !status.isBlank())
                ? appointmentRepository.findByDoctorIdAndStatusOrderByCreatedAtDesc(doctorId, status)
                : appointmentRepository.findByDoctorIdOrderByCreatedAtDesc(doctorId);
        return ApiResponse.<List<Appointment>>builder().success(true).data(list).build();
    }

    /** Doctor: appointments for a specific date (schedule view) */
    public ApiResponse<List<Appointment>> getDoctorDaySchedule(String doctorId, LocalDate date) {
        List<String> relevant = List.of("CONFIRMED", "ONGOING", "COMPLETED", "PENDING_PATIENT_CONFIRMATION");
        List<Appointment> list = appointmentRepository
                .findByDoctorIdAndScheduledDateAndStatusIn(doctorId, date, relevant);
        return ApiResponse.<List<Appointment>>builder().success(true).data(list).build();
    }

    /** Doctor: week view — scheduledDate between Monday and Sunday */
    public ApiResponse<List<Appointment>> getDoctorWeekSchedule(String doctorId, LocalDate weekStart) {
        LocalDate weekEnd = weekStart.plusDays(6);
        List<Appointment> list = appointmentRepository
                .findByDoctorIdAndScheduledDateBetweenOrderByScheduledDateAscScheduledTimeAsc(
                        doctorId, weekStart, weekEnd);
        return ApiResponse.<List<Appointment>>builder().success(true).data(list).build();
    }

    /** Doctor: upcoming confirmed/ongoing appointments from today */
    public ApiResponse<List<Appointment>> getDoctorUpcoming(String doctorId) {
        List<Appointment> list = appointmentRepository
                .findByDoctorIdAndScheduledDateGreaterThanEqualAndStatusInOrderByScheduledDateAscScheduledTimeAsc(
                        doctorId, LocalDate.now(), List.of("CONFIRMED", "ONGOING"));
        return ApiResponse.<List<Appointment>>builder().success(true).data(list).build();
    }

    /** Doctor: today's appointments */
    public ApiResponse<List<Appointment>> getDoctorTodayAppointments(String doctorId) {
        return getDoctorDaySchedule(doctorId, LocalDate.now());
    }

    /** Single appointment by id (accessible to both patient and doctor) */
    public ApiResponse<Appointment> getById(String id) {
        return ApiResponse.<Appointment>builder().success(true).data(findById(id)).build();
    }

    /** Doctor: get existing appointments on a given date to show when scheduling */
    public ApiResponse<List<Appointment>> getDoctorDateAppointments(String doctorId, LocalDate date) {
        List<Appointment> list = appointmentRepository
                .findByDoctorIdAndScheduledDateAndStatusIn(doctorId, date, ACTIVE_STATUSES);
        return ApiResponse.<List<Appointment>>builder().success(true).data(list).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────
    private Appointment findById(String id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Appointment not found: " + id));
    }

    private void assertDoctor(Appointment appt, String doctorId) {
        if (!doctorId.equals(appt.getDoctorId())) {
            throw new RuntimeException("You are not the doctor for this appointment.");
        }
    }

    private void assertPatient(Appointment appt, String patientId) {
        if (!patientId.equals(appt.getPatientId())) {
            throw new RuntimeException("You are not the patient for this appointment.");
        }
    }
}
