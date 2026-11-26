package com.telemedicine.clinical;

import lombok.Data;

import java.time.LocalDate;

/** DTO the health worker submits when scheduling (or rescheduling) a visit. */
@Data
public class VisitScheduleRequest {
    private LocalDate scheduledDate;
    private String    scheduledTime;
    private String    hwInstructions;
}
