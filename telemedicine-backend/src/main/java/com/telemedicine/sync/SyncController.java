package com.telemedicine.sync;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Date;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/sync")
public class SyncController {

    @Autowired
    private SyncService syncService;

    /**
     * Lightweight health check for offline reachability detection.
     */
    @GetMapping("/health")
    public ResponseEntity<Map<String, Object>> healthCheck() {
        return ResponseEntity.ok(Map.of(
                "status", "UP",
                "service", "telemedicine-sync-api",
                "timestamp", new Date()
        ));
    }

    /**
     * Push offline outbox operations to backend.
     * Enforces backend authorization and role checking.
     */
    @PostMapping("/push")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<ApiResponse<SyncPushResponse>> pushSync(
            @RequestBody SyncPushRequest request,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {

        if (userDetails == null) {
            return ResponseEntity.status(401).body(
                    ApiResponse.<SyncPushResponse>builder()
                            .success(false)
                            .message("Authentication required for sync push")
                            .build()
            );
        }

        SyncPushResponse response = syncService.processSyncPush(request, userDetails);
        return ResponseEntity.ok(
                ApiResponse.<SyncPushResponse>builder()
                        .success(true)
                        .data(response)
                        .message("Sync batch processed (" + response.getSuccessful().size() + " succeeded, " + response.getFailed().size() + " failed)")
                        .build()
        );
    }
}
