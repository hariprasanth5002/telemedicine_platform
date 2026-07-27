package com.telemedicine.healthworker;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.*;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Service
public class HealthWorkerService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HealthWorkerVisitRepository visitRepository;

    @Autowired
    private HealthRecordRepository healthRecordRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private NotificationService notificationService;

    public ApiResponse<User> registerPatient(User user) {
        // Check email uniqueness
        if (user.getEmail() != null && userRepository.existsByEmail(user.getEmail())) {
            return ApiResponse.<User>builder().success(false).message("Email already registered").build();
        }
        // Check mobile uniqueness if provided
        if (user.getMobile() != null && !user.getMobile().isBlank() && userRepository.existsByMobile(user.getMobile())) {
            return ApiResponse.<User>builder().success(false).message("Mobile number already registered").build();
        }

        user.setRole(Role.PATIENT);
        user.setStatus(UserStatus.APPROVED);

        // ALWAYS encode the password — never store plain text
        String rawPassword = (user.getPassword() != null && !user.getPassword().isBlank())
                ? user.getPassword()
                : "Patient@123";
        user.setPassword(passwordEncoder.encode(rawPassword));

        // Auto-compute age from DOB if present
        if (user.getRoleSpecificDetails() == null) {
            user.setRoleSpecificDetails(new com.telemedicine.common.entity.RoleSpecificDetails());
        }
        user.getRoleSpecificDetails().computeAge();

        User saved = userRepository.save(user);
        saved.setPassword(null); // don't expose the hash

        // Auto-create initial HealthRecord for this patient
        HealthRecord record = HealthRecord.builder()
                .patientId(saved.getId())
                .vitals(HealthRecord.Vitals.builder().build())
                .build();
        healthRecordRepository.save(record);

        return ApiResponse.<User>builder()
                .success(true)
                .message("Patient registered successfully. Default password: Patient@123")
                .data(saved)
                .build();
    }

    public ApiResponse<HealthWorkerVisit> logVisit(HealthWorkerVisit visit, String hwId) {
        visit.setHealthWorkerId(hwId);
        if (visit.getVisitDate() == null) visit.setVisitDate(LocalDate.now());
        if (visit.getVisitStatus() == null) visit.setVisitStatus("COMPLETED");

        HealthWorkerVisit saved = visitRepository.save(visit);

        // Update patient's HealthRecord vitals from field visit
        if (visit.getPatientId() != null && visit.getFieldVitals() != null) {
            Optional<HealthRecord> recordOpt = healthRecordRepository.findByPatientId(visit.getPatientId());
            HealthRecord record = recordOpt.orElseGet(() -> HealthRecord.builder().patientId(visit.getPatientId()).build());
            record.setVitals(visit.getFieldVitals());
            if (visit.getRecordedSymptoms() != null) {
                record.setSymptoms(visit.getRecordedSymptoms());
            }
            healthRecordRepository.save(record);
        }

        // Notify patient of the visit
        notificationService.createNotification(
                visit.getPatientId(),
                "Health Worker Visit Recorded",
                "A field visit report was logged for your account.",
                "HW_VISIT",
                saved.getId());

        return ApiResponse.<HealthWorkerVisit>builder().success(true).data(saved).build();
    }

    public ApiResponse<List<HealthWorkerVisit>> getMyVisits(String hwId) {
        return ApiResponse.<List<HealthWorkerVisit>>builder()
                .success(true)
                .data(visitRepository.findByHealthWorkerIdOrderByVisitDateDesc(hwId))
                .build();
    }

    public ApiResponse<List<HealthWorkerVisit>> getPatientVisits(String patientId) {
        return ApiResponse.<List<HealthWorkerVisit>>builder()
                .success(true)
                .data(visitRepository.findByPatientIdOrderByVisitDateDesc(patientId))
                .build();
    }
}
