package com.telemedicine.ml.dto;

import lombok.Builder;
import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class ModelReadinessResponse {
    private String patientId;
    private String query;
    private Map<String, ModelReadiness> models;

    @Data
    @Builder
    public static class ModelReadiness {
        private boolean ready;
        private List<String> availableFeatures;
        private List<String> derivableFeatures;
        private List<String> missingRequiredFeatures;
    }
}
