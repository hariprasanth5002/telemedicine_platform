package com.telemedicine.wearable;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.security.UserDetailsImpl;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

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


    @GetMapping("/devices")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<java.util.List<WearablePairingStatusResponse>>> getPatientDevices(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        var devices = pairingService.getPatientDevices(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.<java.util.List<WearablePairingStatusResponse>>builder()
                .success(true).message("Patient wearable devices").data(devices).build());
    }

    @DeleteMapping("/devices/{deviceId}")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<Void>> removeDevice(
            @PathVariable String deviceId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        pairingService.deactivateDevice(userDetails.getId(), deviceId);
        return ResponseEntity.ok(ApiResponse.<Void>builder()
                .success(true).message("Wearable gateway disconnected. Historical readings were preserved.").build());
    }

    @PostMapping("/devices/unpair")
    public ResponseEntity<ApiResponse<Void>> unpairFromGateway(
            @RequestHeader("X-Device-Token") String deviceToken) {
        pairingService.deactivateDeviceByCredential(deviceToken);
        return ResponseEntity.ok(ApiResponse.<Void>builder()
                .success(true).message("Gateway disconnected. Historical readings were preserved.").build());
    }

    @GetMapping("/pairing-status")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<WearablePairingStatusResponse>> getPairingStatus(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        WearablePairingStatusResponse status = pairingService.getPairingStatus(userDetails.getId());
        return ResponseEntity.ok(ApiResponse.<WearablePairingStatusResponse>builder()
                .success(true)
                .message(status.isPaired() ? "Wearable device is paired." : "No wearable device is paired.")
                .data(status)
                .build());
    }

    @PostMapping("/pair")
    public ResponseEntity<ApiResponse<WearablePairResponse>> pairDevice(
            @Valid @RequestBody WearablePairRequest request) {

        WearablePairResponse result = pairingService.redeemToken(request);

        return ResponseEntity.ok(ApiResponse.<WearablePairResponse>builder()
                .success(true)
                .message("Wearable device paired successfully.")
                .data(result)
                .build());
    }
}
