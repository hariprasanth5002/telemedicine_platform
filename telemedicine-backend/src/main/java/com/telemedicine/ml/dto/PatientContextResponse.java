package com.telemedicine.ml.dto;

import lombok.Builder;
import lombok.Data;
import java.util.List;
import java.util.Map;

@Data
@Builder
public class PatientContextResponse {
    private String patientId;
    private String query;
    private Map<String, Object> context;
    private FeatureAvailability featureAvailability;

    @Data
    @Builder
    public static class FeatureAvailability {
        private ModelFeatures diabetes;
        private ModelFeatures heart_disease;
        private ModelFeatures ckd;
    }

    @Data
    @Builder
    public static class ModelFeatures {
        private List<String> available;
        private List<String> derivable;
        private List<String> missing;
    }
}
