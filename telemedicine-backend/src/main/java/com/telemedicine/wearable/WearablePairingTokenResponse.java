package com.telemedicine.wearable;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WearablePairingTokenResponse {
    private String pairingToken;
    private Instant expiresAt;
    private long expiresInSeconds;
}
