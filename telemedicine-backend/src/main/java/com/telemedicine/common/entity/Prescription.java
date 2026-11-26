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
@Document(collection = "prescriptions")
public class Prescription {

    @Id
    private String id;
    private String consultationId;
    private String patientId;
    private String doctorId;
    private String diagnosis;
    private String doctorSignature;

    private Date prescriptionDate;
    private List<PrescribedItem> medicines;
    private String notes;
    private String status; // ISSUED, PENDING_DISPENSE, DISPENSED

    // Resolved display fields
    private String patientName;
    private String displayPatientId;

    @CreatedDate
    private Date createdAt;

    @LastModifiedDate
    private Date updatedAt;
}
