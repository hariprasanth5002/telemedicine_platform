package com.telemedicine.ml.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Represents a single SHAP-based feature contribution from the ML service.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class TopFactor {
    private String feature;
    private double contribution;
    private String direction; // "increases_risk" or "decreases_risk"
}
