package com.telemedicine.ml.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * Request payload sent from Spring Boot to the Python ML service.
 * Contains only the structured clinical features required by the
 * specific disease model — never authentication tokens or passwords.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MLPredictionRequest {
    /** Disease model to invoke: "diabetes", "heart", or "ckd". */
    private String disease;

    /** Clinical feature map keyed by model feature names. */
    private Map<String, Object> features;

    /** Whether to request SHAP explanations from the ML service. */
    @Builder.Default
    private boolean includeExplanation = false;
}
