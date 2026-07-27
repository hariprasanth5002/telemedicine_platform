package com.telemedicine.healthworker;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * Request body used when a health worker schedules or reschedules a visit.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class VisitScheduleRequest {
    private LocalDate scheduledDate;
    private String scheduledTime;
    private String hwInstructions;
}