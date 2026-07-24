package com.telemedicine.common.entity;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class PrescribedItem {
    private String medicineId;
    private String brandName;
    private String genericName;
    private String strength;
    private String dosage;       // e.g. "1 tablet"
    private Boolean morning;
    private Boolean afternoon;
    private Boolean night;
    private String foodTiming;  // BEFORE_FOOD, AFTER_FOOD, WITH_FOOD
    private Integer durationDays;
    private String instructions;
    private Boolean dispensed;
}
