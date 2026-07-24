package com.telemedicine.dashboard;

import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.common.entity.HealthRecordRepository;
import com.telemedicine.common.entity.Notification;
import com.telemedicine.common.entity.NotificationRepository;
import com.telemedicine.common.entity.Prescription;
import com.telemedicine.common.entity.PrescriptionRepository;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
public class PatientDashboardController {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HealthRecordRepository healthRecordRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @GetMapping("/users/me")
    public ResponseEntity<User> getCurrentUser(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(401).build();
        }
        User user = userRepository.findById(userDetails.getId()).orElse(null);
        if (user != null) {
            user.setPassword(null); // hide password
        }
        return ResponseEntity.ok(user);
    }

    @GetMapping("/dashboard/patient")
    public ResponseEntity<Map<String, Object>> getDashboardSummary(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) {
            return ResponseEntity.status(401).build();
        }
        User user = userRepository.findById(userDetails.getId()).orElse(null);
        
        Map<String, Object> summary = new HashMap<>();
        summary.put("patientName", user != null ? user.getFullName() : "Patient");
        summary.put("accountStatus", user != null ? user.getStatus().toString() : "ACTIVE");
        summary.put("verificationStatus", user != null && user.getStatus().name().equals("APPROVED") ? "Verified" : "Pending");
        summary.put("lastLogin", new java.util.Date()); // For now, just current time
        
        return ResponseEntity.ok(summary);
    }

    // Domain endpoints have been moved to their respective business controllers
    // (HealthRecordController, ConsultationController, PrescriptionController, NotificationController)
}
