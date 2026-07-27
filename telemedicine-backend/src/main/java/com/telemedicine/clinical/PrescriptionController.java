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
    @PreAuthorize("hasRole('DOCTOR') and @appointmentSecurity.canModifyPatientRecord(principal.id, #prescription.patientId)")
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

    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasRole('PATIENT') or (hasRole('DOCTOR') and @appointmentSecurity.canViewPatient(principal.id, #patientId))")
    public ResponseEntity<ApiResponse<List<Prescription>>> getPatientPrescriptions(@PathVariable String patientId) {
        return ResponseEntity.ok(prescriptionService.getPatientPrescriptions(patientId));
    }

    @GetMapping("/consultation/{consultationId}")
    public ResponseEntity<ApiResponse<List<Prescription>>> getConsultationPrescriptions(@PathVariable String consultationId) {
        return ResponseEntity.ok(prescriptionService.getConsultationPrescriptions(consultationId));
    }
}
