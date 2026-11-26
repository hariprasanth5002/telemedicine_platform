# ML Patient Data Mapping

This document maps the required features for the Python ML Models to the existing Spring Boot backend data structures.

## Query Context & Integration Point

**Expected Integration Point:**
User natural-language queries (e.g., "My sugar has been high recently") will likely enter the architecture through a new controller (e.g. `PatientContextController` or `MLInferenceController`) under the `com.telemedicine.ml` or `com.telemedicine.clinical` module. 

The **Patient Context Builder** will then sit between this Controller and the MLServiceClient, retrieving the patient's context by calling `UserRepository`, `HealthRecordRepository`, and other services, transforming the entities into the ML request DTOs (`DiabetesMLRequest`, `HeartMLRequest`, `CkdMLRequest`), and sending them to the Python ML Service.

---

## 1. Diabetes ML Mapping

| Disease | ML Feature | Existing DB Source | DB Field | Available? | Notes |
|---------|------------|-------------------|----------|------------|-------|
| Diabetes | Age | `User.RoleSpecificDetails` | `age` (auto-calculated from `dateOfBirth`) | YES | Direct mapping. |
| Diabetes | Glucose | `HealthRecord.Vitals` | `sugar` | YES | Represents Fasting/PP mg/dL. |
| Diabetes | BloodPressure | `HealthRecord.Vitals` | `bloodPressure` | PARTIALLY AVAILABLE | DB stores as String "120/80". ML expects numerical diastolic value. Needs parsing/derivation. |
| Diabetes | BMI | `HealthRecord.Vitals` | `bmi` | YES | Direct mapping or derived from `height` and `weight`. |
| Diabetes | Pregnancies | N/A | N/A | NOT AVAILABLE | Not stored in current patient profile or health records. |
| Diabetes | SkinThickness | N/A | N/A | NOT AVAILABLE | Not stored in current vitals or clinical records. |
| Diabetes | Insulin | N/A | N/A | NOT AVAILABLE | Not stored in current vitals or clinical records. |
| Diabetes | DiabetesPedigreeFunction | N/A | N/A | NOT AVAILABLE | No family history of diabetes scoring in the current system. |

---

## 2. Heart Disease ML Mapping

| Disease | ML Feature | Existing DB Source | DB Field | Available? | Notes |
|---------|------------|-------------------|----------|------------|-------|
| Heart | age | `User.RoleSpecificDetails` | `age` | YES | Direct mapping. |
| Heart | sex | `User.RoleSpecificDetails` | `gender` | YES | Needs string mapping (e.g. "Male"/"Female"). |
| Heart | cp (chest pain) | `HealthRecord` | `symptoms` / `chiefComplaints` | PARTIALLY AVAILABLE | Free text / list. Needs NLP or manual mapping to ["typical angina", "atypical angina", "non-anginal", "asymptomatic"]. |
| Heart | trestbps (blood pressure) | `HealthRecord.Vitals` | `bloodPressure` | PARTIALLY AVAILABLE | DB stores as String. Needs parsing for systolic resting BP. |
| Heart | chol (cholesterol) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Stored only as uploaded file attachments. Not available as structured numerical data. |
| Heart | fbs (fasting blood sugar) | `HealthRecord.Vitals` | `sugar` | DERIVED | Can be derived as True if `sugar` > 120. |
| Heart | restecg | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | ECG results are unstructured files. |
| Heart | thalch (max heart rate) | `HealthRecord.Vitals` | `pulse` | PARTIALLY AVAILABLE | Pulse is resting HR, `thalch` expects max achieved HR. |
| Heart | exang (exercise angina) | N/A | N/A | NOT AVAILABLE | No structured field for this. |
| Heart | oldpeak (ST depression) | N/A | N/A | NOT AVAILABLE | No structured ECG data. |
| Heart | slope (ST segment slope) | N/A | N/A | NOT AVAILABLE | No structured ECG data. |
| Heart | ca (major vessels) | N/A | N/A | NOT AVAILABLE | No fluoroscopy data stored structurally. |
| Heart | thal (Thalassemia) | N/A | N/A | NOT AVAILABLE | Not stored in medical conditions structurally. |

---

## 3. Chronic Kidney Disease (CKD) ML Mapping

| Disease | ML Feature | Existing DB Source | DB Field | Available? | Notes |
|---------|------------|-------------------|----------|------------|-------|
| CKD | age | `User.RoleSpecificDetails` | `age` | YES | Direct mapping. |
| CKD | bp (blood pressure) | `HealthRecord.Vitals` | `bloodPressure` | PARTIALLY AVAILABLE | DB stores as String. Needs parsing. |
| CKD | sg (specific gravity) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | al (albumin) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | su (urine sugar) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | bgr (blood glucose random) | `HealthRecord.Vitals` | `sugar` | YES | Represents Fasting/PP/Random mg/dL. |
| CKD | bu (blood urea) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | sc (serum creatinine) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | sod (serum sodium) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | pot (serum potassium) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | hemo (hemoglobin) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | pcv (packed cell volume) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | wc (white blood cell count)| `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | rc (red blood cell count) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | rbc (RBC in urine) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | pc (pus cell) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | pcc (pus cell clumps) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | ba (bacteria) | `InvestigationRequest` | `resultFileId` | NOT AVAILABLE | Lab results are unstructured files. |
| CKD | htn (hypertension) | `HealthRecord` | `medicalConditions` | DERIVED | Check if "hypertension" is in list. |
| CKD | dm (diabetes mellitus) | `HealthRecord` | `medicalConditions` | DERIVED | Check if "diabetes" is in list. |
| CKD | cad (coronary artery disease) | `HealthRecord` | `medicalConditions` | DERIVED | Check if "cad" or "coronary artery disease" is in list. |
| CKD | appet (appetite) | `HealthRecord` | `diet` | PARTIALLY AVAILABLE | Diet field is free text. Needs parsing. |
| CKD | pe (pedal edema) | `HealthRecord` | `symptoms` | DERIVED | Check if "pedal edema" is in symptoms. |
| CKD | ane (anemia) | `HealthRecord` | `medicalConditions` | DERIVED | Check if "anemia" is in list. |

---

## Missing Data Summary

- Structured Lab Reports are currently missing. `InvestigationRequest` only handles files (PDF/Images) linked via `resultFileId`, meaning we lack numerical fields for Urea, Creatinine, Cholesterol, specific gravity, hemoglobin, etc.
- ECG specifics (restecg, oldpeak, slope) are missing entirely.
- Family history (Diabetes pedigree function) and specifics like Pregnancies and Skin Thickness are missing from Patient Profile/Vitals.
