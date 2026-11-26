package com.telemedicine.sync;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SyncOperationDto {
    private String operationId;       // Unique ID for idempotency
    private String entityType;        // PATIENT, HEALTH_RECORD, CONSULTATION
    private String entityId;          // Local ID (e.g. LOCAL-PAT-...) or Server ID
    private String localId;           // Internal local IndexedDB identifier
    private String patientId;         // Permanent client-assigned patient ID (e.g. PAT-7K4M9X2Q)
    private String operation;         // CREATE, UPDATE
    private Map<String, Object> payload; // Dynamic payload dictionary
    private Date createdAt;
    private String createdBy;         // User ID of creator
    private String createdByRole;     // DOCTOR, HEALTH_WORKER, PATIENT
    private String deviceId;          // Stable client device identifier
    private String status;            // PENDING, SYNCING, SYNCED, FAILED
}
