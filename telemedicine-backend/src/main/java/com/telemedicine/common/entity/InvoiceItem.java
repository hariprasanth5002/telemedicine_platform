package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InvoiceItem {
    private String medicineId;
    private String medicineName;
    private Integer quantity;
    private Double unitPrice;
    private Double totalPrice;
}
