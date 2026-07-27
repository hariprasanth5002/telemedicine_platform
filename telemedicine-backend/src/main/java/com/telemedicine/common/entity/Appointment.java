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
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "appointments")
public class Appointment {

    @Id
    private String id;

    // ── Participants ─────────────────────────────────────────────────────────
    private String patientId;
    private String doctorId;
    private String healthWorkerId;

    // ── Patient request fields ────────────────────────────────────────────────
    /** CLINIC_VISIT | VIDEO_CONSULTATION | HOME_VISIT */
    private String consultationType;

    /** Patient's reason/chief complaint */
    private String reasonForConsultation;

    /** Patient's preferred date (optional hint) */
    private LocalDate preferredDate;

    /** Free-text symptom notes from the patient */
    private String patientNotes;

    /** URLs of reports uploaded by patient at request time */
    private List<String> uploadedReportUrls;

    // ── Doctor scheduling fields ──────────────────────────────────────────────
    /** Date the doctor scheduled the appointment */
    private LocalDate scheduledDate;

    /** Time slot the doctor assigned e.g. "10:30 AM" */
    private String scheduledTime;

    /** Optional instructions the doctor adds when scheduling */
    private String doctorInstructions;

    // ── Lifecycle ─────────────────────────────────────────────────────────────
    /**
     * Status flow:
     *   REQUESTED
     *   → PENDING_PATIENT_CONFIRMATION  (doctor schedules)
     *   → CONFIRMED                      (patient accepts)
     *   → ONGOING                        (appointment day, doctor starts)
     *   → COMPLETED                      (doctor closes)
     *
     * Terminal statuses:
     *   CANCELLED_BY_PATIENT
     *   CANCELLED_BY_DOCTOR
     *   DECLINED                         (patient declined doctor's schedule)
     *   RESCHEDULED                      (intermediate — doctor reschedules, goes back to PENDING_PATIENT_CONFIRMATION)
     */
    private String status;

    /** Reason provided when cancelling or declining */
    private String cancellationReason;

    /** Who cancelled: PATIENT | DOCTOR */
    private String cancelledBy;

    // ── Legacy / compat fields kept for existing data ─────────────────────────
    /** kept for backward compat with older records */
    private String meetingType;
    private String chiefComplaint;
    private String timeSlot;
    private LocalDate appointmentDate;

    // ── Audit ─────────────────────────────────────────────────────────────────
    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
