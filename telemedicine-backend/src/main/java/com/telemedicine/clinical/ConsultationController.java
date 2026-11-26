package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.dto.ConsultationDto;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/consultations")
public class ConsultationController {

    @Autowired private ConsultationService consultationService;

    /** Doctor creates a consultation for a specific patient */
    @PostMapping("/patient/{patientId}")
    @PreAuthorize("hasRole('DOCTOR') and @appointmentSecurity.canModifyPatientRecord(principal.id, #patientId)")
    public ResponseEntity<ApiResponse<Consultation>> createConsultation(
            @PathVariable String patientId,
            @RequestBody ConsultationDto dto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationService.createConsultation(userDetails.getId(), patientId, dto));
    }

    /** Doctor fetches a single consultation by ID (for wizard pre-population) */
    @GetMapping("/{consultationId}")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('PATIENT') or hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<Consultation>> getConsultationById(
            @PathVariable String consultationId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationService.getConsultationById(consultationId, userDetails.getId(), userDetails.getRole()));
    }

    /** Doctor updates an existing consultation */
    @PutMapping("/{consultationId}")
    @PreAuthorize("hasRole('DOCTOR') and @appointmentSecurity.canModifyConsultation(principal.id, #consultationId)")
    public ResponseEntity<ApiResponse<Consultation>> updateConsultation(
            @PathVariable String consultationId,
            @RequestBody ConsultationDto dto,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationService.updateConsultation(consultationId, userDetails.getId(), dto));
    }

    /** Patient views their own consultation history */
    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<Consultation>>> getMyConsultations(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationService.getPatientConsultations(userDetails.getId()));
    }

    /** Doctor views a specific patient's consultations (must have a relationship) */
    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasRole('DOCTOR') and @appointmentSecurity.canViewPatient(principal.id, #patientId)")
    public ResponseEntity<ApiResponse<List<Consultation>>> getPatientConsultations(
            @PathVariable String patientId) {
        return ResponseEntity.ok(consultationService.getPatientConsultations(patientId));
    }

    /** Doctor views all their own consultations */
    @GetMapping("/doctor/my")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Consultation>>> getDoctorConsultations(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationService.getDoctorConsultations(userDetails.getId()));
    }

    /** Doctor views their scheduled queue */
    @GetMapping("/doctor/queue")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Consultation>>> getDoctorQueue(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationService.getDoctorQueue(userDetails.getId()));
    }
}
