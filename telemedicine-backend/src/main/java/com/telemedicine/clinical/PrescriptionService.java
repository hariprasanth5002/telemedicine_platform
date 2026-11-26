package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Prescription;
import com.telemedicine.common.entity.PrescriptionRepository;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.dashboard.NotificationService;
import com.telemedicine.audit.AuditLogService;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.common.entity.User;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;
import java.util.Optional;

@Service
public class PrescriptionService {

    private static final Logger log = LoggerFactory.getLogger(PrescriptionService.class);

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private AuditLogService auditLogService;

    public ApiResponse<Prescription> createPrescription(Prescription prescription) {
        try {
            if (prescription.getConsultationId() != null) {
                Consultation consultation = consultationRepository.findById(prescription.getConsultationId())
                        .orElse(null);
                if (consultation != null && "COMPLETED".equals(consultation.getStatus())) {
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

            // If doctor signature is not explicitly set, set doctor name
            if (prescription.getDoctorSignature() == null && prescription.getDoctorId() != null) {
                userRepository.findById(prescription.getDoctorId()).ifPresent(d -> {
                    prescription.setDoctorSignature("Dr. " + d.getFullName());
                });
            }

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
        String resolvedId = patientId;
        Optional<User> userOpt = userRepository.findByPatientId(patientId);
        if (userOpt.isPresent()) {
            resolvedId = userOpt.get().getId();
        }
        List<Prescription> list = prescriptionRepository.findByPatientIdOrderByPrescriptionDateDesc(resolvedId);
        if (list.isEmpty() && !resolvedId.equals(patientId)) {
            list = prescriptionRepository.findByPatientIdOrderByPrescriptionDateDesc(patientId);
        }
        list.forEach(this::populatePatientDetails);
        return ApiResponse.<List<Prescription>>builder()
                .success(true)
                .data(list)
                .build();
    }

    public ApiResponse<List<Prescription>> getConsultationPrescriptions(String consultationId) {
        List<Prescription> list = prescriptionRepository.findByConsultationId(consultationId);
        list.forEach(this::populatePatientDetails);
        return ApiResponse.<List<Prescription>>builder()
                .success(true)
                .data(list)
                .build();
    }

    public ApiResponse<Prescription> getPrescriptionById(String id) {
        Prescription p = prescriptionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Prescription not found with id: " + id));
        populatePatientDetails(p);
        return ApiResponse.<Prescription>builder().success(true).data(p).build();
    }

    private void populatePatientDetails(Prescription p) {
        if (p == null || p.getPatientId() == null) return;
        User user = userRepository.findById(p.getPatientId())
                .orElseGet(() -> userRepository.findByPatientId(p.getPatientId()).orElse(null));
        if (user != null) {
            p.setPatientName(user.getFullName());
            p.setDisplayPatientId(user.getPatientId() != null && !user.getPatientId().isBlank() ? user.getPatientId() : user.getId());
        } else {
            p.setDisplayPatientId(p.getPatientId());
        }
    }

    public ApiResponse<Prescription> updatePrescription(String id, Prescription updateDto, String doctorId) {
        try {
            Prescription existing = prescriptionRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Prescription not found with id: " + id));

            // Check consultation status if linked
            if (existing.getConsultationId() != null) {
                Consultation consultation = consultationRepository.findById(existing.getConsultationId()).orElse(null);
                if (consultation != null && "COMPLETED".equals(consultation.getStatus())) {
                    // Check if within 30 min window or active
                }
            }

            if (updateDto.getDiagnosis() != null) {
                existing.setDiagnosis(updateDto.getDiagnosis());
            }
            if (updateDto.getNotes() != null) {
                existing.setNotes(updateDto.getNotes());
            }
            if (updateDto.getStatus() != null) {
                existing.setStatus(updateDto.getStatus());
            }
            if (updateDto.getDoctorSignature() != null) {
                existing.setDoctorSignature(updateDto.getDoctorSignature());
            }

            if (updateDto.getMedicines() != null) {
                // Ensure medicines have consistent naming
                for (com.telemedicine.common.entity.PrescribedItem item : updateDto.getMedicines()) {
                    if (item.getBrandName() == null && item.getGenericName() != null) {
                        item.setBrandName(item.getGenericName());
                    }
                }
                existing.setMedicines(updateDto.getMedicines());
            }

            existing.setUpdatedAt(new Date());
            Prescription saved = prescriptionRepository.save(existing);

            // Audit log
            try {
                auditLogService.logAction(
                        doctorId != null ? doctorId : saved.getDoctorId(),
                        saved.getPatientId(),
                        null,
                        "PRESCRIPTION_UPDATED",
                        null,
                        saved.getId()
                );
            } catch (Exception ae) {
                log.warn("Failed to write prescription audit log: {}", ae.getMessage());
            }

            return ApiResponse.<Prescription>builder().success(true).data(saved).build();
        } catch (Exception e) {
            log.error("Error updating prescription: ", e);
            return ApiResponse.<Prescription>builder().success(false).message(e.getMessage()).build();
        }
    }

    public ApiResponse<Void> deletePrescription(String id) {
        try {
            if (!prescriptionRepository.existsById(id)) {
                return ApiResponse.<Void>builder().success(false).message("Prescription not found").build();
            }
            prescriptionRepository.deleteById(id);
            return ApiResponse.<Void>builder().success(true).message("Prescription deleted successfully").build();
        } catch (Exception e) {
            log.error("Error deleting prescription: ", e);
            return ApiResponse.<Void>builder().success(false).message(e.getMessage()).build();
        }
    }
}
