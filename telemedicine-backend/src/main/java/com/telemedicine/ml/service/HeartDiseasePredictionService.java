package com.telemedicine.ml.service;

import com.telemedicine.ml.dto.MLPredictionResponse;
import com.telemedicine.ml.dto.MLPredictionResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

@Slf4j
@Service
public class HeartDiseasePredictionService {

    @Autowired
    private MLServiceClient mlServiceClient;

    public MLPredictionResult assess(Map<String, Object> patientContext, String userQuery) {
        try {
            log.info("[ML HEART] preparing_features");
            Map<String, Object> features = new HashMap<>();

            // 1. Age
            double age = 50.0;
            Object ageObj = patientContext != null ? patientContext.get("age") : null;
            if (ageObj instanceof Number num) {
                age = num.doubleValue();
            } else if (ageObj != null) {
                try { age = Double.parseDouble(ageObj.toString()); } catch (Exception ignored) {}
            }
            features.put("age", age);

            // 2. Sex (Male / Female)
            String gender = (patientContext != null && patientContext.get("gender") != null) ? patientContext.get("gender").toString() : "Male";
            features.put("sex", gender.equalsIgnoreCase("Female") ? "Female" : "Male");

            // 3. Chest Pain Type (cp)
            String queryLower = userQuery != null ? userQuery.toLowerCase() : "";
            if (queryLower.contains("atypical")) {
                features.put("cp", "atypical angina");
            } else if (queryLower.contains("non-anginal") || queryLower.contains("non anginal")) {
                features.put("cp", "non-anginal");
            } else if (queryLower.contains("asymptomatic") || queryLower.contains("no pain")) {
                features.put("cp", "asymptomatic");
            } else {
                features.put("cp", "typical angina");
            }

            // Validate essential features: Blood Pressure and Blood Sugar must be recorded
            Object bpObj = patientContext != null ? patientContext.get("bloodPressure") : null;
            Object sugarObj = patientContext != null ? patientContext.get("sugar") : null;

            if (bpObj == null || bpObj.toString().trim().isEmpty() ||
                sugarObj == null || sugarObj.toString().trim().isEmpty()) {
                log.warn("[ML HEART] Decision aborted: essential vital features (bloodPressure and/or sugar) are not recorded.");
                return MLPredictionResult.builder()
                        .disease("HEART")
                        .modelName("XGBOOST")
                        .executed(false)
                        .risk("UNKNOWN")
                        .probability(0.0)
                        .note("Automated risk assessment unavailable: essential vital signs (Blood Pressure and/or Blood Sugar) are not recorded.")
                        .build();
            }

            // 4. Resting Blood Pressure (trestbps)
            double trestbps;
            String bpStr = bpObj.toString().trim();
            if (bpStr.contains("/")) {
                trestbps = Double.parseDouble(bpStr.split("/")[0].trim());
            } else {
                trestbps = Double.parseDouble(bpStr.replaceAll("[^0-9.]", "").trim());
            }
            features.put("trestbps", trestbps);

            // 5. Cholesterol (chol)
            features.put("chol", 200.0);

            // 6. Fasting Blood Sugar > 120 (fbs)
            double sugar;
            if (sugarObj instanceof Number sNum) {
                sugar = sNum.doubleValue();
            } else {
                sugar = Double.parseDouble(sugarObj.toString().replaceAll("[^0-9.]", "").trim());
            }
            features.put("fbs", sugar > 120 ? "True" : "False");

            // 7. Resting ECG (restecg)
            features.put("restecg", "normal");

            // 8. Max Heart Rate / Pulse (thalch)
            double thalch = 140.0;
            Object pulseObj = patientContext != null ? patientContext.get("pulse") : null;
            if (pulseObj instanceof Number pNum) {
                thalch = pNum.doubleValue();
            } else if (pulseObj != null) {
                try { thalch = Double.parseDouble(pulseObj.toString().replaceAll("[^0-9.]", "").trim()); } catch (Exception ignored) {}
            }
            features.put("thalch", thalch);

            // 9. Exercise Induced Angina (exang)
            features.put("exang", (queryLower.contains("exercise") || queryLower.contains("walking")) ? "True" : "False");

            // 10. ST Depression (oldpeak)
            features.put("oldpeak", 1.0);

            // 11. Slope
            features.put("slope", "flat");

            // 12. Major vessels (ca)
            features.put("ca", 0);

            // 13. Thal
            features.put("thal", "normal");

            log.info("[ML HEART] request_payload={}", features);

            MLPredictionResponse resp = mlServiceClient.predict("heart", features, false);

            log.info("[ML HEART] response_status={}", (resp != null && resp.isMlAvailable()) ? "200 OK" : "UNAVAILABLE");
            if (resp != null) {
                log.info("[ML HEART] prediction={} (probability={}% risk={})", resp.getPrediction(), resp.getProbability(), resp.getRisk());
            }

            if (resp != null && resp.isMlAvailable()) {
                return MLPredictionResult.builder()
                        .disease("HEART")
                        .modelName(resp.getModel() != null ? resp.getModel() : "XGBOOST")
                        .prediction(resp.getPrediction() == 1 ? "Heart Disease" : "No Heart Disease")
                        .probability(resp.getProbability())
                        .risk(resp.getRisk())
                        .classCode(resp.getPrediction())
                        .executed(true)
                        .note("Evaluated with Heart Disease XGBoost pipeline.")
                        .build();
            }
        } catch (Exception e) {
            log.error("[ML HEART] prediction error: {}", e.getMessage(), e);
        }

        return MLPredictionResult.builder()
                .disease("HEART")
                .modelName("XGBOOST")
                .executed(false)
                .risk("UNKNOWN")
                .probability(0.0)
                .note("Automated risk assessment unavailable because required clinical data is missing.")
                .build();
    }
}
