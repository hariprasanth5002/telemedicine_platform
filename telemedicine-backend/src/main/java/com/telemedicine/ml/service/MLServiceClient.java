package com.telemedicine.ml.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.telemedicine.ml.dto.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

/**
 * HTTP client service communicating with the Python FastAPI ML service.
 */
@Slf4j
@Service
public class MLServiceClient {

    private final RestTemplate restTemplate;
    private final ObjectMapper objectMapper = new ObjectMapper();

    @Value("${ml.service.base-url:http://localhost:8001}")
    private String mlServiceBaseUrl;

    public MLServiceClient() {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(5000);
        factory.setReadTimeout(30000);
        this.restTemplate = new RestTemplate(factory);
    }

    public boolean isHealthy() {
        try {
            ResponseEntity<String> resp = restTemplate.getForEntity(mlServiceBaseUrl + "/health", String.class);
            return resp.getStatusCode().is2xxSuccessful();
        } catch (Exception e) {
            return false;
        }
    }

    /**
     * Calls /predict/{disease} with structured clinical features.
     *
     * @param disease  "diabetes", "heart", or "ckd"
     * @param features Clinical feature map (model-specific)
     * @param includeExplanation Whether to request SHAP explanations
     * @return Prediction response or fallback on failure
     */
    public MLPredictionResponse predict(String disease, Map<String, Object> features, boolean includeExplanation) {
        String endpoint = "/predict/" + disease.toLowerCase();
        String url = mlServiceBaseUrl + endpoint;

        log.info("[ML] Request → {}", disease);
        log.info("[ML] Endpoint → {}", endpoint);

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(features, headers);

        try {
            ResponseEntity<String> response = restTemplate.exchange(
                    url, HttpMethod.POST, entity, String.class);

            log.info("[ML] Response status → {}", response.getStatusCode().value());
            String rawJson = response.getBody();
            log.info("[ML] Raw response from {}:\n{}", endpoint, rawJson);

            if (rawJson != null && !rawJson.isBlank()) {
                MLPredictionResponse parsed = objectMapper.readValue(rawJson, MLPredictionResponse.class);
                log.info("[ML] Deserialization → SUCCESS");
                log.info("[ML] Parsed response:\n    disease={}\n    model={}\n    prediction={}\n    probability={}\n    risk={}\n    confidence={}\n    mlAvailable={}",
                        parsed.getDisease(), parsed.getModel(), parsed.getPrediction(),
                        parsed.getProbability(), parsed.getRisk(), parsed.getConfidence(), parsed.isMlAvailable());
                return parsed;
            } else {
                log.warn("[ML] Empty response body received from {}", endpoint);
                return buildUnavailablePrediction(disease);
            }
        } catch (ResourceAccessException e) {
            log.error("[ML] Service unreachable at {}: {}", url, e.getMessage());
            log.error("[ML] Deserialization → FAILED");
            return buildUnavailablePrediction(disease);
        } catch (Exception e) {
            log.error("[ML] Prediction / deserialization failed for {}: {}", disease, e.getMessage(), e);
            log.error("[ML] Deserialization → FAILED");
            return buildUnavailablePrediction(disease);
        }
    }

    public MLPythonResponse predictDiabetes(DiabetesMLRequest request) {
        MLPredictionResponse res = predict("diabetes", objectMapper.convertValue(request, Map.class), false);
        return MLPythonResponse.builder()
                .disease(res.getDisease())
                .prediction(String.valueOf(res.getPrediction()))
                .probability(res.getProbability())
                .risk(res.getRisk())
                .build();
    }

    public MLPythonResponse predictHeart(HeartMLRequest request) {
        MLPredictionResponse res = predict("heart", objectMapper.convertValue(request, Map.class), false);
        return MLPythonResponse.builder()
                .disease(res.getDisease())
                .prediction(String.valueOf(res.getPrediction()))
                .probability(res.getProbability())
                .risk(res.getRisk())
                .build();
    }

    public MLPythonResponse predictCkd(CkdMLRequest request) {
        MLPredictionResponse res = predict("ckd", objectMapper.convertValue(request, Map.class), false);
        return MLPythonResponse.builder()
                .disease(res.getDisease())
                .prediction(String.valueOf(res.getPrediction()))
                .probability(res.getProbability())
                .risk(res.getRisk())
                .build();
    }

    public TriageResponse triage(String symptoms) {
        if (symptoms == null || symptoms.isBlank()) {
            return TriageResponse.builder()
                    .isEmergency(false)
                    .urgencyLevel("NORMAL")
                    .guidance("")
                    .proceedToModel(true)
                    .build();
        }

        String lower = symptoms.toLowerCase();

        boolean critical = lower.contains("chest pain") || lower.contains("can't breathe")
                || lower.contains("cannot breathe") || lower.contains("heart attack")
                || lower.contains("stroke") || lower.contains("unconscious")
                || lower.contains("not breathing") || lower.contains("severe bleeding")
                || lower.contains("coughing blood") || lower.contains("sudden numbness")
                || lower.contains("paralysis") || lower.contains("sudden weakness");

        if (critical) {
            return TriageResponse.builder()
                    .isEmergency(true)
                    .urgencyLevel("CRITICAL")
                    .guidance("Severe chest pain can be an emergency. Please seek immediate medical care or contact your local emergency service now.")
                    .proceedToModel(false)
                    .build();
        }

        return TriageResponse.builder()
                .isEmergency(false)
                .urgencyLevel("NORMAL")
                .guidance("")
                .proceedToModel(true)
                .build();
    }

    private MLPredictionResponse buildUnavailablePrediction(String disease) {
        return MLPredictionResponse.builder()
                .disease(disease.toUpperCase())
                .model("UNKNOWN")
                .prediction(0)
                .probability(0.0)
                .risk("UNKNOWN")
                .confidence(0.0)
                .mlAvailable(false)
                .build();
    }
}
