package com.telemedicine.identity.auth;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class LoginRequest {
    @NotBlank(message = "Identifier (Email, Mobile, or Patient ID) is required")
    private String identifier;
    
    // Password is required for Email/Mobile login, but optional for Patient ID login
    private String password;
}

