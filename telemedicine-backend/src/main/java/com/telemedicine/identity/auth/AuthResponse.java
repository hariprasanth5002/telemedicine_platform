package com.telemedicine.identity.auth;

import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.UserStatus;
import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class AuthResponse {
    private String token;
    private String id;
    private String fullName;
    private String email;
    private Role role;
    private UserStatus status;
    /** Populated only for PATIENT-role users. */
    private String patientId;
}
