package com.telemedicine.ml.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Full CDSS assessment response returned to the frontend,
 * combining prediction, triage, and recommended action.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CDSSResponse {
    private MLPredictionResponse prediction;
    private TriageResponse triage;
    private String recommendedAction;
    private String consultationPriority; // NORMAL, MODERATE, HIGH, EMERGENCY
}
