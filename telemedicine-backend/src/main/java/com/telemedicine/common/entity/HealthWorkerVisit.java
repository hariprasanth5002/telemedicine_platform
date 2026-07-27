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

/**
 * Unified Health Worker Visit entity covering the full scheduled-visit lifecycle.
 *
 * Status flow:
 *   REQUESTED
 *   → PENDING_PATIENT_CONFIRMATION  (HW schedules date + time)
 *   → CONFIRMED                      (patient accepts)
 *   → EN_ROUTE                       (HW on the way)
 *   → ARRIVED                        (HW at location)
 *   → IN_PROGRESS                    (visit underway)
 *   → COMPLETED                      (visit done)
 *
 * Terminal statuses:
 *   CANCELLED_BY_PATIENT
 *   CANCELLED_BY_HEALTH_WORKER
 *   DECLINED                         (patient declined HW's schedule)
 *   RESCHEDULED                      (intermediate → back to PENDING_PATIENT_CONFIRMATION)
 *   PATIENT_NOT_AVAILABLE
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "hw_visits")
public class HealthWorkerVisit {

    @Id
    private String id;

    // ── Participants ──────────────────────────────────────────────────────────
    private String patientId;
    private String healthWorkerId;

    // ── Patient request fields ────────────────────────────────────────────────
    /**
     * ROUTINE_CHECK_UP | FOLLOW_UP | VACCINATION | MEDICINE_DELIVERY |
     * SAMPLE_COLLECTION | EMERGENCY | OTHER
     */
    private String visitType;

    /** Patient's reason / chief complaint */
    private String reasonForVisit;

    /** Patient's preferred date (optional hint) */
    private LocalDate preferredDate;

    /** Free-text notes from the patient */
    private String patientNotes;

    /** URLs of reports uploaded by patient at request time */
    private List<String> uploadedReportUrls;

    // ── Location ──────────────────────────────────────────────────────────────
    private String patientAddress;
    private Double latitude;
    private Double longitude;

    // ── Health Worker scheduling fields ───────────────────────────────────────
    /** Date the health worker scheduled the visit */
    private LocalDate scheduledDate;

    /** Time the health worker assigned e.g. "10:30 AM" */
    private String scheduledTime;

    /** Optional instructions the health worker adds when scheduling */
    private String hwInstructions;

    /** Notes written by the health worker during/after visit */
    private String hwVisitNotes;

    // ── Lifecycle ─────────────────────────────────────────────────────────────
    private String status;

    /** Reason provided when cancelling or declining */
    private String cancellationReason;

    /** Who cancelled: PATIENT | HEALTH_WORKER */
    private String cancelledBy;

    // ── Audit ─────────────────────────────────────────────────────────────────
    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
