package com.telemedicine.common.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceStateDto {
    private String state; // UPCOMING, READY_TO_START, ONGOING, EDITING_WINDOW, READ_ONLY
    private String appointmentId;
    private Long timeRemainingSeconds;
    private Instant serverTime;
}
