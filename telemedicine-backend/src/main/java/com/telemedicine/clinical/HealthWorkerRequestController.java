package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthWorkerRequest;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/health-worker-requests")
public class HealthWorkerRequestController {

    @Autowired
    private HealthWorkerRequestService healthWorkerRequestService;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> createRequest(
            @RequestBody HealthWorkerRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(healthWorkerRequestService.createRequest(request, userDetails.getId()));
    }

    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> getMyRequests(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(healthWorkerRequestService.getPatientRequests(userDetails.getId()));
    }

    @GetMapping("/pending")
    @PreAuthorize("hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> getPendingRequests() {
        return ResponseEntity.ok(healthWorkerRequestService.getPendingRequests());
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body) {
        return ResponseEntity.ok(healthWorkerRequestService.updateStatus(id, body.get("status")));
    }
}
