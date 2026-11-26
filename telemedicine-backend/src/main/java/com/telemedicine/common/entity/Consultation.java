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
@Document(collection = "consultations")
public class Consultation {
    @Id
    private String id;

    private String appointmentId; // Ref to Appointment
    private String patientId;
    private String doctorId;
    private String requestId; // Legacy link if present

    private Date consultationDate;

    // === VITALS AT CONSULTATION ===
    private Double height;
    private Double weight;
    private String bloodPressure;
    private Integer pulse;
    private Double oxygenSaturation;
    private Double temperature;
    private Double sugar;           // Blood glucose mg/dL

    // === CLINICAL FINDINGS ===
    private List<String> chiefComplaints;
    private List<String> symptoms;
    private String observations;
    private String primaryDiagnosis;
    private String secondaryDiagnosis;
    private String severity;

    // === SEPARATED NOTES ===
    private String patientVisibleNotes;   // Visible to Patient on Dashboard/Records
    private String privateClinicalNotes;  // Internal Doctor Notes (NEVER sent to Patient/HW)

    // === INVESTIGATIONS & PRESCRIPTION ===
    private List<String> investigationRequestIds; // Blood Test, X-Ray, MRI, etc.
    private String prescriptionId;                // Ref to Prescription

    // === FOLLOW UP ===
    private Date followUpDate;
    private String followUpRemarks;

    private String status; // IN_PROGRESS, COMPLETED, CANCELLED

    // === DISPLAY / HELPER FIELDS ===
    private String doctorName;
    private String diagnosis;
    private String doctorNotes;
    private String prescriptionSummary;

    @CreatedDate
    private Date createdAt;

    @LastModifiedDate
    private Date updatedAt;
}
