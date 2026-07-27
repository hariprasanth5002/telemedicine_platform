package com.telemedicine.appointment;

import lombok.Data;

import java.time.LocalDate;

@Data
public class ScheduleRequest {
    private LocalDate scheduledDate;
    private String scheduledTime;
    private String doctorInstructions;
}
