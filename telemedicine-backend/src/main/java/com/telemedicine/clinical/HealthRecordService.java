package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.common.entity.HealthRecordRepository;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Optional;

@Service
public class HealthRecordService {

    @Autowired private HealthRecordRepository healthRecordRepository;
    @Autowired private ConsultationRepository consultationRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private NotificationService notificationService;

    /**
     * Patient-editable fields only:
     * height, weight, bloodGroup, lifestyle, allergies.
     * Clinical vitals (BP, pulse, SpO2, temp, sugar) are DOCTOR/HW only.
     */
    private static final List<String> PATIENT_WRITABLE_VITAL_FIELDS =
            List.of("height", "weight", "bloodGroup");

    public ApiResponse<HealthRecord> createHealthRecord(HealthRecord record, String actorId) {
        if (record.getConsultationId() != null) {
            Consultation consultation = consultationRepository.findById(record.getConsultationId())
                    .orElseThrow(() -> new RuntimeException("Consultation not found"));
            if ("COMPLETED".equals(consultation.getStatus())) {
                throw new RuntimeException("403: Cannot add records to a completed consultation.");
            }
        }

        // Determine if caller is a patient
        boolean isPatient = isPatientRole(actorId);

        String targetPatientId = isPatient ? actorId : (record.getPatientId() != null ? record.getPatientId() : actorId);
        record.setPatientId(targetPatientId);

        // If GENERAL_CHECKUP, update existing one if it exists to avoid duplicates
        if ("GENERAL_CHECKUP".equals(record.getType()) || record.getType() == null) {
            record.setType("GENERAL_CHECKUP");
            List<HealthRecord> existingRecords = healthRecordRepository.findByPatientIdOrderByCreatedAtDesc(targetPatientId);
            HealthRecord existingGeneral = existingRecords.stream()
                    .filter(r -> "GENERAL_CHECKUP".equals(r.getType()))
                    .findFirst()
                    .orElse(null);
            if (existingGeneral != null) {
                return updateHealthRecord(existingGeneral.getId(), record, actorId);
            }
        }

        if (isPatient) {
            // Patients cannot write clinical vitals — strip them
            sanitizePatientVitals(record);
        }

        // Derive BMI from height+weight if possible
        deriveBmi(record);

        if (record.getRecordDate() == null) {
            record.setRecordDate(new Date());
        }
        record.setCreatedAt(new Date());
        record.setUpdatedAt(new Date());
        HealthRecord saved = healthRecordRepository.save(record);

        if (!actorId.equals(record.getPatientId())) {
            notificationService.createNotification(
                    record.getPatientId(),
                    "Health Record Added",
                    "A new health record was added to your profile.",
                    "RECORD_UPDATE",
                    saved.getId()
            );
        }

        return ApiResponse.<HealthRecord>builder().success(true).data(saved).build();
    }

    public ApiResponse<HealthRecord> updateHealthRecord(String id, HealthRecord updated, String actorId) {
        HealthRecord existing = healthRecordRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Health record not found"));

        if (existing.getConsultationId() != null) {
            Consultation consultation = consultationRepository.findById(existing.getConsultationId())
                    .orElse(null);
            if (consultation != null && "COMPLETED".equals(consultation.getStatus())) {
                throw new RuntimeException("403: Cannot modify records of a completed consultation.");
            }
        }

        boolean isPatient = isPatientRole(actorId);

        if (isPatient) {
            // Patient can only update lifestyle and basic self-reported fields
            // Merge only patient-safe fields into existing
            applyPatientAllowedFields(existing, updated);
        } else {
            // Doctor/HW: apply full update with partial field merge
            applyFullUpdate(existing, updated);
        }

        // Always re-derive BMI from stored height+weight
        deriveBmi(existing);

        existing.setUpdatedAt(new Date());
        HealthRecord saved = healthRecordRepository.save(existing);

        if (!actorId.equals(saved.getPatientId())) {
            notificationService.createNotification(
                    saved.getPatientId(),
                    "Health Record Updated",
                    "Your health record has been updated.",
                    "RECORD_UPDATE",
                    saved.getId()
            );
        }
        return ApiResponse.<HealthRecord>builder().success(true).data(saved).build();
    }

    public ApiResponse<List<HealthRecord>> getPatientRecords(String patientId) {
        String resolvedId = patientId;
        Optional<User> userOpt = userRepository.findByPatientId(patientId);
        if (userOpt.isPresent()) {
            resolvedId = userOpt.get().getId();
        }
        List<HealthRecord> records = healthRecordRepository.findByPatientIdOrderByCreatedAtDesc(resolvedId);
        if (records.isEmpty() && !resolvedId.equals(patientId)) {
            records = healthRecordRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
        }
        return ApiResponse.<List<HealthRecord>>builder().success(true).data(records).build();
    }

    // ─── Helpers ────────────────────────────────────────────────────────────────

    private boolean isPatientRole(String actorId) {
        if (actorId == null) return false;
        User user = userRepository.findById(actorId).orElse(null);
        return user != null && user.getRole() != null && "PATIENT".equals(user.getRole().name());
    }

    /** Remove clinical vitals from a patient-submitted record. */
    private void sanitizePatientVitals(HealthRecord record) {
        HealthRecord.Vitals vitals = record.getVitals();
        if (vitals == null) return;
        vitals.setBloodPressure(null);
        vitals.setPulse(null);
        vitals.setOxygenSaturation(null);
        vitals.setTemperature(null);
        vitals.setRespiratoryRate(null);
        vitals.setSteps(null);
        vitals.setSugar(null);
    }

    /** Apply only patient-allowed fields from incoming to existing record.
     *  Per requirements: PATIENT can ONLY update their own Weight. Everything else is read-only.
     */
    private void applyPatientAllowedFields(HealthRecord existing, HealthRecord incoming) {
        // Only weight is patient-editable
        HealthRecord.Vitals inVitals = incoming.getVitals();
        if (inVitals != null && inVitals.getWeight() != null) {
            HealthRecord.Vitals exVitals = existing.getVitals();
            if (exVitals == null) exVitals = new HealthRecord.Vitals();
            exVitals.setWeight(inVitals.getWeight());
            // Explicitly do NOT copy BP, pulse, SpO2, temp, sugar, height, bloodGroup from patient
            existing.setVitals(exVitals);
        }
    }

    /** Doctor/HW: apply all updatable fields with safe partial merging. */
    private void applyFullUpdate(HealthRecord existing, HealthRecord incoming) {
        if (incoming.getVitals() != null) {
            HealthRecord.Vitals inV = incoming.getVitals();
            HealthRecord.Vitals exV = existing.getVitals();
            if (exV == null) {
                exV = new HealthRecord.Vitals();
                existing.setVitals(exV);
            }
            if (inV.getHeight() != null) exV.setHeight(inV.getHeight());
            if (inV.getWeight() != null) exV.setWeight(inV.getWeight());
            if (inV.getBloodGroup() != null && !inV.getBloodGroup().isBlank()) exV.setBloodGroup(inV.getBloodGroup());
            if (inV.getBloodPressure() != null && !inV.getBloodPressure().isBlank()) exV.setBloodPressure(inV.getBloodPressure());
            if (inV.getPulse() != null) exV.setPulse(inV.getPulse());
            if (inV.getSugar() != null) exV.setSugar(inV.getSugar());
            if (inV.getOxygenSaturation() != null) exV.setOxygenSaturation(inV.getOxygenSaturation());
            if (inV.getTemperature() != null) exV.setTemperature(inV.getTemperature());
        }
        if (incoming.getMedicalConditions() != null) existing.setMedicalConditions(incoming.getMedicalConditions());
        if (incoming.getAllergies() != null) existing.setAllergies(incoming.getAllergies());
        if (incoming.getSmoking() != null)  existing.setSmoking(incoming.getSmoking());
        if (incoming.getAlcohol() != null)  existing.setAlcohol(incoming.getAlcohol());
        if (incoming.getExercise() != null) existing.setExercise(incoming.getExercise());
        if (incoming.getDiet() != null)     existing.setDiet(incoming.getDiet());
        if (incoming.getSleep() != null)    existing.setSleep(incoming.getSleep());
        if (incoming.getSymptoms() != null) existing.setSymptoms(incoming.getSymptoms());
        if (incoming.getPrimaryDiagnosis() != null) existing.setPrimaryDiagnosis(incoming.getPrimaryDiagnosis());
        if (incoming.getSecondaryDiagnosis() != null) existing.setSecondaryDiagnosis(incoming.getSecondaryDiagnosis());
        if (incoming.getSeverity() != null) existing.setSeverity(incoming.getSeverity());
        if (incoming.getClinicalNotes() != null) existing.setClinicalNotes(incoming.getClinicalNotes());
        if (incoming.getFollowUpRemarks() != null) existing.setFollowUpRemarks(incoming.getFollowUpRemarks());
        if (incoming.getDoctorInstructions() != null) existing.setDoctorInstructions(incoming.getDoctorInstructions());
        if (incoming.getNextVisitDate() != null) existing.setNextVisitDate(incoming.getNextVisitDate());
        if (incoming.getRecordDate() != null) existing.setRecordDate(incoming.getRecordDate());
        if (incoming.getStatus() != null) existing.setStatus(incoming.getStatus());
        if (incoming.getDoctorId() != null) existing.setDoctorId(incoming.getDoctorId());
    }

    /** Derive BMI from vitals.height + vitals.weight. */
    private void deriveBmi(HealthRecord record) {
        HealthRecord.Vitals vitals = record.getVitals();
        if (vitals == null) return;
        if (vitals.getHeight() != null && vitals.getWeight() != null && vitals.getHeight() > 0) {
            double heightM = vitals.getHeight() / 100.0;
            vitals.setBmi(Math.round((vitals.getWeight() / (heightM * heightM)) * 10.0) / 10.0);
        }
    }
}
