package com.telemedicine.ml.service;

import com.telemedicine.ml.dto.MissingDataStrategyResponse;
import com.telemedicine.ml.dto.ModelReadinessResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.*;

/**
 * Classifies each missing ML feature by how it could be acquired.
 *
 * Categories:
 *   PATIENT_PROVIDABLE   – patient can self-report a previously measured value
 *   MEASUREMENT_REQUIRED – requires a clinical measurement device at the time of assessment
 *   LAB_REQUIRED         – requires a laboratory investigation (blood/urine test)
 *   NOT_AVAILABLE        – cannot be reliably obtained with current system capabilities
 *
 * Mappings are derived strictly from docs/ml-patient-data-mapping.md.
 * NO clinical values are fabricated or assumed.
 */
@Service
public class MissingFeatureStrategyService {

    // -----------------------------------------------------------------------
    // Static acquisition-method maps — one per model, keyed by exact ML feature name
    // -----------------------------------------------------------------------

    /** Diabetes (8 features, all used in XGBoost pipeline) */
    private static final Map<String, String[]> DIABETES_STRATEGY = new LinkedHashMap<>();
    static {
        DIABETES_STRATEGY.put("Pregnancies",              new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report number of past pregnancies."});
        DIABETES_STRATEGY.put("Glucose",                  new String[]{"PATIENT_PROVIDABLE",   "Patient can provide a recent fasting/postprandial blood glucose reading."});
        DIABETES_STRATEGY.put("BloodPressure",            new String[]{"PATIENT_PROVIDABLE",   "Patient can provide a recent diastolic BP reading; otherwise MEASUREMENT_REQUIRED."});
        DIABETES_STRATEGY.put("SkinThickness",            new String[]{"MEASUREMENT_REQUIRED", "Triceps skin-fold thickness requires a clinical calliper measurement."});
        DIABETES_STRATEGY.put("Insulin",                  new String[]{"LAB_REQUIRED",         "Serum insulin level requires a laboratory blood test."});
        DIABETES_STRATEGY.put("BMI",                      new String[]{"PATIENT_PROVIDABLE",   "Patient can provide height and weight; BMI is then derived."});
        DIABETES_STRATEGY.put("DiabetesPedigreeFunction", new String[]{"NOT_AVAILABLE",        "Diabetes pedigree function requires detailed family history scoring — not supported by current system."});
        DIABETES_STRATEGY.put("Age",                      new String[]{"PATIENT_PROVIDABLE",   "Derived from patient's date of birth in profile."});
    }

    /** Heart Disease (13 features) */
    private static final Map<String, String[]> HEART_STRATEGY = new LinkedHashMap<>();
    static {
        HEART_STRATEGY.put("age",      new String[]{"PATIENT_PROVIDABLE",   "Derived from patient's date of birth in profile."});
        HEART_STRATEGY.put("sex",      new String[]{"PATIENT_PROVIDABLE",   "Recorded in patient profile."});
        HEART_STRATEGY.put("cp",       new String[]{"PATIENT_PROVIDABLE",   "Patient can describe chest pain type; mapped to one of four categories."});
        HEART_STRATEGY.put("trestbps", new String[]{"PATIENT_PROVIDABLE",   "Patient can provide a recent resting systolic BP reading."});
        HEART_STRATEGY.put("chol",     new String[]{"LAB_REQUIRED",         "Serum cholesterol requires a lipid panel blood test."});
        HEART_STRATEGY.put("fbs",      new String[]{"PATIENT_PROVIDABLE",   "Derived from patient-provided fasting blood sugar value (>120 mg/dL = True)."});
        HEART_STRATEGY.put("restecg",  new String[]{"MEASUREMENT_REQUIRED", "Resting ECG result requires an ECG measurement at the point of care."});
        HEART_STRATEGY.put("thalch",   new String[]{"MEASUREMENT_REQUIRED", "Maximum heart rate achieved requires a supervised exercise test."});
        HEART_STRATEGY.put("exang",    new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report whether exercise causes chest pain/angina."});
        HEART_STRATEGY.put("oldpeak",  new String[]{"MEASUREMENT_REQUIRED", "ST depression requires ECG interpretation."});
        HEART_STRATEGY.put("slope",    new String[]{"MEASUREMENT_REQUIRED", "ST segment slope requires ECG interpretation."});
        HEART_STRATEGY.put("ca",       new String[]{"LAB_REQUIRED",         "Number of major vessels coloured by fluoroscopy requires cardiac catheterization/imaging."});
        HEART_STRATEGY.put("thal",     new String[]{"LAB_REQUIRED",         "Thalassemia type requires specialised blood or imaging investigation."});
    }

    /** CKD (24 features) */
    private static final Map<String, String[]> CKD_STRATEGY = new LinkedHashMap<>();
    static {
        CKD_STRATEGY.put("age",  new String[]{"PATIENT_PROVIDABLE",   "Derived from patient's date of birth in profile."});
        CKD_STRATEGY.put("bp",   new String[]{"PATIENT_PROVIDABLE",   "Patient can provide a recent blood pressure reading."});
        CKD_STRATEGY.put("sg",   new String[]{"LAB_REQUIRED",         "Urine specific gravity requires a urinalysis laboratory test."});
        CKD_STRATEGY.put("al",   new String[]{"LAB_REQUIRED",         "Urine albumin (albuminuria) requires a urine dipstick or laboratory test."});
        CKD_STRATEGY.put("su",   new String[]{"LAB_REQUIRED",         "Urine sugar requires a urinalysis laboratory test."});
        CKD_STRATEGY.put("bgr",  new String[]{"PATIENT_PROVIDABLE",   "Patient can provide a recent random blood glucose reading."});
        CKD_STRATEGY.put("bu",   new String[]{"LAB_REQUIRED",         "Blood urea requires a renal function panel blood test."});
        CKD_STRATEGY.put("sc",   new String[]{"LAB_REQUIRED",         "Serum creatinine requires a renal function panel blood test."});
        CKD_STRATEGY.put("sod",  new String[]{"LAB_REQUIRED",         "Serum sodium requires an electrolyte panel blood test."});
        CKD_STRATEGY.put("pot",  new String[]{"LAB_REQUIRED",         "Serum potassium requires an electrolyte panel blood test."});
        CKD_STRATEGY.put("hemo", new String[]{"LAB_REQUIRED",         "Haemoglobin requires a full blood count (CBC) test."});
        CKD_STRATEGY.put("pcv",  new String[]{"LAB_REQUIRED",         "Packed cell volume (haematocrit) requires a full blood count (CBC) test."});
        CKD_STRATEGY.put("wc",   new String[]{"LAB_REQUIRED",         "White blood cell count requires a full blood count (CBC) test."});
        CKD_STRATEGY.put("rc",   new String[]{"LAB_REQUIRED",         "Red blood cell count requires a full blood count (CBC) test."});
        CKD_STRATEGY.put("rbc",  new String[]{"LAB_REQUIRED",         "Red blood cells in urine requires a urinalysis microscopy test."});
        CKD_STRATEGY.put("pc",   new String[]{"LAB_REQUIRED",         "Pus cell appearance requires a urinalysis microscopy test."});
        CKD_STRATEGY.put("pcc",  new String[]{"LAB_REQUIRED",         "Pus cell clumps requires a urinalysis microscopy test."});
        CKD_STRATEGY.put("ba",   new String[]{"LAB_REQUIRED",         "Bacteria in urine requires a urinalysis culture test."});
        CKD_STRATEGY.put("htn",  new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report hypertension diagnosis."});
        CKD_STRATEGY.put("dm",   new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report diabetes mellitus diagnosis."});
        CKD_STRATEGY.put("cad",  new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report coronary artery disease diagnosis."});
        CKD_STRATEGY.put("appet",new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report current appetite as good or poor."});
        CKD_STRATEGY.put("pe",   new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report presence of pedal (ankle/foot) swelling."});
        CKD_STRATEGY.put("ane",  new String[]{"PATIENT_PROVIDABLE",   "Patient can self-report anaemia diagnosis."});
    }

    @Autowired
    private PatientContextService patientContextService;

    @Autowired
    private ModelReadinessService modelReadinessService;

    public MissingDataStrategyResponse buildStrategy(String patientId, String query) {
        ModelReadinessResponse readiness = modelReadinessService.evaluateReadiness(patientId, query);

        Map<String, MissingDataStrategyResponse.ModelMissingData> models = new LinkedHashMap<>();

        for (Map.Entry<String, ModelReadinessResponse.ModelReadiness> entry : readiness.getModels().entrySet()) {
            String modelName = entry.getKey();
            ModelReadinessResponse.ModelReadiness modelReadiness = entry.getValue();

            List<MissingDataStrategyResponse.FeatureStrategy> strategies = new ArrayList<>();
            for (String missingFeature : modelReadiness.getMissingRequiredFeatures()) {
                String[] strategyInfo = resolveStrategy(modelName, missingFeature);
                strategies.add(MissingDataStrategyResponse.FeatureStrategy.builder()
                        .feature(missingFeature)
                        .method(strategyInfo[0])
                        .reason(strategyInfo[1])
                        .build());
            }

            models.put(modelName, MissingDataStrategyResponse.ModelMissingData.builder()
                    .ready(modelReadiness.isReady())
                    .missingData(strategies)
                    .build());
        }

        return MissingDataStrategyResponse.builder()
                .patientId(patientId)
                .query(query)
                .models(models)
                .build();
    }

    private String[] resolveStrategy(String modelName, String feature) {
        Map<String, String[]> strategyMap;
        switch (modelName) {
            case "diabetes":    strategyMap = DIABETES_STRATEGY; break;
            case "heart_disease": strategyMap = HEART_STRATEGY; break;
            case "ckd":         strategyMap = CKD_STRATEGY; break;
            default:            strategyMap = Collections.emptyMap();
        }
        return strategyMap.getOrDefault(feature,
                new String[]{"NOT_AVAILABLE", "No acquisition strategy defined for this feature."});
    }
}
