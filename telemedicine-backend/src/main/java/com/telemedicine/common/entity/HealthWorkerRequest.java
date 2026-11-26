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
 * Patient-requested health worker home/field visit.
 *
 * Status lifecycle:
 *   REQUESTED
 *   → PENDING_PATIENT_CONFIRMATION   (HW schedules date + time)
 *   → CONFIRMED                       (patient accepts)
 *   → EN_ROUTE                        (HW starts travel)
 *   → ARRIVED                         (HW at location)
 *   → IN_PROGRESS                     (visit active)
 *   → COMPLETED
 *
 * Terminal:
 *   CANCELLED_BY_PATIENT | CANCELLED_BY_HEALTH_WORKER | DECLINED | PATIENT_NOT_AVAILABLE
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Document(collection = "health_worker_requests")
public class HealthWorkerRequest {

    @Id
    private String id;

    // ── Participants ──────────────────────────────────────────────────────────
    private String patientId;
    private String healthWorkerId;
    private String doctorId;           // optional referring doctor

    // ── Patient request fields ────────────────────────────────────────────────
    /**
     * ROUTINE_CHECKUP | FOLLOW_UP | VACCINATION | MEDICINE_DELIVERY |
     * SAMPLE_COLLECTION | EMERGENCY | PRENATAL | IMMUNIZATION | OTHER
     */
    private String visitType;
    private String reasonForVisit;
    private LocalDate preferredDate;
    private String patientNotes;
    private List<String> uploadedReportUrls;

    // ── Location (map integration) ───────────────────────────────────────────────
    /** Legacy plain-text address (kept for backward compat) */
    private String patientAddress;
    /** Legacy district field (kept for backward compat) */
    private String district;
    /** Legacy coordinates (kept for backward compat) */
    private Double latitude;
    private Double longitude;

    /**
     * Rich location snapshot captured at request time.
     * Auto-populated from the patient's homeLocation, or provided explicitly.
     */
    private LocationInfo visitLocation;

    /** true = patient supplied a custom address for this request only. */
    private Boolean isCustomLocation;

    // ── Health Worker scheduling fields ───────────────────────────────────────
    private LocalDate scheduledDate;
    private String   scheduledTime;
    private String   hwInstructions;
    private String   hwVisitNotes;     // filled during/after visit

    // ── Lifecycle ─────────────────────────────────────────────────────────────
    private String status;
    private String cancellationReason;
    private String cancelledBy;        // PATIENT | HEALTH_WORKER

    // ── Legacy fields (kept for backward compat with existing records) ────────
    private String purpose;
    private String address;
    private String chiefComplaint;
    private String notes;
    private String requestType;

    // ── Audit ─────────────────────────────────────────────────────────────────
    @CreatedDate
    private LocalDateTime createdAt;

    @LastModifiedDate
    private LocalDateTime updatedAt;
}
