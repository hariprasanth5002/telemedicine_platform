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

/**
 * Patient request for a health worker home/village visit.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "health_worker_requests")
public class HealthWorkerRequest {
    @Id
    private String id;

    private String patientId;
    private String healthWorkerId; // Assigned health worker (initially null)
    private String doctorId;       // Referring doctor (optional)

    private String requestType;    // HOME_VISIT / VILLAGE_VISIT
    private String address;
    private String district;
    private String chiefComplaint;
    private String notes;

    private String status;         // PENDING / ASSIGNED / IN_PROGRESS / COMPLETED / CANCELLED

    private Date scheduledDate;

    @CreatedDate
    private Date createdAt;

    @LastModifiedDate
    private Date updatedAt;
}
