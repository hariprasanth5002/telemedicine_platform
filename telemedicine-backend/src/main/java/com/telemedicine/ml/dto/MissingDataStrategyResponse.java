package com.telemedicine.ml.dto;

import lombok.Builder;
import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class MissingDataStrategyResponse {
    private String patientId;
    private String query;
    private Map<String, ModelMissingData> models;

    @Data
    @Builder
    public static class ModelMissingData {
        private boolean ready;
        private List<FeatureStrategy> missingData;
    }

    @Data
    @Builder
    public static class FeatureStrategy {
        private String feature;
        private String method;
        private String reason;
    }
}
