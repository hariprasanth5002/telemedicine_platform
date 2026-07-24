package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthWorkerRequest;
import com.telemedicine.common.entity.HealthWorkerRequestRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class HealthWorkerRequestService {

    @Autowired
    private HealthWorkerRequestRepository healthWorkerRequestRepository;

    @Autowired
    private NotificationService notificationService;

    public ApiResponse<HealthWorkerRequest> createRequest(HealthWorkerRequest request, String patientId) {
        request.setPatientId(patientId);
        request.setStatus("PENDING");
        HealthWorkerRequest saved = healthWorkerRequestRepository.save(request);

        return ApiResponse.<HealthWorkerRequest>builder().success(true).data(saved).build();
    }

    public ApiResponse<List<HealthWorkerRequest>> getPatientRequests(String patientId) {
        return ApiResponse.<List<HealthWorkerRequest>>builder()
            .success(true)
            .data(healthWorkerRequestRepository.findByPatientIdOrderByCreatedAtDesc(patientId))
            .build();
    }

    public ApiResponse<List<HealthWorkerRequest>> getPendingRequests() {
        return ApiResponse.<List<HealthWorkerRequest>>builder()
            .success(true)
            .data(healthWorkerRequestRepository.findByStatusOrderByCreatedAtDesc("PENDING"))
            .build();
    }

    public ApiResponse<HealthWorkerRequest> updateStatus(String id, String status) {
        HealthWorkerRequest req = healthWorkerRequestRepository.findById(id).orElseThrow();
        req.setStatus(status);
        HealthWorkerRequest saved = healthWorkerRequestRepository.save(req);

        notificationService.createNotification(
            saved.getPatientId(),
            "Visit Request Update",
            "Your health worker visit request status has been updated to: " + status,
            "HEALTH_WORKER_REQUEST",
            saved.getId()
        );

        return ApiResponse.<HealthWorkerRequest>builder().success(true).data(saved).build();
    }
}
