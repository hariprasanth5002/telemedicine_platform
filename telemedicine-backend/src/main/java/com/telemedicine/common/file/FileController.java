package com.telemedicine.common.file;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.FileAttachment;
import com.telemedicine.common.entity.FileAttachmentRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.File;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/files")
public class FileController {

    private static final String UPLOAD_DIR = "uploads/";

    @Autowired
    private FileAttachmentRepository fileAttachmentRepository;

    @PostMapping("/upload")
    public ResponseEntity<ApiResponse<FileAttachment>> uploadFile(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "entityType", required = false, defaultValue = "MEDICAL_DOC") String entityType,
            @RequestParam(value = "entityId", required = false, defaultValue = "") String entityId,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        
        try {
            File dir = new File(UPLOAD_DIR);
            if (!dir.exists()) dir.mkdirs();

            String filename = UUID.randomUUID().toString() + "_" + file.getOriginalFilename();
            Path filePath = Paths.get(UPLOAD_DIR + filename);
            Files.write(filePath, file.getBytes());

            FileAttachment attachment = FileAttachment.builder()
                    .originalName(file.getOriginalFilename())
                    .storedPath(filePath.toString())
                    .fileUrl("/" + UPLOAD_DIR + filename)
                    .mimeType(file.getContentType())
                    .sizeBytes(file.getSize())
                    .uploadedByUserId(userDetails != null ? userDetails.getId() : "system")
                    .entityType(entityType)
                    .entityId(entityId)
                    .uploadedAt(LocalDateTime.now())
                    .build();

            FileAttachment saved = fileAttachmentRepository.save(attachment);
            return ResponseEntity.ok(ApiResponse.<FileAttachment>builder().success(true).data(saved).build());
        } catch (IOException e) {
            return ResponseEntity.status(500).body(ApiResponse.<FileAttachment>builder().success(false).message("File upload failed").build());
        }
    }

    @GetMapping("/entity/{entityId}")
    public ResponseEntity<ApiResponse<List<FileAttachment>>> getEntityFiles(
            @PathVariable String entityId,
            @RequestParam(required = false, defaultValue = "MEDICAL_DOC") String entityType) {
        return ResponseEntity.ok(ApiResponse.<List<FileAttachment>>builder()
                .success(true)
                .data(fileAttachmentRepository.findByEntityIdAndEntityType(entityId, entityType))
                .build());
    }
}
