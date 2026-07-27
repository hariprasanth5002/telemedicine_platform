package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.common.entity.HealthRecordRepository;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class HealthRecordService {

    @Autowired
    private HealthRecordRepository healthRecordRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private NotificationService notificationService;

    public ApiResponse<HealthRecord> createHealthRecord(HealthRecord record, String actorId) {
        if (record.getConsultationId() != null) {
            Consultation consultation = consultationRepository.findById(record.getConsultationId())
                    .orElseThrow(() -> new RuntimeException("Consultation not found"));
            if ("COMPLETED".equals(consultation.getStatus())) {
                throw new RuntimeException("403: Cannot add records to a completed consultation.");
            }
        }

        record.setCreatedAt(new Date());
        record.setUpdatedAt(new Date());
        HealthRecord saved = healthRecordRepository.save(record);

        // Notify patient if created by someone else (like a doctor)
        if (!actorId.equals(record.getPatientId())) {
            notificationService.createNotification(
                    record.getPatientId(),
                    "New Health Record Added",
                    "A new " + record.getType() + " record was added to your profile.",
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

        updated.setId(id);
        updated.setCreatedAt(existing.getCreatedAt());
        updated.setUpdatedAt(new Date());
        HealthRecord saved = healthRecordRepository.save(updated);

        if (!actorId.equals(saved.getPatientId())) {
            notificationService.createNotification(
                    saved.getPatientId(),
                    "Health Record Updated",
                    "Your health record has been updated by your doctor.",
                    "RECORD_UPDATE",
                    saved.getId()
            );
        }
        return ApiResponse.<HealthRecord>builder().success(true).data(saved).build();
    }

    public ApiResponse<List<HealthRecord>> getPatientRecords(String patientId) {
        List<HealthRecord> records = healthRecordRepository.findByPatientIdOrderByRecordDateDesc(patientId);
        return ApiResponse.<List<HealthRecord>>builder().success(true).data(records).build();
    }
}
