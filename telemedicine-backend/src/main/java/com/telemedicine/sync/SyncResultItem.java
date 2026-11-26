package com.telemedicine.sync;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class SyncResultItem {
    private String operationId;
    private String entityType;
    private String operation;
    private String localId;
    private String serverId;
    private String patientId;       // Permanent public patient ID (e.g. PAT-7K4M9X2Q)
    private String serverPatientId; // Alias for patientId
    private String status;          // SUCCESS, FAILED, CONFLICT
    private String message;
    private Object syncedEntity;
}
