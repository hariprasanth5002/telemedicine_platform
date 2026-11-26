package com.telemedicine.healthworker;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.*;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
public class HealthWorkerService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HealthRecordRepository healthRecordRepository;

    @Autowired
    private com.telemedicine.identity.registration.PatientIdGenerator patientIdGenerator;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private NotificationService notificationService;

    public ApiResponse<User> registerPatient(User user) {
        if (user.getEmail() != null && userRepository.existsByEmail(user.getEmail())) {
            return ApiResponse.<User>builder().success(false).message("Email already registered").build();
        }
        if (user.getMobile() != null && !user.getMobile().isBlank() && userRepository.existsByMobile(user.getMobile())) {
            return ApiResponse.<User>builder().success(false).message("Mobile number already registered").build();
        }

        user.setRole(Role.PATIENT);
        user.setStatus(UserStatus.APPROVED);

        String rawPassword = (user.getPassword() != null && !user.getPassword().isBlank())
                ? user.getPassword()
                : "Patient@123";
        user.setPassword(passwordEncoder.encode(rawPassword));

        if (user.getRoleSpecificDetails() == null) {
            user.setRoleSpecificDetails(new com.telemedicine.common.entity.RoleSpecificDetails());
        }
        user.getRoleSpecificDetails().computeAge();

        // Assign a stable unique patient ID before first save
        user.setPatientId(patientIdGenerator.generateUnique());

        User saved = userRepository.save(user);
        saved.setPassword(null);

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
}