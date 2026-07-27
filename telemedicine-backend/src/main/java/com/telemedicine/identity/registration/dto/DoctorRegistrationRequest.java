package com.telemedicine.identity.registration.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class DoctorRegistrationRequest {
    @NotBlank(message = "Full Name is required")
    private String fullName;

    @Email(message = "Valid email is required")
    @NotBlank(message = "Email is required")
    private String email;

    @NotBlank(message = "Mobile is required")
    private String mobile;

    @NotBlank(message = "Password is required")
    private String password;

    @NotBlank(message = "Medical Registration Number is required")
    private String medicalRegistrationNumber;

    @NotBlank(message = "Medical Council is required")
    private String medicalCouncil;

    @NotBlank(message = "Specialization is required")
    private String specialization;

    @NotBlank(message = "Hospital is required")
    private String hospital;

    private Integer experience;
    
    private String qualification;
    private String registrationDate;
    private Double consultationFee;
}
