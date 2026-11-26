package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.Period;
import java.time.ZoneId;
import java.util.Date;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RoleSpecificDetails {

    // Patient Details
    private Date dateOfBirth;
    private Integer age;          // auto-calculated from dateOfBirth
    private String gender;
    private String address;       // legacy plain-text address (kept for backward compat)
    private String bloodGroup;

    /**
     * Patient's permanent home location — used as the default visit address
     * for Doctor Home Visits and Health Worker Visits.
     * Stored with full geocoordinates to support map-based features.
     */
    private LocationInfo homeLocation;

    /**
     * Calculates and sets age from dateOfBirth.
     * Call this after setting dateOfBirth.
     */
    public void computeAge() {
        if (this.dateOfBirth != null) {
            LocalDate dob = this.dateOfBirth.toInstant()
                    .atZone(ZoneId.systemDefault()).toLocalDate();
            this.age = Period.between(dob, LocalDate.now()).getYears();
        }
    }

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
    private String qualification;
    private String registrationDate;
    private Double consultationFee;

    // Health Worker Details
    private String employeeId;
    private String phc;
    private String designation;
    private String issuingAuthority;

    // Pharmacy Details
    private String licenseNumber;
    private String pharmacyName;
    private String expiryDate;
}
