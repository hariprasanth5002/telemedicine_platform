package com.telemedicine.healthworker;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/v1/health-worker")
public class HealthWorkerController {

    @Autowired
    private HealthWorkerService healthWorkerService;

    @Autowired
    private UserRepository userRepository;

    @PostMapping("/register-patient")
    @PreAuthorize("hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<User>> registerPatient(@RequestBody User user) {
        return ResponseEntity.ok(healthWorkerService.registerPatient(user));
    }

    /** Health worker can see all registered patients to select for visit */
    @GetMapping("/patients")
    @PreAuthorize("hasAnyRole('HEALTH_WORKER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<User>>> getAllPatients() {
        List<User> patients = userRepository.findByRole(Role.PATIENT)
                .stream()
                .peek(u -> u.setPassword(null))
                .collect(Collectors.toList());
        return ResponseEntity.ok(
                ApiResponse.<List<User>>builder()
                        .success(true).data(patients).build());
    }
}