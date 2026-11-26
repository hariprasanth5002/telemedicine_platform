package com.telemedicine.appointment;

import com.telemedicine.audit.AuditLogService;
import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.dto.WorkspaceStateDto;
import com.telemedicine.common.entity.Appointment;
import com.telemedicine.common.entity.AppointmentRepository;
import com.telemedicine.common.entity.LocationInfo;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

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

        // ── Home Visit: resolve visit location ─────────────────────────────────────────
        if ("HOME_VISIT".equals(appointment.getConsultationType())) {
            // If the patient supplied a custom location for this visit, validate it.
            // Otherwise, fall back to the patient's saved home location.
            LocationInfo loc = appointment.getVisitLocation();
            boolean isCustom = Boolean.TRUE.equals(appointment.getIsCustomLocation());

            if (isCustom && loc != null && loc.hasValidCoordinates()) {
                // Validate custom location coordinates
                if (!loc.isComplete()) {
                    throw new RuntimeException("Custom visit location must have a valid address and coordinates.");
                }
                appointment.setIsCustomLocation(true);
            } else {
                // Auto-populate from patient's saved home location
                User patient = userRepository.findById(patientId)
                        .orElseThrow(() -> new RuntimeException("Patient not found."));
                LocationInfo homeLocation = patient.getRoleSpecificDetails() != null
                        ? patient.getRoleSpecificDetails().getHomeLocation()
                        : null;

                if (homeLocation != null && homeLocation.hasAddress()) {
                    appointment.setVisitLocation(homeLocation);
                    appointment.setIsCustomLocation(false);
                } else if (loc != null && loc.hasAddress()) {
                    // Partial location provided (e.g., address-only, no coords)
                    appointment.setIsCustomLocation(true);
                } else {
                    throw new RuntimeException(
                            "A visit address is required for Home Visits. " +
                            "Please set your home location in your profile or provide one for this visit.");
                }
            }
        }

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

            // Generate a unique room name for Video Consultations
            if ("VIDEO_CONSULTATION".equals(appt.getConsultationType())) {
                String uniqueRoomName = appt.getId() + "-" + UUID.randomUUID().toString();
                appt.setVideoRoomName(uniqueRoomName);
            }

            Appointment saved = appointmentRepository.save(appt);
            notificationService.notifyPatientConfirmed(appt.getDoctorId(), patientId, saved.getId(),
                    saved.getScheduledDate(), saved.getScheduledTime());
            // Additional video-specific confirmation notification to BOTH parties
            if ("VIDEO_CONSULTATION".equals(saved.getConsultationType())) {
                notificationService.notifyVideoConsultationConfirmed(
                        saved.getDoctorId(), patientId, saved.getId(),
                        saved.getScheduledDate(), saved.getScheduledTime());
            }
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

        try {
            LocalDateTime scheduledDateTime = getScheduledDateTime(appt);
            if (scheduledDateTime != null && LocalDateTime.now().isAfter(scheduledDateTime.plusMinutes(30))) {
                appt.setStatus("EXPIRED");
                appt.setCancellationReason("Automatically expired: Not started within 30 minutes of scheduled time.");
                appt.setCancelledBy("SYSTEM");
                appointmentRepository.save(appt);
                throw new RuntimeException("Appointment expired: It is more than 30 minutes past the scheduled start time.");
            }
        } catch (Exception e) {
            if (e.getMessage().startsWith("Appointment expired")) throw e;
            System.err.println("Failed to parse time during start check: " + appt.getScheduledTime());
        }

        appt.setStatus("ONGOING");
        appt.setActualStartTime(Instant.now());
        Appointment saved = appointmentRepository.save(appt);

        notificationService.notifyAppointmentOngoing(appt.getPatientId(), saved.getId());
        // Video-specific: notify both parties the session is live
        if ("VIDEO_CONSULTATION".equals(saved.getConsultationType())) {
            notificationService.notifyVideoConsultationStarted(
                    saved.getDoctorId(), saved.getPatientId(), saved.getId());
        }

        return ApiResponse.<Appointment>builder().success(true)
                .message("Appointment is now ongoing.").data(saved).build();
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 5. Doctor completes the appointment (ONGOING → COMPLETED)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<Appointment> completeAppointment(String appointmentId, String doctorId) {
        Appointment appt = findById(appointmentId);
        assertDoctor(appt, doctorId);

        if (!List.of("ONGOING", "CONFIRMED").contains(appt.getStatus())) {
            throw new RuntimeException("Only ONGOING or CONFIRMED appointments can be completed.");
        }
        // Record start time if not already set (e.g. video consultation that skipped explicit start)
        if (appt.getActualStartTime() == null) {
            appt.setActualStartTime(Instant.now());
        }
        appt.setStatus("COMPLETED");
        appt.setActualEndTime(Instant.now());
        Appointment saved = appointmentRepository.save(appt);

        notificationService.notifyAppointmentCompleted(appt.getPatientId(), saved.getId());
        // Video-specific: notify both parties the consultation is fully closed
        if ("VIDEO_CONSULTATION".equals(saved.getConsultationType())) {
            notificationService.notifyVideoConsultationCompleted(
                    saved.getDoctorId(), saved.getPatientId(), saved.getId());
        }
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

    public ApiResponse<WorkspaceStateDto> getWorkspaceState(String doctorId, String patientId) {
        List<Appointment> patientAppts = appointmentRepository.findByDoctorIdAndPatientId(doctorId, patientId);
        Instant now = Instant.now();
        String foundState = "READ_ONLY";
        Appointment targetAppt = null;
        long remaining = 0;

        // 1. Check for ONGOING
        for (Appointment appt : patientAppts) {
            if ("ONGOING".equals(appt.getStatus())) {
                foundState = "ONGOING";
                targetAppt = appt;
                break;
            }
        }

        // 2. Check for READY or UPCOMING (must be CONFIRMED)
        if ("READ_ONLY".equals(foundState)) {
            // Find CONFIRMED appointment today
            LocalDate today = LocalDate.now(ZoneId.of("Asia/Kolkata"));
            Appointment confirmedAppt = null;
            for (Appointment appt : patientAppts) {
                if ("CONFIRMED".equals(appt.getStatus()) && today.equals(appt.getScheduledDate())) {
                    confirmedAppt = appt;
                    break;
                }
            }
            if (confirmedAppt != null) {
                LocalDateTime scheduledDateTime = getScheduledDateTime(confirmedAppt);
                if (scheduledDateTime != null) {
                    Instant scheduledInstant = scheduledDateTime.atZone(ZoneId.of("Asia/Kolkata")).toInstant();
                    long diffSeconds = now.getEpochSecond() - scheduledInstant.getEpochSecond();
                    
                    if (diffSeconds >= 0 && diffSeconds <= 30 * 60) {
                        foundState = "READY_TO_START";
                        targetAppt = confirmedAppt;
                    } else if (diffSeconds < 0) {
                        foundState = "UPCOMING";
                        targetAppt = confirmedAppt;
                    }
                }
            }
        }

        // 3. Check for EDITING_WINDOW (must be COMPLETED within 30 mins)
        if ("READ_ONLY".equals(foundState)) {
            for (Appointment appt : patientAppts) {
                if ("COMPLETED".equals(appt.getStatus()) && appt.getActualEndTime() != null) {
                    long diffSeconds = now.getEpochSecond() - appt.getActualEndTime().getEpochSecond();
                    if (diffSeconds >= 0 && diffSeconds < 30 * 60) {
                        foundState = "EDITING_WINDOW";
                        targetAppt = appt;
                        remaining = (30 * 60) - diffSeconds;
                        break;
                    }
                }
            }
        }

        WorkspaceStateDto dto = WorkspaceStateDto.builder()
                .state(foundState)
                .appointmentId(targetAppt != null ? targetAppt.getId() : null)
                .timeRemainingSeconds(remaining)
                .serverTime(now)
                .build();
        
        return ApiResponse.<WorkspaceStateDto>builder().success(true).data(dto).build();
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
        if (!appt.getPatientId().equals(patientId)) {
            throw new RuntimeException("Unauthorized: This appointment belongs to another patient.");
        }
    }

    private LocalDateTime getScheduledDateTime(Appointment appt) {
        if (appt.getScheduledDate() == null || appt.getScheduledTime() == null) {
            return null;
        }
        DateTimeFormatter formatter = new DateTimeFormatterBuilder()
                .parseCaseInsensitive()
                .appendPattern("h:mm a")
                .toFormatter(Locale.ENGLISH);
        LocalTime scheduledTime = LocalTime.parse(appt.getScheduledTime(), formatter);
        return LocalDateTime.of(appt.getScheduledDate(), scheduledTime);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Secure Video Room Access
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<String> getVideoRoomName(String appointmentId, String userId, boolean isDoctor) {
        Appointment appt = findById(appointmentId);

        // 1. Ownership check
        if (isDoctor) {
            if (!userId.equals(appt.getDoctorId())) {
                throw new RuntimeException("Unauthorized to access this room.");
            }
        } else {
            if (!userId.equals(appt.getPatientId())) {
                throw new RuntimeException("Unauthorized to access this room.");
            }
        }

        // 2. Consultation type check
        if (!"VIDEO_CONSULTATION".equals(appt.getConsultationType())) {
            throw new RuntimeException("This appointment is not a video consultation.");
        }

        // 3. Status check
        if (!List.of("CONFIRMED", "ONGOING").contains(appt.getStatus())) {
            throw new RuntimeException("The video consultation is no longer active (Status: " + appt.getStatus() + ").");
        }

        // 4. Time constraints
        LocalDate today = LocalDate.now();
        if (appt.getScheduledDate().isAfter(today)) {
            throw new RuntimeException("It is too early to join this consultation.");
        }

        if (appt.getScheduledDate().equals(today) && appt.getScheduledTime() != null) {
            try {
                LocalDateTime scheduledDateTime = getScheduledDateTime(appt);
                LocalDateTime now = LocalDateTime.now();

                if (now.isBefore(scheduledDateTime)) {
                    long minutesUntil = java.time.Duration.between(now, scheduledDateTime).toMinutes();
                    long allowedMinutes = isDoctor ? 15 : 10;
                    if (minutesUntil > allowedMinutes) {
                        throw new RuntimeException(String.format("You can only join %d minutes before the scheduled time. Please wait %d more minutes.", allowedMinutes, (minutesUntil - allowedMinutes)));
                    }
                }
            } catch (Exception e) {
                // If parsing fails, fall back to letting them in since it's the right day,
                // or we could throw. But better to allow than block completely due to a format issue.
                System.err.println("Failed to parse scheduled time: " + appt.getScheduledTime());
            }
        }

        return ApiResponse.<String>builder()
                .success(true)
                .message("Room access granted.")
                .data(appt.getVideoRoomName())
                .build();
    }
}
