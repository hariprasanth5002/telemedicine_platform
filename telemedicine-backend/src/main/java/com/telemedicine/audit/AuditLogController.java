package com.telemedicine.audit;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.AuditLog;
import com.telemedicine.common.entity.AuditLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/audit-logs")
public class AuditLogController {

    @Autowired
    private AuditLogRepository auditLogRepository;

    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasRole('DOCTOR') or (hasRole('PATIENT') and #patientId == principal.id)")
    public ResponseEntity<ApiResponse<List<AuditLog>>> getByPatient(@PathVariable String patientId) {
        return ResponseEntity.ok(ApiResponse.<List<AuditLog>>builder()
                .success(true)
                .data(auditLogRepository.findByPatientIdOrderByTimestampDesc(patientId))
                .build());
    }

    @GetMapping("/appointment/{appointmentId}")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<AuditLog>>> getByAppointment(@PathVariable String appointmentId) {
        return ResponseEntity.ok(ApiResponse.<List<AuditLog>>builder()
                .success(true)
                .data(auditLogRepository.findByAppointmentIdOrderByTimestampDesc(appointmentId))
                .build());
    }

    @GetMapping("/doctor/{doctorId}")
    @PreAuthorize("hasRole('DOCTOR') and #doctorId == principal.id")
    public ResponseEntity<ApiResponse<List<AuditLog>>> getByDoctor(@PathVariable String doctorId) {
        return ResponseEntity.ok(ApiResponse.<List<AuditLog>>builder()
                .success(true)
                .data(auditLogRepository.findByDoctorIdOrderByTimestampDesc(doctorId))
                .build());
    }
}