package com.telemedicine.ml.service;

import com.telemedicine.ml.dto.ModelReadinessResponse;
import com.telemedicine.ml.dto.PatientContextResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ModelReadinessService {

    @Autowired
    private PatientContextService patientContextService;

    public ModelReadinessResponse evaluateReadiness(String patientId, String query) {
        PatientContextResponse contextResponse = patientContextService.buildPatientContext(patientId, query);
        PatientContextResponse.FeatureAvailability availability = contextResponse.getFeatureAvailability();

        Map<String, ModelReadinessResponse.ModelReadiness> models = new HashMap<>();

        if (availability != null) {
            models.put("diabetes", evaluateModelReadiness(availability.getDiabetes()));
            models.put("heart_disease", evaluateModelReadiness(availability.getHeart_disease()));
            models.put("ckd", evaluateModelReadiness(availability.getCkd()));
        }

        return ModelReadinessResponse.builder()
                .patientId(patientId)
                .query(query)
                .models(models)
                .build();
    }

    private ModelReadinessResponse.ModelReadiness evaluateModelReadiness(PatientContextResponse.ModelFeatures modelFeatures) {
        if (modelFeatures == null) {
            return ModelReadinessResponse.ModelReadiness.builder()
                    .ready(false)
                    .availableFeatures(List.of())
                    .derivableFeatures(List.of())
                    .missingRequiredFeatures(List.of())
                    .build();
        }

        List<String> available = modelFeatures.getAvailable() != null ? modelFeatures.getAvailable() : List.of();
        List<String> derivable = modelFeatures.getDerivable() != null ? modelFeatures.getDerivable() : List.of();
        List<String> missing = modelFeatures.getMissing() != null ? modelFeatures.getMissing() : List.of();

        // Model is ready only if there are no missing required features
        boolean isReady = missing.isEmpty();

        return ModelReadinessResponse.ModelReadiness.builder()
                .ready(isReady)
                .availableFeatures(available)
                .derivableFeatures(derivable)
                .missingRequiredFeatures(missing)
                .build();
    }
}
