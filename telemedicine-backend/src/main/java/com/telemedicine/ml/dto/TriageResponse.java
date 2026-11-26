package com.telemedicine.ml.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Response DTO for the Safety Triage layer from the ML service.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TriageResponse {
    private boolean isEmergency;
    private String urgencyLevel;
    private String guidance;
    private boolean proceedToModel;
}
