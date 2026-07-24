package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Date;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoleSpecificDetails {

    // Patient Details
    private Date dateOfBirth;
    private String gender;
    private String address;
    private String bloodGroup;

    // Doctor Details
    private String medicalRegistrationNumber;
    private String medicalCouncil;
    private String specialization;
    private String hospital;
    private String district;
    private Integer experience;
    private String availability;
    private String languages;
    private String profilePhoto;

    // Health Worker Details
    private String employeeId;
    private String phc;
    private String designation;

    // Pharmacy Details
    private String licenseNumber;
    private String pharmacyName;
}
