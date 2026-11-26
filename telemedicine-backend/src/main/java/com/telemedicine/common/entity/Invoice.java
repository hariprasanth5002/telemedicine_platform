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
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "invoices")
public class Invoice {

    @Id
    private String id;
    private String prescriptionId;
    private String patientId;
    private String pharmacyId;
    private List<InvoiceItem> items;
    private Double subTotal;
    private Double tax;
    private Double discount;
    private Double grandTotal;
    private String status; // UNPAID, PAID
    private String paymentMethod; // CASH, CARD, ONLINE

    // Resolved display fields
    private String patientName;
    private String displayPatientId;

    @CreatedDate
    private LocalDateTime issuedDate;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
