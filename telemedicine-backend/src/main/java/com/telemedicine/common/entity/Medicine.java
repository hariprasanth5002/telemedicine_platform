package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "medicines")
public class Medicine {

    @Id
    private String id;
    private String genericName;
    private String brandName;
    private String manufacturer;
    private String strength;      // e.g. 500mg, 10mg
    private String dosageForm;    // TABLET, CAPSULE, SYRUP, INJECTION, OINTMENT, DROPS
    private String unit;          // Strip of 10, 100ml Bottle
    private Double mrp;
    private String description;
    private Boolean requiresPrescription;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
