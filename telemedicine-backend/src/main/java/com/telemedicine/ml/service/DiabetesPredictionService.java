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
public class DiabetesPredictionService {

    @Autowired
    private MLServiceClient mlServiceClient;

    public MLPredictionResult assess(Map<String, Object> patientContext, String userQuery) {
        try {
            Map<String, Object> features = new HashMap<>();

            // 1. Age
            int age = 45;
            Object ageObj = patientContext.get("age");
            if (ageObj instanceof Number num) {
                age = num.intValue();
            } else if (ageObj != null) {
                try { age = (int) Double.parseDouble(ageObj.toString()); } catch (Exception ignored) {}
            }
            features.put("Age", Math.max(1, age));

            // Validate essential features: Blood Sugar and Blood Pressure must be recorded
            Object sugarObj = patientContext != null ? patientContext.get("sugar") : null;
            Object bpObj = patientContext != null ? patientContext.get("bloodPressure") : null;

            if (sugarObj == null || sugarObj.toString().trim().isEmpty() ||
                bpObj == null || bpObj.toString().trim().isEmpty()) {
                log.warn("[ML DIABETES] Decision aborted: essential vitals (sugar and/or bloodPressure) are not recorded.");
                return MLPredictionResult.builder()
                        .disease("DIABETES")
                        .modelName("XGBOOST")
                        .executed(false)
                        .risk("UNKNOWN")
                        .probability(0.0)
                        .note("Automated risk assessment unavailable: essential vital signs (Blood Sugar and/or Blood Pressure) are not recorded.")
                        .build();
            }

            // 2. Glucose / Sugar
            double glucose;
            if (sugarObj instanceof Number sNum) {
                glucose = sNum.doubleValue();
            } else {
                glucose = Double.parseDouble(sugarObj.toString().replaceAll("[^0-9.]", "").trim());
            }
            features.put("Glucose", glucose);

            // 3. Blood Pressure (Diastolic)
            double diastolic = 80.0;
            String bpStr = bpObj.toString().trim();
            if (bpStr.contains("/")) {
                try { diastolic = Double.parseDouble(bpStr.split("/")[1].trim()); } catch (Exception ignored) {}
            } else {
                try { diastolic = Double.parseDouble(bpStr.replaceAll("[^0-9.]", "").trim()); } catch (Exception ignored) {}
            }
            features.put("BloodPressure", diastolic);

            // 4. BMI
            double bmi = 26.0;
            Object bmiObj = patientContext.get("bmi");
            if (bmiObj instanceof Number bNum) {
                bmi = bNum.doubleValue();
            } else if (bmiObj != null) {
                try { bmi = Double.parseDouble(bmiObj.toString()); } catch (Exception ignored) {}
            }
            features.put("BMI", bmi);

            // 5. Pregnancies
            String gender = patientContext.get("gender") != null ? patientContext.get("gender").toString() : "Male";
            features.put("Pregnancies", gender.equalsIgnoreCase("Female") ? 1.0 : 0.0);

            // 6. SkinThickness
            features.put("SkinThickness", 20.0);

            // 7. Insulin
            features.put("Insulin", 85.0);

            // 8. DiabetesPedigreeFunction
            features.put("DiabetesPedigreeFunction", 0.45);

            MLPredictionResponse resp = mlServiceClient.predict("diabetes", features, false);

            if (resp != null && resp.isMlAvailable()) {
                return MLPredictionResult.builder()
                        .disease("DIABETES")
                        .modelName(resp.getModel() != null ? resp.getModel() : "XGBOOST")
                        .prediction(resp.getPrediction() == 1 ? "Diabetes" : "No Diabetes")
                        .probability(resp.getProbability())
                        .risk(resp.getRisk())
                        .classCode(resp.getPrediction())
                        .executed(true)
                        .note("Evaluated with Diabetes XGBoost pipeline.")
                        .build();
            }
        } catch (Exception e) {
            log.error("Diabetes prediction error: {}", e.getMessage());
        }

        return MLPredictionResult.builder()
                .disease("DIABETES")
                .modelName("XGBOOST")
                .executed(false)
                .risk("UNKNOWN")
                .probability(0.0)
                .note("Automated risk assessment unavailable because required clinical data is missing.")
                .build();
    }
}
