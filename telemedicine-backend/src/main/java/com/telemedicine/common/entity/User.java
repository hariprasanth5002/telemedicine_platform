package com.telemedicine.common.entity;

import com.telemedicine.identity.verification.DocumentVerificationResult;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.util.Date;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "users")
public class User {

    @Id
    private String id;

    /**
     * Stable, human-readable unique patient identifier (format: PAT-XXXXXXXX).
     * Only set for PATIENT-role users. Immutable after first assignment.
     * Safe to expose to authorized Doctors and Health Workers.
     */
    private String patientId;

    private Role role;

    private UserStatus status;

    private String email;

    private String mobile;

    private String password;

    private String fullName;

    private String documentUrl;

    private RoleSpecificDetails roleSpecificDetails;

    /**
     * Stores the full verification pipeline result for this user's submitted document.
     * Populated for DOCTOR and HEALTH_WORKER roles.
     * Null for PATIENT and PHARMACY if no document was verified.
     */
    private DocumentVerificationResult verificationMetadata;

    @CreatedDate
    private Date createdAt;

    @LastModifiedDate
    private Date updatedAt;
}
