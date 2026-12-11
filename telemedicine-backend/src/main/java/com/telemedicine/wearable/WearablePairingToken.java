package com.telemedicine.wearable;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "wearable_pairing_tokens")
public class WearablePairingToken {

    @Id
    private String id;

    private String patientUserId;

    private String patientId;

    // SHA-256 hash only; the raw token is returned once and never stored.
    private String tokenHash;

    private Instant createdAt;

    private Instant expiresAt;

    // Reserved for the future single-use token exchange endpoint.
    private Instant usedAt;

    private Instant revokedAt;
}
