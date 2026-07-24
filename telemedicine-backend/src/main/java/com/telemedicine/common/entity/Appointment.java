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
@Document(collection = "appointments")
public class Appointment {

    @Id
    private String id;
    private String patientId;
    private String doctorId;
    private String healthWorkerId;
    private LocalDate appointmentDate;
    private String timeSlot; // e.g. "10:00 AM - 10:30 AM"

    private String status; // REQUESTED, ACCEPTED, REJECTED, CANCELLED, RESCHEDULED, COMPLETED, MISSED
    private String meetingType; // IN_CLINIC, VIDEO_CONSULT, HOME_VISIT
    private String consultationType; // General Checkup, Follow-up, Specialist
    private String chiefComplaint;
    private String cancellationReason;

    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
