package com.telemedicine.wearable;

import lombok.Builder;
import lombok.Data;

import java.time.Instant;

@Data
@Builder
public class WearablePairingStatusResponse {
    private boolean paired;
    private String deviceId;
    private String patientId;
    private String deviceName;
    private Instant pairedAt;
    private String status;
    private Instant lastSeenAt;
    private Instant deactivatedAt;
    private String connectionStatus;
}
