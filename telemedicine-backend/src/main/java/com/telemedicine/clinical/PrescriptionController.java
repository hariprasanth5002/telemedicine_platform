package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Prescription;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.List;

@RestController
@RequestMapping("/api/v1/prescriptions")
public class PrescriptionController {

    @Autowired
    private PrescriptionService prescriptionService;

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<Prescription>> createPrescription(
            @RequestBody Prescription prescription,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        prescription.setDoctorId(userDetails.getId());
        if (prescription.getPrescriptionDate() == null) {
            prescription.setPrescriptionDate(new Date());
        }
        return ResponseEntity.ok(prescriptionService.createPrescription(prescription));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR') or hasRole('HEALTH_WORKER') or hasRole('PHARMACY') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Prescription>> getPrescriptionById(@PathVariable String id) {
        return ResponseEntity.ok(prescriptionService.getPrescriptionById(id));
    }

    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR') or hasRole('HEALTH_WORKER') or hasRole('PHARMACY') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<Prescription>>> getPatientPrescriptions(@PathVariable String patientId) {
        return ResponseEntity.ok(prescriptionService.getPatientPrescriptions(patientId));
    }

    @GetMapping("/consultation/{consultationId}")
    public ResponseEntity<ApiResponse<List<Prescription>>> getConsultationPrescriptions(@PathVariable String consultationId) {
        return ResponseEntity.ok(prescriptionService.getConsultationPrescriptions(consultationId));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DOCTOR') and @appointmentSecurity.canModifyPrescription(principal.id, #id)")
    public ResponseEntity<ApiResponse<Prescription>> updatePrescription(
            @PathVariable String id,
            @RequestBody Prescription prescription,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(prescriptionService.updatePrescription(id, prescription, userDetails.getId()));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('DOCTOR') and @appointmentSecurity.canModifyPrescription(principal.id, #id)")
    public ResponseEntity<ApiResponse<Void>> deletePrescription(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(prescriptionService.deletePrescription(id));
    }
}
