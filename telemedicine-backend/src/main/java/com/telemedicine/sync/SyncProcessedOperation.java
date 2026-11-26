package com.telemedicine.sync;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "sync_processed_operations")
public class SyncProcessedOperation {

    @Id
    private String operationId;

    private String deviceId;
    private String entityType;
    private String operation;
    private String localEntityId;
    private String serverEntityId;
    private String serverPatientId;
    private String createdBy;
    private String createdByRole;
    private String status;       // SUCCESS, FAILED, CONFLICT
    private String message;

    @CreatedDate
    private Date processedAt;
}
