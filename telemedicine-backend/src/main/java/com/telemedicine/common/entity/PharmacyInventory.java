package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "pharmacy_inventory")
public class PharmacyInventory {

    @Id
    private String id;
    private String pharmacyId;
    private String medicineId;
    private String brandName;
    private String genericName;
    private String strength;
    private Integer stockQuantity;
    private Double sellingPrice;
    private String batchNumber;
    private LocalDate expiryDate;
    private Integer lowStockThreshold;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
