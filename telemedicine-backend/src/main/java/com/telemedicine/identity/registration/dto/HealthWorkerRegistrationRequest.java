package com.telemedicine.identity.registration.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class HealthWorkerRegistrationRequest {
    @NotBlank(message = "Full Name is required")
    private String fullName;

    @Email(message = "Valid email is required")
    @NotBlank(message = "Email is required")
    private String email;

    @NotBlank(message = "Mobile is required")
    private String mobile;

    @NotBlank(message = "Password is required")
    private String password;

    @NotBlank(message = "Employee ID is required")
    private String employeeId;

    @NotBlank(message = "PHC is required")
    private String phc;

    @NotBlank(message = "District is required")
    private String district;

    @NotBlank(message = "Designation is required")
    private String designation;
    
    private String issuingAuthority;
}
