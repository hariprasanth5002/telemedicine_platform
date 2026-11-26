package com.telemedicine.ml.service;

import com.telemedicine.common.entity.Appointment;
import com.telemedicine.common.entity.AppointmentRepository;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.common.entity.HealthRecordRepository;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.ml.dto.PatientContextResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDate;
import java.util.*;

@Service
public class PatientContextService {

    private static final Logger log = LoggerFactory.getLogger(PatientContextService.class);

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HealthRecordRepository healthRecordRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private com.telemedicine.common.entity.PrescriptionRepository prescriptionRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    public PatientContextResponse buildPatientContext(String patientId, String query) {
        User user = userRepository.findById(patientId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found: " + patientId));

        List<HealthRecord> records = healthRecordRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
        HealthRecord latestRecord = records.isEmpty() ? null : records.get(0);

        Consultation latestConsultation = consultationRepository.findFirstByPatientIdOrderByConsultationDateDesc(patientId);
        List<com.telemedicine.common.entity.Prescription> prescriptions = prescriptionRepository.findByPatientIdOrderByPrescriptionDateDesc(patientId);

        // Context summary map
        Map<String, Object> context = new HashMap<>();

        // Demographics
        Integer age = null;
        String gender = null;
        if (user.getRoleSpecificDetails() != null) {
            age = user.getRoleSpecificDetails().getAge();
            gender = user.getRoleSpecificDetails().getGender();
        }
        context.put("patientId", user.getPatientId() != null ? user.getPatientId() : (user.getId() != null ? "PAT-" + user.getId().substring(0, Math.min(8, user.getId().length())).toUpperCase() : "N/A"));
        context.put("patientName", user.getFullName());
        context.put("age", age);
        context.put("gender", gender);

        // Vitals extraction (prefer latest HealthRecord, fallback to Consultation)
        HealthRecord.Vitals vitals = latestRecord != null ? latestRecord.getVitals() : null;
        Double height = vitals != null ? vitals.getHeight() : (latestConsultation != null ? latestConsultation.getHeight() : null);
        Double weight = vitals != null ? vitals.getWeight() : (latestConsultation != null ? latestConsultation.getWeight() : null);
        Double bmi = vitals != null ? vitals.getBmi() : null;
        String bp = vitals != null ? vitals.getBloodPressure() : (latestConsultation != null ? latestConsultation.getBloodPressure() : null);
        Double sugar = vitals != null ? vitals.getSugar() : (latestConsultation != null ? latestConsultation.getSugar() : null);
        Integer pulse = vitals != null ? vitals.getPulse() : (latestConsultation != null ? latestConsultation.getPulse() : null);
        Double spo2 = vitals != null ? vitals.getOxygenSaturation() : (latestConsultation != null ? latestConsultation.getOxygenSaturation() : null);
        Double temp = vitals != null ? vitals.getTemperature() : (latestConsultation != null ? latestConsultation.getTemperature() : null);
        String bloodGroup = vitals != null ? vitals.getBloodGroup() : null;

        Map<String, Object> vitalsMap = new HashMap<>();
        vitalsMap.put("height", height != null ? height + " cm" : null);
        vitalsMap.put("weight", weight != null ? weight + " kg" : null);
        vitalsMap.put("bmi", bmi != null ? bmi + " kg/m²" : null);
        vitalsMap.put("bloodPressure", bp != null ? bp + " mmHg" : null);
        vitalsMap.put("sugar", sugar != null ? sugar + " mg/dL" : null);
        vitalsMap.put("pulse", pulse != null ? pulse + " bpm" : null);
        vitalsMap.put("oxygenSaturation", spo2 != null ? spo2 + "%" : null);
        vitalsMap.put("temperature", temp != null ? temp + " °F" : null);
        vitalsMap.put("bloodGroup", bloodGroup);

        context.put("vitals", vitalsMap);
        context.put("height", height);
        context.put("weight", weight);
        context.put("bmi", bmi);
        context.put("bloodPressure", bp);
        context.put("sugar", sugar);
        context.put("pulse", pulse);
        context.put("oxygenSaturation", spo2);
        context.put("temperature", temp);
        context.put("bloodGroup", bloodGroup);

        // Medical conditions, allergies, lifestyle
        List<String> medicalConditions = latestRecord != null && latestRecord.getMedicalConditions() != null ? latestRecord.getMedicalConditions() : Collections.emptyList();
        List<String> allergies = latestRecord != null && latestRecord.getAllergies() != null ? latestRecord.getAllergies() : Collections.emptyList();
        List<String> symptoms = latestRecord != null && latestRecord.getSymptoms() != null ? latestRecord.getSymptoms() : 
                (latestConsultation != null && latestConsultation.getSymptoms() != null ? latestConsultation.getSymptoms() : Collections.emptyList());
        
        context.put("medicalConditions", medicalConditions);
        context.put("allergies", allergies);
        context.put("symptoms", symptoms);

        Map<String, String> lifestyle = new HashMap<>();
        if (latestRecord != null) {
            if (latestRecord.getSmoking() != null) lifestyle.put("smoking", latestRecord.getSmoking());
            if (latestRecord.getAlcohol() != null) lifestyle.put("alcohol", latestRecord.getAlcohol());
            if (latestRecord.getExercise() != null) lifestyle.put("exercise", latestRecord.getExercise());
            if (latestRecord.getDiet() != null) lifestyle.put("diet", latestRecord.getDiet());
            if (latestRecord.getSleep() != null) lifestyle.put("sleep", latestRecord.getSleep());
        }
        context.put("lifestyle", lifestyle);

        // Clinical notes and diagnosis
        String clinicalNotes = latestRecord != null && latestRecord.getClinicalNotes() != null ? latestRecord.getClinicalNotes() :
                (latestConsultation != null && latestConsultation.getPatientVisibleNotes() != null ? latestConsultation.getPatientVisibleNotes() :
                (latestConsultation != null ? latestConsultation.getObservations() : null));
        context.put("clinicalNotes", clinicalNotes);

        String diagnosis = latestRecord != null && latestRecord.getPrimaryDiagnosis() != null ? latestRecord.getPrimaryDiagnosis() :
                (latestConsultation != null ? latestConsultation.getPrimaryDiagnosis() : null);
        context.put("primaryDiagnosis", diagnosis);
        context.put("secondaryDiagnosis", latestConsultation != null ? latestConsultation.getSecondaryDiagnosis() : null);
        context.put("severity", latestRecord != null && latestRecord.getSeverity() != null ? latestRecord.getSeverity() : (latestConsultation != null ? latestConsultation.getSeverity() : null));
        context.put("doctorInstructions", latestRecord != null ? latestRecord.getDoctorInstructions() : null);
        context.put("followUpDate", latestConsultation != null && latestConsultation.getFollowUpDate() != null ? latestConsultation.getFollowUpDate().toString() : null);
        context.put("followUpRemarks", latestConsultation != null ? latestConsultation.getFollowUpRemarks() : null);

        // Latest Consultation
        if (latestConsultation != null) {
            Map<String, Object> consultMap = new HashMap<>();
            consultMap.put("consultationDate", latestConsultation.getConsultationDate());
            consultMap.put("status", latestConsultation.getStatus());
            consultMap.put("primaryDiagnosis", latestConsultation.getPrimaryDiagnosis());
            consultMap.put("secondaryDiagnosis", latestConsultation.getSecondaryDiagnosis());
            consultMap.put("patientVisibleNotes", latestConsultation.getPatientVisibleNotes());
            consultMap.put("observations", latestConsultation.getObservations());
            consultMap.put("followUpDate", latestConsultation.getFollowUpDate());
            context.put("latestConsultation", consultMap);
        } else {
            context.put("latestConsultation", null);
        }

        // Prescriptions
        List<Map<String, Object>> prescList = new ArrayList<>();
        if (prescriptions != null && !prescriptions.isEmpty()) {
            for (com.telemedicine.common.entity.Prescription p : prescriptions) {
                Map<String, Object> pMap = new HashMap<>();
                pMap.put("prescriptionDate", p.getPrescriptionDate() != null ? p.getPrescriptionDate() : p.getCreatedAt());
                pMap.put("diagnosis", p.getDiagnosis());
                pMap.put("status", p.getStatus());
                pMap.put("notes", p.getNotes());
                List<Map<String, Object>> meds = new ArrayList<>();
                if (p.getMedicines() != null) {
                    for (com.telemedicine.common.entity.PrescribedItem m : p.getMedicines()) {
                        Map<String, Object> medMap = new HashMap<>();
                        medMap.put("medicineName", m.getBrandName() != null ? m.getBrandName() : (m.getGenericName() != null ? m.getGenericName() : "Medicine"));
                        medMap.put("dosage", m.getDosage() != null ? m.getDosage() : m.getStrength());
                        medMap.put("durationDays", m.getDurationDays());
                        medMap.put("instructions", m.getInstructions());
                        medMap.put("foodTiming", m.getFoodTiming());
                        medMap.put("timing", (Boolean.TRUE.equals(m.getMorning()) ? "Morning " : "") +
                                            (Boolean.TRUE.equals(m.getAfternoon()) ? "Afternoon " : "") +
                                            (Boolean.TRUE.equals(m.getNight()) ? "Night" : ""));
                        meds.add(medMap);
                    }
                }
                pMap.put("medicines", meds);
                prescList.add(pMap);
            }
        }
        context.put("prescriptions", prescList);
        context.put("latestPrescription", prescList.isEmpty() ? null : prescList.get(0));

        // ── Upcoming Appointments ──────────────────────────────────────────────
        List<Appointment> upcomingAppts = appointmentRepository
                .findByPatientIdAndStatusOrderByCreatedAtDesc(patientId, "CONFIRMED");
        // Also grab PENDING_PATIENT_CONFIRMATION for completeness
        List<Appointment> pendingAppts = appointmentRepository
                .findByPatientIdAndStatusOrderByCreatedAtDesc(patientId, "PENDING_PATIENT_CONFIRMATION");
        List<Map<String, Object>> apptList = new ArrayList<>();
        for (Appointment appt : upcomingAppts) {
            Map<String, Object> aMap = new HashMap<>();
            aMap.put("date", appt.getScheduledDate() != null ? appt.getScheduledDate().toString() : "TBD");
            aMap.put("time", appt.getScheduledTime() != null ? appt.getScheduledTime() : "TBD");
            aMap.put("type", appt.getConsultationType());
            aMap.put("status", appt.getStatus());
            aMap.put("reason", appt.getReasonForConsultation());
            apptList.add(aMap);
        }
        for (Appointment appt : pendingAppts) {
            Map<String, Object> aMap = new HashMap<>();
            aMap.put("date", appt.getScheduledDate() != null ? appt.getScheduledDate().toString() : "TBD");
            aMap.put("time", appt.getScheduledTime() != null ? appt.getScheduledTime() : "TBD");
            aMap.put("type", appt.getConsultationType());
            aMap.put("status", "Awaiting your confirmation");
            aMap.put("reason", appt.getReasonForConsultation());
            apptList.add(aMap);
        }
        // Sort by date ascending (upcoming first), nulls last
        apptList.sort((a, b) -> {
            String da = (String) a.get("date"), db = (String) b.get("date");
            if ("TBD".equals(da)) return 1;
            if ("TBD".equals(db)) return -1;
            return da.compareTo(db);
        });
        context.put("upcomingAppointments", apptList);
        context.put("nextAppointment", apptList.isEmpty() ? null : apptList.get(0));

        // Feature Availability Evaluation for Diabetes
        PatientContextResponse.ModelFeatures diabetesFeatures = evaluateDiabetesFeatures(age, sugar, bp, bmi, height, weight);

        // Feature Availability Evaluation for Heart Disease
        PatientContextResponse.ModelFeatures heartFeatures = evaluateHeartFeatures(age, gender, bp, sugar, pulse, symptoms);

        // Feature Availability Evaluation for CKD
        PatientContextResponse.ModelFeatures ckdFeatures = evaluateCkdFeatures(age, bp, sugar, medicalConditions, latestRecord != null ? latestRecord.getDiet() : null, symptoms);

        PatientContextResponse.FeatureAvailability availability = PatientContextResponse.FeatureAvailability.builder()
                .diabetes(diabetesFeatures)
                .heart_disease(heartFeatures)
                .ckd(ckdFeatures)
                .build();

        return PatientContextResponse.builder()
                .patientId(patientId)
                .query(query)
                .context(context)
                .featureAvailability(availability)
                .build();
    }

    private PatientContextResponse.ModelFeatures evaluateDiabetesFeatures(Integer age, Double sugar, String bp, Double bmi, Double height, Double weight) {
        List<String> available = new ArrayList<>();
        List<String> derivable = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        if (age != null) available.add("Age"); else missing.add("Age");
        if (sugar != null) available.add("Glucose"); else missing.add("Glucose");

        if (bp != null && !bp.isBlank()) {
            derivable.add("BloodPressure");
        } else {
            missing.add("BloodPressure");
        }

        if (bmi != null) {
            available.add("BMI");
        } else if (height != null && weight != null) {
            derivable.add("BMI");
        } else {
            missing.add("BMI");
        }

        missing.add("Pregnancies");
        missing.add("SkinThickness");
        missing.add("Insulin");
        missing.add("DiabetesPedigreeFunction");

        return PatientContextResponse.ModelFeatures.builder()
                .available(available)
                .derivable(derivable)
                .missing(missing)
                .build();
    }

    private PatientContextResponse.ModelFeatures evaluateHeartFeatures(Integer age, String gender, String bp, Double sugar, Integer pulse, List<String> symptoms) {
        List<String> available = new ArrayList<>();
        List<String> derivable = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        if (age != null) available.add("age"); else missing.add("age");
        if (gender != null && !gender.isBlank()) available.add("sex"); else missing.add("sex");

        if (bp != null && !bp.isBlank()) derivable.add("trestbps"); else missing.add("trestbps");
        if (sugar != null) derivable.add("fbs"); else missing.add("fbs");
        if (pulse != null) derivable.add("thalch"); else missing.add("thalch");
        if (symptoms != null && !symptoms.isEmpty()) derivable.add("cp"); else missing.add("cp");

        missing.add("chol");
        missing.add("restecg");
        missing.add("exang");
        missing.add("oldpeak");
        missing.add("slope");
        missing.add("ca");
        missing.add("thal");

        return PatientContextResponse.ModelFeatures.builder()
                .available(available)
                .derivable(derivable)
                .missing(missing)
                .build();
    }

    private PatientContextResponse.ModelFeatures evaluateCkdFeatures(Integer age, String bp, Double sugar, List<String> medicalConditions, String diet, List<String> symptoms) {
        List<String> available = new ArrayList<>();
        List<String> derivable = new ArrayList<>();
        List<String> missing = new ArrayList<>();

        if (age != null) available.add("age"); else missing.add("age");
        if (sugar != null) available.add("bgr"); else missing.add("bgr");

        if (bp != null && !bp.isBlank()) derivable.add("bp"); else missing.add("bp");

        if (medicalConditions != null) {
            derivable.add("htn");
            derivable.add("dm");
            derivable.add("cad");
            derivable.add("ane");
        } else {
            missing.add("htn");
            missing.add("dm");
            missing.add("cad");
            missing.add("ane");
        }

        if (diet != null && !diet.isBlank()) derivable.add("appet"); else missing.add("appet");
        if (symptoms != null) derivable.add("pe"); else missing.add("pe");

        missing.addAll(Arrays.asList("sg", "al", "su", "bu", "sc", "sod", "pot", "hemo", "pcv", "wc", "rc", "rbc", "pc", "pcc", "ba"));

        return PatientContextResponse.ModelFeatures.builder()
                .available(available)
                .derivable(derivable)
                .missing(missing)
                .build();
    }
}
