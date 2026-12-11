package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "health_records")
public class HealthRecord {

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class Vitals {
        private Double height;          // cm
        private Double weight;          // kg
        private Double bmi;             // derived from height+weight
        private String bloodGroup;      // A+, B-, O+, AB+, etc.
        private String bloodPressure;   // e.g. "120/80"
        private Integer pulse;          // bpm
        private Double respiratoryRate; // breaths/min
        private Integer steps;           // wearable step count
        private Double sugar;           // Blood glucose mg/dL
        private Double oxygenSaturation;// SpO2 %
        private Double temperature;     // °F
    }

    @Id
    private String id;

    private String patientId;
    private String doctorId;

    // === VITALS ===
    private Vitals vitals;

    // === MEDICAL CONDITIONS ===
    private List<String> medicalConditions;

    // === ALLERGIES ===
    private List<String> allergies;

    // === LIFESTYLE ===
    private String smoking;
    private String alcohol;
    private String exercise;
    private String diet;
    private String sleep;

    // === SYMPTOMS ===
    private List<String> symptoms;

    // === DIAGNOSIS ===
    private String primaryDiagnosis;
    private String secondaryDiagnosis;
    private String severity;        // MILD / MODERATE / SEVERE
    private String clinicalNotes;

    // === LAB REPORTS / DOCUMENTS ===
    private List<String> documentUrls;
    private String type; // GENERAL_CHECKUP, UPLOAD, LAB_RESULT, SCAN, CLINICAL_NOTE, WEARABLE_VITAL
    private String source; // e.g. WEARABLE_GATEWAY
    private String sourceDeviceId;
    private String sourceReadingId;

    // === UPLOAD IMPROVEMENTS ===
    private String uploaderId;       // User ID of the uploader
    private String uploaderName;     // Name of the uploader
    private String consultationId;   // Appointment/Consultation ID
    private String category;         // Lab Report, Blood Test, Prescription, MRI, CT Scan, X-Ray, ECG, Ultrasound, Doctor Notes
    private String fileUrl;          // Path to the file
    private String fileName;
    private String mimeType;

    // === FOLLOW UP ===
    private Date nextVisitDate;
    private String followUpRemarks;
    private String doctorInstructions;

    private Date recordDate;
    private String status; // ACTIVE, ARCHIVED

    @CreatedDate
    private Date createdAt;

    @LastModifiedDate
    private Date updatedAt;
}
