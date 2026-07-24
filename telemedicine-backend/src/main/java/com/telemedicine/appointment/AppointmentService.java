package com.telemedicine.appointment;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Appointment;
import com.telemedicine.common.entity.AppointmentRepository;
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

    public ApiResponse<Appointment> createAppointment(Appointment appointment, String patientId) {
        appointment.setPatientId(patientId);
        if (appointment.getStatus() == null) {
            appointment.setStatus("REQUESTED");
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
        Appointment appointment = appointmentRepository.findById(appointmentId).orElseThrow();
        appointment.setStatus(status);
        if (cancellationReason != null) {
            appointment.setCancellationReason(cancellationReason);
        }
        Appointment saved = appointmentRepository.save(appointment);

        if (saved.getPatientId() != null) {
            notificationService.notifyAppointmentStatus(saved.getPatientId(), status, saved.getId());
        }
        return ApiResponse.<Appointment>builder().success(true).data(saved).build();
    }
}
