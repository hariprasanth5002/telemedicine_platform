package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "file_attachments")
public class FileAttachment {

    @Id
    private String id;
    private String originalName;
    private String storedPath;
    private String fileUrl;
    private String mimeType;
    private Long sizeBytes;
    private String uploadedByUserId;
    private String entityType; // LAB_REPORT, XRAY, MRI, PRESCRIPTION_PDF, VISIT_PHOTO, MEDICAL_DOC
    private String entityId;

    @CreatedDate
    private LocalDateTime uploadedAt;
}
