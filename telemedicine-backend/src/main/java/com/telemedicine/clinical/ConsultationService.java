package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.dto.ConsultationDto;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.common.entity.PatientDoctorRelationship;
import com.telemedicine.common.entity.PatientDoctorRelationshipRepository;
import com.telemedicine.dashboard.NotificationService;
import com.telemedicine.audit.AuditLogService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class ConsultationService {

    @Autowired private ConsultationRepository consultationRepository;
    @Autowired private PatientDoctorRelationshipRepository relationshipRepository;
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

        if (dto.getPatientVisibleNotes() != null) existing.setPatientVisibleNotes(dto.getPatientVisibleNotes());
        if (dto.getPrivateClinicalNotes() != null) existing.setPrivateClinicalNotes(dto.getPrivateClinicalNotes());
        existing.setPrimaryDiagnosis(dto.getPrimaryDiagnosis());
        existing.setSecondaryDiagnosis(dto.getSecondaryDiagnosis());
        existing.setSeverity(dto.getSeverity());
        existing.setSymptoms(dto.getSymptoms());
        existing.setObservations(dto.getObservations());
        existing.setInvestigationRequestIds(dto.getInvestigationRequestIds());
        existing.setPrescriptionId(dto.getPrescriptionId());
        existing.setFollowUpDate(dto.getFollowUpDate());
        existing.setFollowUpRemarks(dto.getFollowUpRemarks());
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
                // Audit: consultation completed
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

        return ApiResponse.<Consultation>builder().success(true).data(consultationRepository.save(existing)).build();
    }

    public ApiResponse<List<Consultation>> getPatientConsultations(String patientId) {
        List<Consultation> list = consultationRepository.findByPatientIdOrderByConsultationDateDesc(patientId);
        // Exclude private clinical notes for patient retrieval
        list.forEach(c -> c.setPrivateClinicalNotes(null));
        return ApiResponse.<List<Consultation>>builder().success(true).data(list).build();
    }

    public ApiResponse<List<Consultation>> getDoctorConsultations(String doctorId) {
        return ApiResponse.<List<Consultation>>builder()
                .success(true)
                .data(consultationRepository.findByDoctorIdOrderByConsultationDateDesc(doctorId))
                .build();
    }

    public ApiResponse<List<Consultation>> getDoctorQueue(String doctorId) {
        return ApiResponse.<List<Consultation>>builder()
                .success(true)
                .data(consultationRepository.findByDoctorIdAndStatusOrderByConsultationDateDesc(doctorId, "SCHEDULED"))
                .build();
    }
}
