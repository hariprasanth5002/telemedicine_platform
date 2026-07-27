package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Prescription;
import com.telemedicine.common.entity.PrescriptionRepository;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.dashboard.NotificationService;
import com.telemedicine.audit.AuditLogService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class PrescriptionService {

    private static final Logger log = LoggerFactory.getLogger(PrescriptionService.class);

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private AuditLogService auditLogService;

    public ApiResponse<Prescription> createPrescription(Prescription prescription) {
        try {
            if (prescription.getConsultationId() != null) {
                Consultation consultation = consultationRepository.findById(prescription.getConsultationId())
                        .orElseThrow(() -> new RuntimeException("Consultation not found"));
                if ("COMPLETED".equals(consultation.getStatus())) {
                    throw new RuntimeException("Cannot create prescription for a completed consultation. Doctors may prescribe only during ACTIVE consultation.");
                }
            }

            if (prescription.getPrescriptionDate() == null) {
                prescription.setPrescriptionDate(new Date());
            }
            if (prescription.getStatus() == null) {
                prescription.setStatus("ISSUED");
            }
            prescription.setCreatedAt(new Date());
            prescription.setUpdatedAt(new Date());

            Prescription saved = prescriptionRepository.save(prescription);

            if (saved.getPatientId() != null) {
                try {
                    notificationService.notifyPrescriptionCreated(saved.getPatientId(), saved.getId());
                } catch (Exception ne) {
                    log.warn("Failed to send prescription notification: {}", ne.getMessage());
                }
                // Audit: prescription added
                try {
                    auditLogService.logAction(
                            saved.getDoctorId(),
                            saved.getPatientId(),
                            null,
                            "PRESCRIPTION_ADDED",
                            null,
                            saved.getId()
                    );
                } catch (Exception ae) {
                    log.warn("Failed to write prescription audit log: {}", ae.getMessage());
                }
            }

            return ApiResponse.<Prescription>builder().success(true).data(saved).build();
        } catch (Exception e) {
            log.error("Error creating prescription: ", e);
            return ApiResponse.<Prescription>builder().success(false).message(e.getMessage()).build();
        }
    }

    public ApiResponse<List<Prescription>> getPatientPrescriptions(String patientId) {
        return ApiResponse.<List<Prescription>>builder()
                .success(true)
                .data(prescriptionRepository.findByPatientIdOrderByPrescriptionDateDesc(patientId))
                .build();
    }

    public ApiResponse<List<Prescription>> getConsultationPrescriptions(String consultationId) {
        return ApiResponse.<List<Prescription>>builder()
                .success(true)
                .data(prescriptionRepository.findByConsultationId(consultationId))
                .build();
    }
}
