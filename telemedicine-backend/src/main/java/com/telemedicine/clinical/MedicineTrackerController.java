package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.MedicineTracker;
import com.telemedicine.common.entity.MedicineTrackerRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@RestController
@RequestMapping("/api/v1/medicine-tracker")
public class MedicineTrackerController {

    @Autowired
    private MedicineTrackerRepository trackerRepository;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<MedicineTracker>> logDose(
            @RequestBody MedicineTracker entry,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        entry.setPatientId(userDetails.getId());
        entry.setLoggedAt(LocalDateTime.now());
        if (entry.getLogDate() == null) entry.setLogDate(LocalDate.now());
        MedicineTracker saved = trackerRepository.save(entry);
        return ResponseEntity.ok(ApiResponse.<MedicineTracker>builder().success(true).data(saved).build());
    }

    @GetMapping("/today")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<MedicineTracker>>> getTodayLogs(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(ApiResponse.<List<MedicineTracker>>builder()
                .success(true)
                .data(trackerRepository.findByPatientIdAndLogDate(userDetails.getId(), LocalDate.now()))
                .build());
    }

    @GetMapping("/patient/{patientId}")
    public ResponseEntity<ApiResponse<List<MedicineTracker>>> getPatientLogs(@PathVariable String patientId) {
        return ResponseEntity.ok(ApiResponse.<List<MedicineTracker>>builder()
                .success(true)
                .data(trackerRepository.findByPatientIdOrderByLoggedAtDesc(patientId))
                .build());
    }
}
