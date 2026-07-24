package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.ConsultationRequest;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/consultation-requests")
public class ConsultationRequestController {

    @Autowired
    private ConsultationRequestService consultationRequestService;

    /** Patient books a consultation */
    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<ConsultationRequest>> createRequest(
            @RequestBody ConsultationRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationRequestService.createRequest(request, userDetails.getId()));
    }

    /** Patient views their own requests */
    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<ConsultationRequest>>> getMyRequests(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationRequestService.getPatientRequests(userDetails.getId()));
    }

    /** Doctor views pending requests directed to them */
    @GetMapping("/doctor/pending")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<ConsultationRequest>>> getDoctorPendingRequests(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(consultationRequestService.getDoctorRequests(userDetails.getId()));
    }

    /** Doctor accepts or rejects a request */
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<ConsultationRequest>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        String status = body.get("status");
        return ResponseEntity.ok(consultationRequestService.updateStatus(id, status, userDetails.getId()));
    }
}
