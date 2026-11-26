package com.telemedicine.ml.service;

import com.telemedicine.ml.dto.MLPredictionResponse;
import com.telemedicine.ml.dto.MLPredictionResult;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.HashMap;
import java.util.Map;

@Slf4j
@Service
public class CKDPredictionService {

    @Autowired
    private MLServiceClient mlServiceClient;

    public MLPredictionResult assess(Map<String, Object> patientContext, String userQuery) {
        try {
            Map<String, Object> features = new HashMap<>();

            // 1. Age
            double age = 48.0;
            Object ageObj = patientContext.get("age");
            if (ageObj instanceof Number num) {
                age = num.doubleValue();
            } else if (ageObj != null) {
                try { age = Double.parseDouble(ageObj.toString()); } catch (Exception ignored) {}
            }
            features.put("age", age);

            // Validate essential features: Blood Pressure and Blood Sugar must be recorded
            Object bpObj = patientContext != null ? patientContext.get("bloodPressure") : null;
            Object sugarObj = patientContext != null ? patientContext.get("sugar") : null;

            if (bpObj == null || bpObj.toString().trim().isEmpty() ||
                sugarObj == null || sugarObj.toString().trim().isEmpty()) {
                log.warn("[ML CKD] Decision aborted: essential vitals (bloodPressure and/or sugar) are not recorded.");
                return MLPredictionResult.builder()
                        .disease("CKD")
                        .modelName("RANDOM_FOREST")
                        .executed(false)
                        .risk("UNKNOWN")
                        .probability(0.0)
                        .note("Automated risk assessment unavailable: essential vital signs (Blood Pressure and/or Blood Sugar) are not recorded.")
                        .build();
            }

            // 2. Blood Pressure (Diastolic)
            double bp = 80.0;
            String bpStr = bpObj.toString().trim();
            if (bpStr.contains("/")) {
                try { bp = Double.parseDouble(bpStr.split("/")[1].trim()); } catch (Exception ignored) {}
            } else {
                try { bp = Double.parseDouble(bpStr.replaceAll("[^0-9.]", "").trim()); } catch (Exception ignored) {}
            }
            features.put("bp", bp);

            // 3. Blood Glucose / Sugar (bgr)
            double bgr;
            if (sugarObj instanceof Number sNum) {
                bgr = sNum.doubleValue();
            } else {
                bgr = Double.parseDouble(sugarObj.toString().replaceAll("[^0-9.]", "").trim());
            }
            features.put("bgr", bgr);

            features.put("sg", 1.020);
            features.put("al", 0.0);
            features.put("su", 0.0);
            features.put("bu", 36.0);
            features.put("sc", 1.1);
            features.put("sod", 138.0);
            features.put("pot", 4.5);
            features.put("hemo", 15.0);
            features.put("pcv", 44.0);
            features.put("wc", 7500.0);
            features.put("rc", 5.0);
            features.put("rbc", "normal");
            features.put("pc", "normal");
            features.put("pcc", "notpresent");
            features.put("ba", "notpresent");
            features.put("htn", bp > 90 ? "yes" : "no");
            features.put("dm", bgr > 140 ? "yes" : "no");
            features.put("cad", "no");
            features.put("appet", "good");
            features.put("pe", "no");
            features.put("ane", "no");

            MLPredictionResponse resp = mlServiceClient.predict("ckd", features, false);

            if (resp != null && resp.isMlAvailable()) {
                return MLPredictionResult.builder()
                        .disease("CKD")
                        .modelName(resp.getModel() != null ? resp.getModel() : "RANDOM_FOREST")
                        .prediction(resp.getPrediction() == 1 ? "CKD" : "No CKD")
                        .probability(resp.getProbability())
                        .risk(resp.getRisk())
                        .classCode(resp.getPrediction())
                        .executed(true)
                        .note("Evaluated with CKD Random Forest pipeline.")
                        .build();
            }
        } catch (Exception e) {
            log.error("CKD prediction error: {}", e.getMessage());
        }

        return MLPredictionResult.builder()
                .disease("CKD")
                .modelName("RANDOM_FOREST")
                .executed(false)
                .risk("UNKNOWN")
                .probability(0.0)
                .note("Automated risk assessment unavailable because required clinical data is missing.")
                .build();
    }
}
