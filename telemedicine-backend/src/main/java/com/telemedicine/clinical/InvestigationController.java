package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.InvestigationRequest;
import com.telemedicine.common.entity.InvestigationRequestRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/investigations")
public class InvestigationController {

    @Autowired
    private InvestigationRequestRepository investigationRequestRepository;

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<InvestigationRequest>> orderInvestigation(
            @RequestBody InvestigationRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        request.setDoctorId(userDetails.getId());
        request.setStatus("ORDERED");
        InvestigationRequest saved = investigationRequestRepository.save(request);
        return ResponseEntity.ok(ApiResponse.<InvestigationRequest>builder().success(true).data(saved).build());
    }

    @GetMapping("/patient/{patientId}")
    public ResponseEntity<ApiResponse<List<InvestigationRequest>>> getPatientInvestigations(@PathVariable String patientId) {
        return ResponseEntity.ok(ApiResponse.<List<InvestigationRequest>>builder()
                .success(true)
                .data(investigationRequestRepository.findByPatientIdOrderByCreatedAtDesc(patientId))
                .build());
    }

    @PatchMapping("/{id}/upload-result")
    public ResponseEntity<ApiResponse<InvestigationRequest>> attachFile(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        InvestigationRequest req = investigationRequestRepository.findById(id).orElseThrow();
        req.setResultFileId(body.get("fileId"));
        req.setStatus("REPORT_UPLOADED");
        InvestigationRequest saved = investigationRequestRepository.save(req);
        return ResponseEntity.ok(ApiResponse.<InvestigationRequest>builder().success(true).data(saved).build());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<InvestigationRequest>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        InvestigationRequest req = investigationRequestRepository.findById(id).orElseThrow();
        req.setStatus(body.get("status"));
        InvestigationRequest saved = investigationRequestRepository.save(req);
        return ResponseEntity.ok(ApiResponse.<InvestigationRequest>builder().success(true).data(saved).build());
    }
}
