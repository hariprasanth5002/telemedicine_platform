package com.telemedicine.ai.context;

import com.telemedicine.ml.dto.MLPredictionResult;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
public class ClinicalContextBuilder {

    public String buildContext(
            Map<String, Object> patientContext,
            List<MLPredictionResult> mlResults,
            String userQuery,
            boolean isEmergency
    ) {
        StringBuilder sb = new StringBuilder();

        sb.append("User Query: \"").append(userQuery != null ? userQuery : "").append("\"\n\n");

        if (patientContext != null && !patientContext.isEmpty()) {
            sb.append("Clinical Context:\n");
            if (patientContext.get("age") != null) sb.append("Age: ").append(patientContext.get("age")).append("\n");
            if (patientContext.get("gender") != null) sb.append("Sex: ").append(patientContext.get("gender")).append("\n");
            if (patientContext.get("bmi") != null) sb.append("BMI: ").append(patientContext.get("bmi")).append("\n");
            if (patientContext.get("sugar") != null) sb.append("Glucose: ").append(patientContext.get("sugar")).append(" mg/dL\n");
            if (patientContext.get("bloodPressure") != null) sb.append("Blood Pressure: ").append(patientContext.get("bloodPressure")).append("\n");
            if (patientContext.get("pulse") != null) sb.append("Pulse: ").append(patientContext.get("pulse")).append(" bpm\n");
            if (patientContext.get("medicalConditions") != null) sb.append("History: ").append(patientContext.get("medicalConditions")).append("\n");
            if (patientContext.get("allergies") != null) sb.append("Allergies: ").append(patientContext.get("allergies")).append("\n");
        }

        if (mlResults != null && !mlResults.isEmpty()) {
            sb.append("\nML Assessment:\n");
            for (MLPredictionResult res : mlResults) {
                if (res.isExecuted()) {
                    sb.append(String.format("Disease: %s\nModel: %s\nPrediction: %d\nProbability: %.1f%%\nRisk: %s\nNote: %s\n",
                            res.getDisease(),
                            res.getModelName(),
                            res.getClassCode(),
                            res.getProbability(),
                            res.getRisk(),
                            res.getNote()));
                } else {
                    sb.append(String.format("Disease: %s\nModel: %s\nmlAvailable: false\nNote: Automated risk assessment is unavailable because required clinical data is missing.\n",
                            res.getDisease(), res.getModelName()));
                }
            }
        }

        if (isEmergency) {
            sb.append("\n⚠️ Critical: Immediate emergency medical care required.\n");
        }

        return sb.toString();
    }
}
