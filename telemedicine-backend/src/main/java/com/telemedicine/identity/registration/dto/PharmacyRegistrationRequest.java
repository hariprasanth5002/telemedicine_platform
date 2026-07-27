package com.telemedicine.identity.registration.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class PharmacyRegistrationRequest {
    @NotBlank(message = "Full Name is required")
    private String fullName;

    @Email(message = "Valid email is required")
    @NotBlank(message = "Email is required")
    private String email;

    @NotBlank(message = "Mobile is required")
    private String mobile;

    @NotBlank(message = "Password is required")
    private String password;

    @NotBlank(message = "License Number is required")
    private String licenseNumber;

    @NotBlank(message = "Pharmacy Name is required")
    private String pharmacyName;
    
    private String address;
    private String expiryDate;
}
