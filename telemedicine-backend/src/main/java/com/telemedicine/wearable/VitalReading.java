package com.telemedicine.wearable;

import lombok.*;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;
import java.time.Instant;

@Data @Builder @NoArgsConstructor @AllArgsConstructor
@Document(collection = "vital_readings")
public class VitalReading {
    @Id private String id;
    @Indexed private String patientUserId;
    private String patientId;
    @Indexed private String deviceId;
    @Indexed private Instant recordedAt;
    private Double heartRate;
    private Double spo2;
    private Double temperatureC;
    private Double respiratoryRate;
    private Integer steps;
    private String source;
    private Instant receivedAt;
}
