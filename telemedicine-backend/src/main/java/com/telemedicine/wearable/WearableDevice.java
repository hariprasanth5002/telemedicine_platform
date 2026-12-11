package com.telemedicine.wearable;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@Document(collection = "wearable_devices")
public class WearableDevice {
    @Id private String id;
    private String patientUserId;
    private String patientId;
    private String deviceName;
    private String credentialHash;
    private Instant pairedAt;
    private Instant lastSeenAt;
    private boolean active;
    private Instant deactivatedAt;
}
