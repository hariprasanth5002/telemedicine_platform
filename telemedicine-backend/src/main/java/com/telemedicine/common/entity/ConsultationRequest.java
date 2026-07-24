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

/**
 * Represents a consultation booking request made by a patient.
 * Once accepted by a doctor, a full Consultation document is created.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "consultation_requests")
public class ConsultationRequest {
    @Id
    private String id;

    private String patientId;
    private String doctorId;  // Specific doctor the patient requested, may be null

    private String chiefComplaint;  // Short description of reason for visit
    private List<String> symptoms;
    private String preferredDate;   // ISO date string preference
    private String requestType;     // IN_CLINIC / VIDEO / HOME_VISIT

    private String status; // PENDING, ACCEPTED, REJECTED, COMPLETED

    @CreatedDate
    private Date createdAt;

    @LastModifiedDate
    private Date updatedAt;
}
