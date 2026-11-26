package com.telemedicine.ai.router;

import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.Set;

@Component
public class AiIntentRouter {

    public enum IntentCategory {
        GENERAL_HEALTH_QUESTION,
        PATIENT_RECORD_QUERY,
        DIABETES_RISK,
        HEART_RISK,
        CKD_RISK,
        LIFESTYLE_WELLNESS,
        SCHEDULE_QUERY,
        NON_MEDICAL
    }

    public static class RoutingResult {
        private final IntentCategory category;
        private final Set<String> detectedDiseases;
        private final boolean emergency;

        public RoutingResult(IntentCategory category, Set<String> detectedDiseases, boolean emergency) {
            this.category = category;
            this.detectedDiseases = detectedDiseases != null ? detectedDiseases : new HashSet<>();
            this.emergency = emergency;
        }

        public IntentCategory getCategory() {
            return category;
        }

        public Set<String> getDetectedDiseases() {
            return detectedDiseases;
        }

        public boolean isEmergency() {
            return emergency;
        }
    }

    public RoutingResult route(String userMessage, boolean hasPatientContext, String explicitTargetModel) {
        if (userMessage == null || userMessage.isBlank()) {
            return new RoutingResult(IntentCategory.NON_MEDICAL, Set.of(), false);
        }

        String lower = userMessage.toLowerCase().trim();

        // 1. Non-medical check
        if (isNonMedical(lower)) {
            return new RoutingResult(IntentCategory.NON_MEDICAL, Set.of(), false);
        }

        // 2. Acute emergency symptom check (only true acute distress, not risk queries)
        boolean isRiskQuery = isRiskOrPredictionQuery(lower);
        boolean emergency = !isRiskQuery && isEmergencySymptom(lower);

        // 3. Appointment / Schedule operations (Workflow)
        if (isScheduleOperation(lower)) {
            return new RoutingResult(IntentCategory.SCHEDULE_QUERY, Set.of(), emergency);
        }

        // 4. Disease / Symptom detection
        Set<String> detectedDiseases = detectDiseases(lower, explicitTargetModel);

        // 5. Explicit Disease Risk / Prediction intent (Higher priority than general record lookup)
        // e.g. "Am I at risk of heart disease?", "Am I diabetic?", "Heart risk assessment", "Predict diabetes"
        if (isRiskQuery || explicitTargetModel != null) {
            if (detectedDiseases.contains("heart") || "heart".equalsIgnoreCase(explicitTargetModel)) {
                return new RoutingResult(IntentCategory.HEART_RISK, Set.of("heart"), emergency);
            }
            if (detectedDiseases.contains("diabetes") || "diabetes".equalsIgnoreCase(explicitTargetModel)) {
                return new RoutingResult(IntentCategory.DIABETES_RISK, Set.of("diabetes"), emergency);
            }
            if (detectedDiseases.contains("ckd") || "ckd".equalsIgnoreCase(explicitTargetModel)) {
                return new RoutingResult(IntentCategory.CKD_RISK, Set.of("ckd"), emergency);
            }
        }

        // 6. Patient Record Query (Explicit lookups for blood sugar, pulse, BP, vitals, prescriptions, etc.)
        // e.g. "what is my blood sugar?", "what is the patient's pulse?", "what is my bp?", "show my vitals"
        if (isMedicalRecordLookup(lower)) {
            return new RoutingResult(IntentCategory.PATIENT_RECORD_QUERY, detectedDiseases, emergency);
        }

        // 7. If disease detected but user asks if they have it (e.g. "do i have diabetes", "do i have heart disease")
        if (!detectedDiseases.isEmpty()) {
            if (detectedDiseases.contains("heart")) {
                return new RoutingResult(IntentCategory.HEART_RISK, Set.of("heart"), emergency);
            }
            if (detectedDiseases.contains("diabetes")) {
                return new RoutingResult(IntentCategory.DIABETES_RISK, Set.of("diabetes"), emergency);
            }
            if (detectedDiseases.contains("ckd")) {
                return new RoutingResult(IntentCategory.CKD_RISK, Set.of("ckd"), emergency);
            }
        }

        // 8. Lifestyle / Wellness
        if (isLifestyleQuery(lower)) {
            return new RoutingResult(IntentCategory.LIFESTYLE_WELLNESS, detectedDiseases, emergency);
        }

        // 9. General Health Question (LLM only)
        return new RoutingResult(IntentCategory.GENERAL_HEALTH_QUESTION, detectedDiseases, emergency);
    }

    public Set<String> detectDiseases(String message, String explicitTargetModel) {
        Set<String> diseases = new HashSet<>();
        if (explicitTargetModel != null && !explicitTargetModel.isBlank()) {
            String exp = explicitTargetModel.toLowerCase();
            if (exp.contains("diabet")) diseases.add("diabetes");
            if (exp.contains("heart") || exp.contains("cardio")) diseases.add("heart");
            if (exp.contains("ckd") || exp.contains("kidney") || exp.contains("renal")) diseases.add("ckd");
        }

        if (message == null) return diseases;
        String lower = message.toLowerCase();

        // Heart Disease
        if (lower.contains("heart") || lower.contains("cardiac") || lower.contains("angina")
                || lower.contains("chest pain") || lower.contains("palpitation") || lower.contains("coronary")) {
            diseases.add("heart");
        }

        // Diabetes
        if (lower.contains("diabet") || lower.contains("glucose")
                || lower.contains("high sugar") || lower.contains("insulin")) {
            diseases.add("diabetes");
        }

        // CKD
        if (lower.contains("kidney") || lower.contains("renal") || lower.contains("creatinine")
                || lower.contains("ckd") || lower.contains("swelling in legs") || lower.contains("foamy urine")) {
            diseases.add("ckd");
        }

        return diseases;
    }

    private boolean isRiskOrPredictionQuery(String lower) {
        return lower.contains("risk") || lower.contains("predict") || lower.contains("assess")
                || lower.contains("am i at") || lower.contains("am i diabetic") || lower.contains("chance")
                || lower.contains("likelihood") || lower.contains("screen") || lower.contains("suspect")
                || lower.contains("do i have risk") || lower.contains("evaluate my") || lower.contains("check my risk");
    }

    private boolean isMedicalRecordLookup(String lower) {
        return lower.contains("what is my blood sugar") || lower.contains("what is my pulse")
                || lower.contains("what is the patient's pulse") || lower.contains("what is my bp")
                || lower.contains("what is my blood pressure") || lower.contains("show my vitals")
                || lower.contains("what is my temperature") || lower.contains("what is my weight")
                || lower.contains("what is my bmi") || lower.contains("my prescription")
                || lower.contains("get me my") || lower.contains("show my medical record")
                || lower.contains("recent blood sugar") || lower.contains("latest blood pressure")
                || lower.contains("latest reading") || lower.contains("latest recorded");
    }

    private boolean isLifestyleQuery(String lower) {
        return lower.contains("diet") || lower.contains("exercise") || lower.contains("lifestyle")
                || lower.contains("sleep") || lower.contains("smoking") || lower.contains("alcohol")
                || lower.contains("nutrition") || lower.contains("workout") || lower.contains("habits");
    }

    private boolean isScheduleOperation(String lower) {
        return lower.contains("schedule") || lower.contains("appointment") || lower.contains("appointments")
                || lower.contains("today's patients") || lower.contains("my patients today")
                || lower.contains("who are my patients") || lower.contains("home visit")
                || lower.contains("pending visit") || lower.contains("next appointment")
                || lower.contains("when is my appointment") || lower.contains("what is my appointment");
    }

    private boolean isEmergencySymptom(String lower) {
        return lower.contains("severe crushing chest pain") || lower.contains("cannot breathe right now")
                || lower.contains("can't breathe") || lower.contains("sudden loss of consciousness")
                || lower.contains("unconscious") || lower.contains("sudden paralysis")
                || lower.contains("severe uncontrolled bleeding") || lower.contains("coughing up blood");
    }

    private boolean isNonMedical(String lower) {
        String trimmed = lower.replaceAll("[^a-zA-Z0-9 ]", "").trim();
        return trimmed.equals("hi") || trimmed.equals("hello") || trimmed.equals("hey")
                || trimmed.startsWith("what is the weather") || trimmed.startsWith("tell me a joke")
                || trimmed.startsWith("who are you") || trimmed.startsWith("who made you")
                || trimmed.startsWith("play music") || trimmed.startsWith("what is python")
                || trimmed.startsWith("what is java") || trimmed.startsWith("how to code");
    }
}
