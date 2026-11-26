package com.telemedicine.ml.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Collections;
import java.util.List;

/**
 * Standard ML response contract shared across Diabetes, Heart, and CKD models.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class MLPredictionResponse {
    private String disease;
    private String model;
    private int prediction;
    private double probability;
    private String risk;
    private double confidence;

    @JsonProperty("mlAvailable")
    @Builder.Default
    private boolean mlAvailable = true;

    // Compatibility helpers
    public int getClassValue() {
        return prediction;
    }

    public String getModelVersion() {
        return model != null ? model : "1.0";
    }

    public String getDisclaimer() {
        return "Automated screening prediction. Not a definitive diagnosis.";
    }

    public List<TopFactor> getTopFactors() {
        return Collections.emptyList();
    }
}
