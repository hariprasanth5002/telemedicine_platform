package com.telemedicine.appointment;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Appointment;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/appointments")
public class AppointmentController {

    @Autowired
    private AppointmentService appointmentService;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT') or hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<Appointment>> createAppointment(
            @RequestBody Appointment appointment,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        String patientId = appointment.getPatientId() != null && userDetails.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_HEALTH_WORKER"))
                ? appointment.getPatientId() : userDetails.getId();
        return ResponseEntity.ok(appointmentService.createAppointment(appointment, patientId));
    }

    @GetMapping("/patient/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getPatientAppointments(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(appointmentService.getPatientAppointments(userDetails.getId()));
    }

    @GetMapping("/doctor/my")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getDoctorAppointments(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String date,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(appointmentService.getDoctorAppointments(userDetails.getId(), status, date));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<Appointment>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(appointmentService.updateStatus(id, body.get("status"), body.get("cancellationReason")));
    }
}
