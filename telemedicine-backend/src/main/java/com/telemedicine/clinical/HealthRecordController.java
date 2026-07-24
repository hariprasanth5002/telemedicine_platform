package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/health-records")
public class HealthRecordController {

    @Autowired
    private HealthRecordService healthRecordService;

    @PostMapping
    @PreAuthorize("hasRole('DOCTOR') or hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthRecord>> createRecord(
            @RequestBody HealthRecord record,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(healthRecordService.createHealthRecord(record, userDetails.getId()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthRecord>> updateRecord(
            @PathVariable String id,
            @RequestBody HealthRecord record,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(healthRecordService.updateHealthRecord(id, record, userDetails.getId()));
    }

    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<HealthRecord>>> getPatientRecords(@PathVariable String patientId) {
        return ResponseEntity.ok(healthRecordService.getPatientRecords(patientId));
    }
}
