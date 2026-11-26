package com.telemedicine.ml.service;

import com.telemedicine.ml.dto.CDSSResponse;
import com.telemedicine.ml.dto.MLPredictionRequest;
import com.telemedicine.ml.dto.MLPredictionResponse;
import com.telemedicine.ml.dto.TriageResponse;
import com.telemedicine.ml.entity.MLPrediction;
import com.telemedicine.ml.entity.MLPredictionRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * Orchestrates the full CDSS flow:
 * 1. Safety triage check
 * 2. ML prediction (if safe to proceed)
 * 3. Persist result to MongoDB
 * 4. Return structured CDSSResponse
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class MLCDSSService {

    private final MLServiceClient mlServiceClient;
    private final MLPredictionRepository predictionRepository;

    /**
     * Run a full CDSS assessment for a patient.
     *
     * @param request         The disease model + clinical features
     * @param patientId       MongoDB User.id of the patient
     * @param requestedBy     MongoDB User.id of the requesting doctor (nullable)
     * @param symptomsText    Free-text symptom description for triage (nullable)
     * @return CDSSResponse combining triage, prediction, and action
     */
    public CDSSResponse assess(MLPredictionRequest request,
                               String patientId,
                               String requestedBy,
                               String symptomsText) {

        // Step 1: Safety Triage
        TriageResponse triage = mlServiceClient.triage(symptomsText);

        if (triage.isEmergency()) {
            log.warn("Emergency detected for patient={} symptoms='{}'", patientId, symptomsText);
            persistPrediction(null, triage, request, patientId, requestedBy, "EMERGENCY", "SEEK IMMEDIATE EMERGENCY CARE");
            return CDSSResponse.builder()
                    .triage(triage)
                    .prediction(null)
                    .consultationPriority("EMERGENCY")
                    .recommendedAction("SEEK IMMEDIATE EMERGENCY CARE — " + triage.getGuidance())
                    .build();
        }

        // Step 1.5: Validate Essential Features (Blood Pressure and Blood Sugar)
        if (!hasEssentialVitals(request.getFeatures())) {
            log.warn("[CDSS] Decision aborted for patient={}: essential vitals (blood pressure and/or blood sugar) are missing.", patientId);
            return CDSSResponse.builder()
                    .triage(triage)
                    .prediction(null)
                    .consultationPriority("NORMAL")
                    .recommendedAction("Automated clinical decision cannot be made because essential vital signs (Blood Pressure and/or Blood Sugar) are not recorded.")
                    .build();
        }

        // Step 2: ML Prediction
        MLPredictionResponse prediction = mlServiceClient.predict(
                request.getDisease(),
                request.getFeatures(),
                request.isIncludeExplanation()
        );

        // Step 3: Determine consultation priority
        String priority = resolvePriority(prediction);
        String action = resolveAction(prediction, priority);

        // Step 4: Persist to MongoDB
        persistPrediction(prediction, triage, request, patientId, requestedBy, priority, action);

        return CDSSResponse.builder()
                .prediction(prediction)
                .triage(triage)
                .consultationPriority(priority)
                .recommendedAction(action)
                .build();
    }

    /**
     * Retrieve all ML predictions for a given patient (most recent first).
     */
    public List<MLPrediction> getPatientHistory(String patientId) {
        return predictionRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
    }

    /**
     * Retrieve predictions for a patient filtered by disease.
     */
    public List<MLPrediction> getPatientHistoryByDisease(String patientId, String disease) {
        return predictionRepository.findByPatientIdAndDiseaseOrderByCreatedAtDesc(patientId, disease);
    }

    // -------------------------------------------------------------------------
    // Private helpers
    // -------------------------------------------------------------------------

    private String resolvePriority(MLPredictionResponse prediction) {
        if (prediction == null || "UNKNOWN".equals(prediction.getRisk())) return "UNKNOWN";
        return switch (prediction.getRisk()) {
            case "HIGH"     -> "HIGH";
            case "MODERATE" -> "MODERATE";
            default         -> "NORMAL";
        };
    }

    private String resolveAction(MLPredictionResponse prediction, String priority) {
        if (prediction == null) return "ML service unavailable. Please consult a doctor directly.";
        return switch (priority) {
            case "HIGH"    -> "Priority consultation recommended. AI assessment indicates elevated risk for " + prediction.getDisease() + ".";
            case "MODERATE"-> "Consultation recommended. Please discuss this AI assessment with your doctor.";
            default        -> "Continue regular monitoring. Risk appears low based on the current assessment.";
        };
    }

    private void persistPrediction(MLPredictionResponse prediction,
                                   TriageResponse triage,
                                   MLPredictionRequest request,
                                   String patientId,
                                   String requestedBy,
                                   String priority,
                                   String action) {
        try {
            MLPrediction.MLPredictionBuilder builder = MLPrediction.builder()
                    .patientId(patientId)
                    .requestedBy(requestedBy)
                    .disease(request.getDisease())
                    .inputFeatures(request.getFeatures())
                    .consultationPriority(priority)
                    .recommendedAction(action)
                    .isEmergency(triage != null && triage.isEmergency());

            if (prediction != null) {
                builder.prediction(String.valueOf(prediction.getPrediction()))
                        .classValue(prediction.getClassValue())
                        .probability(prediction.getProbability())
                        .risk(prediction.getRisk())
                        .modelVersion(prediction.getModelVersion())
                        .disclaimer(prediction.getDisclaimer())
                        .topFactors(prediction.getTopFactors() == null ? List.of() :
                                prediction.getTopFactors().stream()
                                        .map(f -> Map.of(
                                                "feature", (Object) f.getFeature(),
                                                "contribution", f.getContribution(),
                                                "direction", f.getDirection()))
                                        .collect(Collectors.toList()));
            }

            predictionRepository.save(builder.build());
            log.info("Persisted ML prediction for patient={} disease={}", patientId, request.getDisease());
        } catch (Exception e) {
            log.error("Failed to persist ML prediction for patient={}: {}", patientId, e.getMessage());
        }
    }

    private boolean hasEssentialVitals(Map<String, Object> features) {
        if (features == null || features.isEmpty()) return false;

        boolean hasBp = (features.containsKey("bloodPressure") && features.get("bloodPressure") != null && !features.get("bloodPressure").toString().trim().isEmpty())
                || (features.containsKey("trestbps") && features.get("trestbps") != null && !features.get("trestbps").toString().trim().isEmpty())
                || (features.containsKey("bp") && features.get("bp") != null && !features.get("bp").toString().trim().isEmpty())
                || (features.containsKey("BloodPressure") && features.get("BloodPressure") != null && !features.get("BloodPressure").toString().trim().isEmpty());

        boolean hasSugar = (features.containsKey("sugar") && features.get("sugar") != null && !features.get("sugar").toString().trim().isEmpty())
                || (features.containsKey("fbs") && features.get("fbs") != null && !features.get("fbs").toString().trim().isEmpty())
                || (features.containsKey("Glucose") && features.get("Glucose") != null && !features.get("Glucose").toString().trim().isEmpty())
                || (features.containsKey("bgr") && features.get("bgr") != null && !features.get("bgr").toString().trim().isEmpty());

        return hasBp && hasSugar;
    }
}
