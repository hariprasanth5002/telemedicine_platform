package com.telemedicine.clinical;

import com.telemedicine.audit.AuditLogService;
import com.telemedicine.dashboard.NotificationService;
import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.UUID;
import java.util.Date;

import java.util.List;

@RestController
@RequestMapping("/api/v1/health-records")
public class HealthRecordController {
    
    private static final String UPLOAD_DIR = "uploads/";

    @Autowired
    private HealthRecordService healthRecordService;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private AuditLogService auditLogService;

    @PostMapping
    @PreAuthorize("hasRole('PATIENT') or hasRole('HEALTH_WORKER') or (hasRole('DOCTOR') and @appointmentSecurity.canModifyPatientRecord(principal.id, #record.patientId))")
    public ResponseEntity<ApiResponse<HealthRecord>> createRecord(
            @RequestBody HealthRecord record,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(healthRecordService.createHealthRecord(record, userDetails.getId()));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('HEALTH_WORKER') or (hasRole('DOCTOR') and @appointmentSecurity.canModifyHealthRecord(principal.id, #id))")
    public ResponseEntity<ApiResponse<HealthRecord>> updateRecord(
            @PathVariable String id,
            @RequestBody HealthRecord record,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(healthRecordService.updateHealthRecord(id, record, userDetails.getId()));
    }

    @GetMapping("/patient/{patientId}")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR') or hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<HealthRecord>>> getPatientRecords(@PathVariable String patientId) {
        return ResponseEntity.ok(healthRecordService.getPatientRecords(patientId));
    }

    @PostMapping("/upload")
    @PreAuthorize("hasRole('PATIENT') or (hasRole('DOCTOR') and @appointmentSecurity.canModifyPatientRecord(principal.id, #patientId))")
    public ResponseEntity<ApiResponse<HealthRecord>> uploadRecord(
            @RequestParam("file") MultipartFile file,
            @RequestParam("patientId") String patientId,
            @RequestParam("category") String category,
            @RequestParam(value = "consultationId", required = false) String consultationId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
            
        if (userDetails == null) return ResponseEntity.status(401).build();

        try {
            File dir = new File(UPLOAD_DIR);
            if (!dir.exists()) dir.mkdirs();

            String filename = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
            Path filePath = Paths.get(UPLOAD_DIR + filename);
            Files.write(filePath, file.getBytes());

            HealthRecord record = new HealthRecord();
            record.setPatientId(patientId);
            record.setConsultationId(consultationId);
            record.setCategory(category);
            record.setType("UPLOAD");
            record.setUploaderId(userDetails.getId());
            record.setUploaderName(userDetails.getUsername());
            record.setFileName(file.getOriginalFilename());
            record.setFileUrl("/" + UPLOAD_DIR + filename);
            record.setMimeType(file.getContentType());
            record.setRecordDate(new Date());

            ApiResponse<HealthRecord> response = healthRecordService.createHealthRecord(record, userDetails.getId());
            HealthRecord saved = response.getData();

            // Notify patient about the new upload
            notificationService.notifyReportUploaded(patientId, userDetails.getUsername(), saved != null ? saved.getId() : "");

            // Audit the upload
            auditLogService.logAction(
                    userDetails.getId(),
                    patientId,
                    consultationId,
                    "REPORT_UPLOADED",
                    null,
                    (saved != null ? saved.getFileName() : file.getOriginalFilename()) + " [" + category + "]"
            );

            return ResponseEntity.ok(response);
        } catch (IOException e) {
            return ResponseEntity.status(500).body(ApiResponse.<HealthRecord>builder().success(false).message("Upload failed").build());
        }
    }
}
