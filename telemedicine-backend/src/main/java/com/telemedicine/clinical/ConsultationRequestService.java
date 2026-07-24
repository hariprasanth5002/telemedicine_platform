package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.ConsultationRequest;
import com.telemedicine.common.entity.ConsultationRequestRepository;
import com.telemedicine.common.entity.PatientDoctorRelationship;
import com.telemedicine.common.entity.PatientDoctorRelationshipRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;
import java.util.List;

@Service
public class ConsultationRequestService {

    @Autowired
    private ConsultationRequestRepository consultationRequestRepository;

    @Autowired
    private PatientDoctorRelationshipRepository relationshipRepository;

    @Autowired
    private NotificationService notificationService;

    public ApiResponse<ConsultationRequest> createRequest(ConsultationRequest request, String patientId) {
        request.setPatientId(patientId);
        request.setStatus("PENDING");
        ConsultationRequest saved = consultationRequestRepository.save(request);

        // Notify doctor if specified
        if (saved.getDoctorId() != null) {
            notificationService.createNotification(
                saved.getDoctorId(),
                "New Consultation Request",
                "A patient has requested a consultation with you.",
                "CONSULTATION_REQUEST",
                saved.getId()
            );
        }

        return ApiResponse.<ConsultationRequest>builder().success(true).data(saved).build();
    }

    public ApiResponse<List<ConsultationRequest>> getPatientRequests(String patientId) {
        return ApiResponse.<List<ConsultationRequest>>builder()
            .success(true)
            .data(consultationRequestRepository.findByPatientIdOrderByCreatedAtDesc(patientId))
            .build();
    }

    public ApiResponse<List<ConsultationRequest>> getDoctorRequests(String doctorId) {
        return ApiResponse.<List<ConsultationRequest>>builder()
            .success(true)
            .data(consultationRequestRepository.findByDoctorIdAndStatusOrderByCreatedAtDesc(doctorId, "PENDING"))
            .build();
    }

    public ApiResponse<ConsultationRequest> updateStatus(String requestId, String status, String doctorId) {
        ConsultationRequest req = consultationRequestRepository.findById(requestId).orElseThrow();
        req.setStatus(status);
        ConsultationRequest saved = consultationRequestRepository.save(req);

        // When accepted, register the doctor-patient relationship (idempotent)
        if ("ACCEPTED".equals(status) && req.getDoctorId() != null) {
            if (!relationshipRepository.existsByDoctorIdAndPatientId(req.getDoctorId(), req.getPatientId())) {
                relationshipRepository.save(PatientDoctorRelationship.builder()
                        .doctorId(req.getDoctorId())
                        .patientId(req.getPatientId())
                        .build());
            }
        }

        // Notify patient
        String message = "ACCEPTED".equals(status) 
            ? "Your consultation request has been accepted by the doctor."
            : "Your consultation request has been declined.";
        notificationService.createNotification(saved.getPatientId(), "Request Update", message, "CONSULTATION_REQUEST", saved.getId());

        return ApiResponse.<ConsultationRequest>builder().success(true).data(saved).build();
    }
}
