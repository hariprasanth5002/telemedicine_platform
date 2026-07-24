package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "health_worker_visits")
public class HealthWorkerVisit {

    @Id
    private String id;
    private String patientId;
    private String healthWorkerId;
    private String villageName;
    private String purpose; // ROUTINE_CHECKUP, SAMPLE_COLLECTION, FOLLOW_UP, PRENATAL, IMMUNIZATION
    
    // Field-collected clinical data
    private HealthRecord.Vitals fieldVitals;
    private List<String> recordedSymptoms;
    private String lifestyleNotes;  // Smoking, Alcohol, Diet, Activity
    private String familyHistory;
    private String riskLevel;       // LOW, MODERATE, HIGH, CRITICAL
    private String immunizationDetails;
    private String pregnancyDetails; // LMP, EDD, Trimester (if applicable)
    
    private String doctorInstructions;     // Doctor-owned instruction field
    private String patientEducationNotes;  // Field worker advice to patient
    private String visitStatus;            // SCHEDULED, IN_PROGRESS, COMPLETED, CANCELLED
    private LocalDate visitDate;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
