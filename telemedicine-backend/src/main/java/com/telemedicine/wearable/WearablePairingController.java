package com.telemedicine.wearable;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/wearable")
public class WearablePairingController {

    private final WearablePairingService pairingService;

    public WearablePairingController(WearablePairingService pairingService) {
        this.pairingService = pairingService;
    }

    @PostMapping("/pairing-token")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<WearablePairingTokenResponse>> generatePairingToken(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {

        WearablePairingTokenResponse token = pairingService.generateToken(userDetails.getId());

        return ResponseEntity.ok(ApiResponse.<WearablePairingTokenResponse>builder()
                .success(true)
                .message("Wearable pairing token generated. It expires in 5 minutes.")
                .data(token)
                .build());
    }
}
