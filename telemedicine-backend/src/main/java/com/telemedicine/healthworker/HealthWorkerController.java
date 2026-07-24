package com.telemedicine.healthworker;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthWorkerVisit;
import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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

    @PostMapping("/visits")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> logVisit(
            @RequestBody HealthWorkerVisit visit,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(healthWorkerService.logVisit(visit, userDetails.getId()));
    }

    @GetMapping("/visits/my")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerVisit>>> getMyVisits(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(healthWorkerService.getMyVisits(userDetails.getId()));
    }

    @GetMapping("/visits/patient/{patientId}")
    public ResponseEntity<ApiResponse<List<HealthWorkerVisit>>> getPatientVisits(@PathVariable String patientId) {
        return ResponseEntity.ok(healthWorkerService.getPatientVisits(patientId));
    }

    /** Health worker can see all registered patients to select for field visit */
    @GetMapping("/patients")
    @PreAuthorize("hasAnyRole('HEALTH_WORKER', 'ADMIN')")
    public ResponseEntity<ApiResponse<List<User>>> getAllPatients() {
        List<User> patients = userRepository.findByRole(Role.PATIENT)
                .stream()
                .peek(u -> u.setPassword(null))
                .collect(java.util.stream.Collectors.toList());
        return ResponseEntity.ok(
                com.telemedicine.common.dto.ApiResponse.<List<User>>builder()
                        .success(true).data(patients).build());
    }
}
