package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "investigation_requests")
public class InvestigationRequest {

    @Id
    private String id;
    private String consultationId;
    private String patientId;
    private String doctorId;
    private String type; // BLOOD_TEST, X_RAY, MRI, ECG, ULTRASOUND, URINE_TEST, OTHER
    private String testName;
    private String instructions;
    private String status; // ORDERED, REPORT_UPLOADED, REVIEWED
    private String resultFileId; // References FileAttachment

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
