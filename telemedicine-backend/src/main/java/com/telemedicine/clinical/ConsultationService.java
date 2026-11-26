package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.dto.ConsultationDto;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.common.entity.PatientDoctorRelationship;
import com.telemedicine.common.entity.PatientDoctorRelationshipRepository;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.common.entity.HealthRecordRepository;
import com.telemedicine.dashboard.NotificationService;
import com.telemedicine.audit.AuditLogService;
import com.telemedicine.common.entity.PrescriptionRepository;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.common.entity.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Optional;

@Service
public class ConsultationService {

    @Autowired private ConsultationRepository consultationRepository;
    @Autowired private PatientDoctorRelationshipRepository relationshipRepository;
    @Autowired private HealthRecordRepository healthRecordRepository;
    @Autowired private PrescriptionRepository prescriptionRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private NotificationService notificationService;
    @Autowired private AuditLogService auditLogService;

    public ApiResponse<Consultation> createConsultation(String doctorId, String patientId, ConsultationDto dto) {
        Consultation consultation = Consultation.builder()
                .doctorId(doctorId)
                .patientId(patientId)
                .appointmentId(dto.getAppointmentId())
                .requestId(dto.getRequestId())
                .consultationDate(dto.getConsultationDate() != null ? dto.getConsultationDate() : new Date())
                .height(dto.getHeight())
                .weight(dto.getWeight())
                .bloodPressure(dto.getBloodPressure())
                .pulse(dto.getPulse())
                .oxygenSaturation(dto.getOxygenSaturation())
                .temperature(dto.getTemperature())
                .sugar(dto.getSugar())
                .chiefComplaints(dto.getChiefComplaints())
                .symptoms(dto.getSymptoms())
                .observations(dto.getObservations())
                .primaryDiagnosis(dto.getPrimaryDiagnosis())
                .secondaryDiagnosis(dto.getSecondaryDiagnosis())
                .severity(dto.getSeverity())
                .patientVisibleNotes(dto.getPatientVisibleNotes() != null ? dto.getPatientVisibleNotes() : dto.getDoctorNotes())
                .privateClinicalNotes(dto.getPrivateClinicalNotes())
                .investigationRequestIds(dto.getInvestigationRequestIds())
                .prescriptionId(dto.getPrescriptionId())
                .followUpDate(dto.getFollowUpDate())
                .followUpRemarks(dto.getFollowUpRemarks())
                .status("IN_PROGRESS")
                .build();

        Consultation saved = consultationRepository.save(consultation);

        if (!relationshipRepository.existsByDoctorIdAndPatientId(doctorId, patientId)) {
            relationshipRepository.save(PatientDoctorRelationship.builder()
                    .doctorId(doctorId)
                    .patientId(patientId)
                    .build());
        }

        // Sync to HealthRecord
        syncToHealthRecord(saved);

        // Notify patient that a consultation has been initiated
        notificationService.notifyConsultationCreated(patientId, saved.getId());

        // Audit: consultation created
        auditLogService.logAction(
                doctorId,
                patientId,
                saved.getAppointmentId(),
                "CONSULTATION_CREATED",
                null,
                saved.getId()
        );

        populateDisplayFields(saved);
        return ApiResponse.<Consultation>builder().success(true).data(saved).build();
    }

    public ApiResponse<Consultation> updateConsultation(String consultationId, String doctorId, ConsultationDto dto) {
        Consultation existing = consultationRepository.findById(consultationId)
                .orElseThrow(() -> new RuntimeException("Consultation not found"));

        if (!existing.getDoctorId().equals(doctorId)) {
            return ApiResponse.<Consultation>builder().success(false).message("Unauthorized").build();
        }

        if ("COMPLETED".equals(existing.getStatus())) {
            return ApiResponse.<Consultation>builder().success(false).message("Cannot edit a completed consultation.").build();
        }

        // Update vitals (doctor-entered clinical values)
        if (dto.getHeight() != null) existing.setHeight(dto.getHeight());
        if (dto.getWeight() != null) existing.setWeight(dto.getWeight());
        if (dto.getBloodPressure() != null) existing.setBloodPressure(dto.getBloodPressure());
        if (dto.getPulse() != null) existing.setPulse(dto.getPulse());
        if (dto.getOxygenSaturation() != null) existing.setOxygenSaturation(dto.getOxygenSaturation());
        if (dto.getTemperature() != null) existing.setTemperature(dto.getTemperature());
        if (dto.getSugar() != null) existing.setSugar(dto.getSugar());

        // Update encounter-specific data
        if (dto.getChiefComplaints() != null) existing.setChiefComplaints(dto.getChiefComplaints());
        if (dto.getSymptoms() != null) existing.setSymptoms(dto.getSymptoms());
        if (dto.getObservations() != null) existing.setObservations(dto.getObservations());
        if (dto.getPrimaryDiagnosis() != null) existing.setPrimaryDiagnosis(dto.getPrimaryDiagnosis());
        if (dto.getSecondaryDiagnosis() != null) existing.setSecondaryDiagnosis(dto.getSecondaryDiagnosis());
        if (dto.getSeverity() != null) existing.setSeverity(dto.getSeverity());
        if (dto.getPatientVisibleNotes() != null) existing.setPatientVisibleNotes(dto.getPatientVisibleNotes());
        if (dto.getDoctorNotes() != null && existing.getPatientVisibleNotes() == null) existing.setPatientVisibleNotes(dto.getDoctorNotes());
        if (dto.getPrivateClinicalNotes() != null) existing.setPrivateClinicalNotes(dto.getPrivateClinicalNotes());
        if (dto.getInvestigationRequestIds() != null) existing.setInvestigationRequestIds(dto.getInvestigationRequestIds());
        if (dto.getPrescriptionId() != null) existing.setPrescriptionId(dto.getPrescriptionId());
        if (dto.getFollowUpDate() != null) existing.setFollowUpDate(dto.getFollowUpDate());
        if (dto.getFollowUpRemarks() != null) existing.setFollowUpRemarks(dto.getFollowUpRemarks());

        if (dto.getStatus() != null) {
            String oldStatus = existing.getStatus();
            existing.setStatus(dto.getStatus());
            if ("COMPLETED".equals(dto.getStatus())) {
                notificationService.createNotification(
                        existing.getPatientId(),
                        "Consultation Completed",
                        "Your consultation has been recorded by your doctor.",
                        "CONSULTATION",
                        existing.getId()
                );
                auditLogService.logAction(
                        doctorId,
                        existing.getPatientId(),
                        existing.getAppointmentId(),
                        "CONSULTATION_COMPLETED",
                        oldStatus,
                        "COMPLETED"
                );
            }
        }

        Consultation savedConsultation = consultationRepository.save(existing);

        // Sync clinical vitals, diagnosis, notes, symptoms into the persistent GENERAL_CHECKUP record
        syncToHealthRecord(savedConsultation);

        populateDisplayFields(savedConsultation);
        return ApiResponse.<Consultation>builder().success(true).data(savedConsultation).build();
    }

    /**
     * Syncs clinical vitals, diagnosis, symptoms, clinical notes, and follow-up data
     * from a consultation into the patient's ONE persistent GENERAL_CHECKUP HealthRecord.
     */
    private void syncToHealthRecord(Consultation consultation) {
        List<HealthRecord> existing = healthRecordRepository.findByPatientIdOrderByCreatedAtDesc(consultation.getPatientId());
        HealthRecord record = existing.stream()
                .filter(r -> "GENERAL_CHECKUP".equals(r.getType()))
                .findFirst()
                .orElse(null);

        if (record == null) {
            record = HealthRecord.builder()
                    .patientId(consultation.getPatientId())
                    .doctorId(consultation.getDoctorId())
                    .type("GENERAL_CHECKUP")
                    .status("ACTIVE")
                    .recordDate(new Date())
                    .createdAt(new Date())
                    .build();
        }

        HealthRecord.Vitals vitals = record.getVitals();
        if (vitals == null) {
            vitals = new HealthRecord.Vitals();
        }

        if (consultation.getHeight() != null) vitals.setHeight(consultation.getHeight());
        if (consultation.getWeight() != null) vitals.setWeight(consultation.getWeight());
        if (consultation.getBloodPressure() != null && !consultation.getBloodPressure().isBlank())
            vitals.setBloodPressure(consultation.getBloodPressure());
        if (consultation.getPulse() != null) vitals.setPulse(consultation.getPulse());
        if (consultation.getOxygenSaturation() != null) vitals.setOxygenSaturation(consultation.getOxygenSaturation());
        if (consultation.getTemperature() != null) vitals.setTemperature(consultation.getTemperature());
        if (consultation.getSugar() != null) vitals.setSugar(consultation.getSugar());

        // Derive BMI
        if (vitals.getHeight() != null && vitals.getWeight() != null && vitals.getHeight() > 0) {
            double heightM = vitals.getHeight() / 100.0;
            vitals.setBmi(Math.round((vitals.getWeight() / (heightM * heightM)) * 10.0) / 10.0);
        }
        record.setVitals(vitals);

        if (consultation.getPrimaryDiagnosis() != null && !consultation.getPrimaryDiagnosis().isBlank()) {
            record.setPrimaryDiagnosis(consultation.getPrimaryDiagnosis());
        }
        if (consultation.getSecondaryDiagnosis() != null && !consultation.getSecondaryDiagnosis().isBlank()) {
            record.setSecondaryDiagnosis(consultation.getSecondaryDiagnosis());
        }
        if (consultation.getSeverity() != null && !consultation.getSeverity().isBlank()) {
            record.setSeverity(consultation.getSeverity());
        }
        if (consultation.getSymptoms() != null && !consultation.getSymptoms().isEmpty()) {
            record.setSymptoms(consultation.getSymptoms());
        }

        // Clinical notes synchronization
        String notes = consultation.getPrivateClinicalNotes() != null && !consultation.getPrivateClinicalNotes().isBlank()
                ? consultation.getPrivateClinicalNotes()
                : (consultation.getPatientVisibleNotes() != null && !consultation.getPatientVisibleNotes().isBlank()
                    ? consultation.getPatientVisibleNotes()
                    : consultation.getObservations());
        if (notes != null && !notes.isBlank()) {
            record.setClinicalNotes(notes);
        }

        if (consultation.getFollowUpDate() != null) {
            record.setNextVisitDate(consultation.getFollowUpDate());
        }
        if (consultation.getFollowUpRemarks() != null && !consultation.getFollowUpRemarks().isBlank()) {
            record.setFollowUpRemarks(consultation.getFollowUpRemarks());
        }
        if (consultation.getDoctorId() != null) {
            record.setDoctorId(consultation.getDoctorId());
        }

        record.setUpdatedAt(new Date());
        healthRecordRepository.save(record);
    }

    public ApiResponse<List<Consultation>> getPatientConsultations(String patientId) {
        String resolvedId = patientId;
        Optional<User> userOpt = userRepository.findByPatientId(patientId);
        if (userOpt.isPresent()) {
            resolvedId = userOpt.get().getId();
        }
        List<Consultation> list = consultationRepository.findByPatientIdOrderByConsultationDateDesc(resolvedId);
        if (list.isEmpty() && !resolvedId.equals(patientId)) {
            list = consultationRepository.findByPatientIdOrderByConsultationDateDesc(patientId);
        }
        for (Consultation c : list) {
            c.setPrivateClinicalNotes(null);
            populateDisplayFields(c);
        }
        return ApiResponse.<List<Consultation>>builder().success(true).data(list).build();
    }

    public ApiResponse<List<Consultation>> getDoctorConsultations(String doctorId) {
        List<Consultation> list = consultationRepository.findByDoctorIdOrderByConsultationDateDesc(doctorId);
        list.forEach(this::populateDisplayFields);
        return ApiResponse.<List<Consultation>>builder().success(true).data(list).build();
    }

    public ApiResponse<List<Consultation>> getDoctorQueue(String doctorId) {
        List<Consultation> list = consultationRepository.findByDoctorIdAndStatusOrderByConsultationDateDesc(doctorId, "SCHEDULED");
        list.forEach(this::populateDisplayFields);
        return ApiResponse.<List<Consultation>>builder().success(true).data(list).build();
    }

    public ApiResponse<Consultation> getConsultationById(String consultationId, String actorId, com.telemedicine.common.entity.Role role) {
        Consultation c = consultationRepository.findById(consultationId)
                .orElseThrow(() -> new RuntimeException("Consultation not found"));

        if (role != null && role.name().equals("PATIENT")) {
            if (!c.getPatientId().equals(actorId)) {
                throw new RuntimeException("Access denied");
            }
            c.setPrivateClinicalNotes(null);
        }

        if (role != null && role.name().equals("DOCTOR")) {
            if (!c.getDoctorId().equals(actorId)) {
                throw new RuntimeException("Access denied");
            }
        }

        populateDisplayFields(c);
        return ApiResponse.<Consultation>builder().success(true).data(c).build();
    }

    private void populateDisplayFields(Consultation c) {
        if (c == null) return;
        if (c.getDoctorId() != null && (c.getDoctorName() == null || c.getDoctorName().isBlank())) {
            userRepository.findById(c.getDoctorId()).ifPresent(doc -> {
                c.setDoctorName("Dr. " + doc.getFullName());
            });
        }
        if (c.getDiagnosis() == null) {
            c.setDiagnosis(c.getPrimaryDiagnosis());
        }
        if (c.getDoctorNotes() == null) {
            c.setDoctorNotes(c.getPatientVisibleNotes() != null ? c.getPatientVisibleNotes() : c.getObservations());
        }
        if (c.getPrescriptionId() != null && (c.getPrescriptionSummary() == null || c.getPrescriptionSummary().isBlank())) {
            prescriptionRepository.findById(c.getPrescriptionId()).ifPresent(p -> {
                if (p.getMedicines() != null && !p.getMedicines().isEmpty()) {
                    List<String> medNames = p.getMedicines().stream()
                            .map(m -> m.getBrandName() != null ? m.getBrandName() : (m.getGenericName() != null ? m.getGenericName() : "Medicine"))
                            .toList();
                    c.setPrescriptionSummary(String.join(", ", medNames));
                }
            });
        }
    }
}
