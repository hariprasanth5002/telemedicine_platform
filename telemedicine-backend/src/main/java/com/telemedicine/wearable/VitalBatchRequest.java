package com.telemedicine.wearable;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.Data;
import java.time.Instant;
import java.util.List;

@Data
public class VitalBatchRequest {
    @NotEmpty @Size(max = 100)
    private List<@Valid Reading> readings;

    @Data
    public static class Reading {
        @NotBlank private String readingId;
        @NotNull private Instant recordedAt;
        @DecimalMin("25.0") @DecimalMax("240.0") private Double heartRate;
        @DecimalMin("50.0") @DecimalMax("100.0") private Double spo2;
        @DecimalMin("25.0") @DecimalMax("45.0") private Double temperatureC;
        @DecimalMin("1.0") @DecimalMax("60.0") private Double respiratoryRate;
        @Min(0) @Max(100000) private Integer steps;
        @NotBlank @Pattern(regexp = "SIMULATOR|BLE") private String source;
    }
}
