package com.telemedicine.admin;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAdminStats() {
        Map<String, Object> stats = new HashMap<>();
        List<User> allUsers = userRepository.findAll();

        stats.put("totalUsers", allUsers.size());
        stats.put("patientsCount", allUsers.stream().filter(u -> u.getRole() == Role.PATIENT).count());
        stats.put("doctorsCount", allUsers.stream().filter(u -> u.getRole() == Role.DOCTOR).count());
        stats.put("healthWorkersCount", allUsers.stream().filter(u -> u.getRole() == Role.HEALTH_WORKER).count());
        stats.put("pharmaciesCount", allUsers.stream().filter(u -> u.getRole() == Role.PHARMACY).count());
        stats.put("pendingVerifications", allUsers.stream().filter(u -> u.getStatus() == UserStatus.PENDING_VERIFICATION).count());

        stats.put("totalAppointments", appointmentRepository.count());
        stats.put("totalConsultations", consultationRepository.count());
        stats.put("totalInvoices", invoiceRepository.count());

        return ResponseEntity.ok(ApiResponse.<Map<String, Object>>builder().success(true).data(stats).build());
    }

    @GetMapping("/pending-verifications")
    public ResponseEntity<ApiResponse<List<User>>> getPendingVerifications() {
        List<User> pending = userRepository.findAll().stream()
                .filter(u -> u.getStatus() == UserStatus.PENDING_VERIFICATION)
                .peek(u -> u.setPassword(null))
                .toList();
        return ResponseEntity.ok(ApiResponse.<List<User>>builder().success(true).data(pending).build());
    }

    @PatchMapping("/verify/{userId}")
    public ResponseEntity<ApiResponse<User>> updateVerificationStatus(
            @PathVariable String userId,
            @RequestBody Map<String, String> body) {
        User user = userRepository.findById(userId).orElseThrow();
        String status = body.get("status"); // APPROVED or REJECTED
        user.setStatus(UserStatus.valueOf(status));

        // Update review remarks on the embedded verification metadata if provided
        if (user.getVerificationMetadata() != null && body.containsKey("remarks")) {
            user.getVerificationMetadata().setReviewRemarks(
                    "Admin override: " + body.get("remarks")
                    + " | Previous: " + user.getVerificationMetadata().getReviewRemarks());
        }

        User saved = userRepository.save(user);
        saved.setPassword(null);
        return ResponseEntity.ok(ApiResponse.<User>builder().success(true).data(saved).build());
    }

    /** Returns the full verification pipeline result for a specific user (admin view) */
    @GetMapping("/verification/{userId}")
    public ResponseEntity<ApiResponse<Object>> getVerificationDetails(@PathVariable String userId) {
        User user = userRepository.findById(userId).orElseThrow();
        user.setPassword(null);
        if (user.getVerificationMetadata() == null) {
            return ResponseEntity.ok(ApiResponse.<Object>builder()
                    .success(false)
                    .message("No verification metadata found for this user.")
                    .build());
        }
        return ResponseEntity.ok(ApiResponse.<Object>builder()
                .success(true)
                .data(user.getVerificationMetadata())
                .build());
    }
}
