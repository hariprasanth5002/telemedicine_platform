package com.telemedicine.wearable;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.security.UserDetailsImpl;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import java.time.Instant;

@RestController
@RequestMapping("/api/v1/wearable/readings")
public class WearableVitalsController {
    private final WearableVitalsService service;
    public WearableVitalsController(WearableVitalsService service) { this.service = service; }

    @PostMapping("/batch")
    public ResponseEntity<ApiResponse<VitalReadingsResponse>> ingest(
            @RequestHeader("X-Device-Token") String deviceToken,
            @Valid @RequestBody VitalBatchRequest request) {
        VitalReadingsResponse result = service.ingest(deviceToken, request);
        return ResponseEntity.ok(ApiResponse.<VitalReadingsResponse>builder().success(true)
                .message("Vital readings stored").data(result).build());
    }

    @GetMapping("/latest")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<VitalReadingsResponse>> latest(
            @AuthenticationPrincipal UserDetailsImpl user) {
        VitalReadingsResponse result = service.latest(user.getId());
        return ResponseEntity.ok(ApiResponse.<VitalReadingsResponse>builder().success(true)
                .message("Latest vital readings").data(result).build());
    }

    @GetMapping("/history")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<VitalReadingsResponse>> history(
            @AuthenticationPrincipal UserDetailsImpl user,
            @RequestParam(defaultValue = "7") int days) {
        VitalReadingsResponse result = service.history(user.getId(), Math.max(1, Math.min(days, 30)));
        return ResponseEntity.ok(ApiResponse.<VitalReadingsResponse>builder().success(true)
                .message("Vital reading history").data(result).build());
    }
}
