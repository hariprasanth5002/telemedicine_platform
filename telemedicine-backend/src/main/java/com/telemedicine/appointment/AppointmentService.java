package com.telemedicine.appointment;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Appointment;
import com.telemedicine.common.entity.AppointmentRepository;
import com.telemedicine.audit.AuditLogService;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class AppointmentService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private AuditLogService auditLogService;

    public ApiResponse<Appointment> createAppointment(Appointment appointment, String patientId) {
        appointment.setPatientId(patientId);
        if (appointment.getStatus() == null) {
            appointment.setStatus("PENDING");
        }
        Appointment saved = appointmentRepository.save(appointment);
        
        if (saved.getDoctorId() != null) {
            notificationService.notifyAppointmentBooked(patientId, saved.getDoctorId(), saved.getId());
        }
        return ApiResponse.<Appointment>builder().success(true).data(saved).build();
    }

    public ApiResponse<List<Appointment>> getPatientAppointments(String patientId) {
        return ApiResponse.<List<Appointment>>builder()
                .success(true)
                .data(appointmentRepository.findByPatientIdOrderByAppointmentDateDesc(patientId))
                .build();
    }

    public ApiResponse<List<Appointment>> getDoctorAppointments(String doctorId, String status, String dateStr) {
        if (dateStr != null && !dateStr.isEmpty()) {
            LocalDate date = LocalDate.parse(dateStr);
            return ApiResponse.<List<Appointment>>builder()
                    .success(true)
                    .data(appointmentRepository.findByDoctorIdAndAppointmentDate(doctorId, date))
                    .build();
        }
        if (status != null && !status.isEmpty()) {
            return ApiResponse.<List<Appointment>>builder()
                    .success(true)
                    .data(appointmentRepository.findByDoctorIdAndStatusOrderByAppointmentDateDesc(doctorId, status))
                    .build();
        }
        return ApiResponse.<List<Appointment>>builder()
                .success(true)
                .data(appointmentRepository.findByDoctorIdOrderByAppointmentDateDesc(doctorId))
                .build();
    }

    public ApiResponse<Appointment> updateStatus(String appointmentId, String status, String cancellationReason) {
        Appointment appointment = appointmentRepository.findById(appointmentId).orElseThrow(() -> new RuntimeException("Appointment not found"));
        
        String currentStatus = appointment.getStatus() != null ? appointment.getStatus() : "PENDING";
        
        if ("CANCELLED".equals(currentStatus) || "COMPLETED".equals(currentStatus)) {
            throw new RuntimeException("Cannot update a completed or cancelled appointment");
        }

        // Enforce state transitions
        if ("ACCEPTED".equals(status)) {
            if (!"PENDING".equals(currentStatus)) {
                throw new RuntimeException("Only PENDING appointments can be ACCEPTED");
            }
        } else if ("ACTIVE".equals(status)) {
            if (!"ACCEPTED".equals(currentStatus)) {
                throw new RuntimeException("Only ACCEPTED appointments can become ACTIVE");
            }
        } else if ("COMPLETED".equals(status)) {
            if (!"ACTIVE".equals(currentStatus)) {
                throw new RuntimeException("Only ACTIVE appointments can be COMPLETED");
            }
        } else if ("CANCELLED".equals(status)) {
            // CANCELLED is allowed from PENDING or ACCEPTED
            if (!"PENDING".equals(currentStatus) && !"ACCEPTED".equals(currentStatus)) {
                throw new RuntimeException("Cannot cancel an active or completed appointment");
            }
        }

        appointment.setStatus(status);
        if (cancellationReason != null) {
            appointment.setCancellationReason(cancellationReason);
        }
        Appointment saved = appointmentRepository.save(appointment);

        if (saved.getPatientId() != null) {
            // Specific notifications for key lifecycle events
            if ("ACCEPTED".equals(status)) {
                notificationService.notifyAppointmentAccepted(saved.getPatientId(), saved.getId());
            } else if ("COMPLETED".equals(status)) {
                notificationService.notifyAppointmentCompleted(saved.getPatientId(), saved.getId());
            } else {
                notificationService.notifyAppointmentStatus(saved.getPatientId(), status, saved.getId());
            }

            // Audit log for ACCEPTED and COMPLETED
            if ("ACCEPTED".equals(status) || "COMPLETED".equals(status) || "CANCELLED".equals(status)) {
                auditLogService.logAction(
                        saved.getDoctorId(),
                        saved.getPatientId(),
                        saved.getId(),
                        "APPOINTMENT_" + status,
                        currentStatus,
                        status
                );
            }
        }
        return ApiResponse.<Appointment>builder().success(true).data(saved).build();
    }
}
