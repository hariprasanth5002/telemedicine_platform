package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "medicine_tracker")
public class MedicineTracker {

    @Id
    private String id;
    private String patientId;
    private String prescriptionId;
    private String medicineName;
    private LocalDate logDate;
    private String doseTime; // MORNING, AFTERNOON, NIGHT
    private String status;   // TAKEN, MISSED, SKIPPED

    @CreatedDate
    private LocalDateTime loggedAt;
}
