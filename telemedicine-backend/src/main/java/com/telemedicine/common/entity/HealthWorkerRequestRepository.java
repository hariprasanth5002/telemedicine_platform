package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface HealthWorkerRequestRepository extends MongoRepository<HealthWorkerRequest, String> {

    // ── Patient queries ───────────────────────────────────────────────────────
    List<HealthWorkerRequest> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<HealthWorkerRequest> findByPatientIdAndStatusOrderByCreatedAtDesc(String patientId, String status);

    // ── Health Worker queries ─────────────────────────────────────────────────
    List<HealthWorkerRequest> findByHealthWorkerIdOrderByCreatedAtDesc(String healthWorkerId);
    List<HealthWorkerRequest> findByHealthWorkerIdAndStatusOrderByCreatedAtDesc(String healthWorkerId, String status);
    List<HealthWorkerRequest> findByHealthWorkerIdAndStatusInOrderByCreatedAtDesc(String healthWorkerId, List<String> statuses);

    /** All visits for a HW on a specific scheduled date (for conflict detection + daily planner) */
    List<HealthWorkerRequest> findByHealthWorkerIdAndScheduledDate(String healthWorkerId, LocalDate scheduledDate);

    /** Active visits for a HW on a specific date — used for conflict detection */
    List<HealthWorkerRequest> findByHealthWorkerIdAndScheduledDateAndStatusIn(
            String healthWorkerId, LocalDate scheduledDate, List<String> statuses);

    /** Exact time + date conflict check */
    List<HealthWorkerRequest> findByHealthWorkerIdAndScheduledDateAndScheduledTime(
            String healthWorkerId, LocalDate scheduledDate, String scheduledTime);

    // ── Calendar / planner queries ────────────────────────────────────────────
    /** Week range for daily planner */
    List<HealthWorkerRequest> findByHealthWorkerIdAndScheduledDateBetweenOrderByScheduledDateAscScheduledTimeAsc(
            String healthWorkerId, LocalDate from, LocalDate to);

    /** Upcoming confirmed visits from today */
    List<HealthWorkerRequest> findByHealthWorkerIdAndScheduledDateGreaterThanEqualAndStatusInOrderByScheduledDateAscScheduledTimeAsc(
            String healthWorkerId, LocalDate from, List<String> statuses);

    // ── Admin / pending queue ─────────────────────────────────────────────────
    /** All unassigned REQUESTED visits (any HW can pick up) */
    List<HealthWorkerRequest> findByStatusOrderByCreatedAtDesc(String status);

    /** All REQUESTED visits not yet claimed by any HW */
    List<HealthWorkerRequest> findByHealthWorkerIdIsNullAndStatusOrderByCreatedAtDesc(String status);

    // ── Access control check ──────────────────────────────────────────────────
    /** Does this HW have a CONFIRMED/IN_PROGRESS/ARRIVED/EN_ROUTE visit with this patient today? */
    boolean existsByHealthWorkerIdAndPatientIdAndScheduledDateAndStatusIn(
            String healthWorkerId, String patientId, LocalDate scheduledDate, List<String> statuses);

    /** Any visit relationship between HW and patient */
    boolean existsByHealthWorkerIdAndPatientId(String healthWorkerId, String patientId);
}
