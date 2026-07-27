package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface HealthWorkerVisitRepository extends MongoRepository<HealthWorkerVisit, String> {

    // ── Patient queries ───────────────────────────────────────────────────────
    List<HealthWorkerVisit> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<HealthWorkerVisit> findByPatientIdAndStatusOrderByCreatedAtDesc(String patientId, String status);
    List<HealthWorkerVisit> findByPatientIdAndStatusInOrderByCreatedAtDesc(String patientId, List<String> statuses);

    // ── Health Worker queries ─────────────────────────────────────────────────
    List<HealthWorkerVisit> findByHealthWorkerIdOrderByCreatedAtDesc(String healthWorkerId);
    List<HealthWorkerVisit> findByHealthWorkerIdAndStatusOrderByCreatedAtDesc(String healthWorkerId, String status);
    List<HealthWorkerVisit> findByHealthWorkerIdAndStatusInOrderByCreatedAtDesc(String healthWorkerId, List<String> statuses);

    // ── Schedule / calendar queries ───────────────────────────────────────────
    /** All visits for a HW on a given date (for daily planner) */
    List<HealthWorkerVisit> findByHealthWorkerIdAndScheduledDateOrderByScheduledTimeAsc(
            String healthWorkerId, LocalDate scheduledDate);

    /** Active visits for a HW on a given date (for conflict detection) */
    List<HealthWorkerVisit> findByHealthWorkerIdAndScheduledDateAndStatusIn(
            String healthWorkerId, LocalDate scheduledDate, List<String> statuses);

    /** Exact time slot lookup for double-booking check */
    List<HealthWorkerVisit> findByHealthWorkerIdAndScheduledDateAndScheduledTime(
            String healthWorkerId, LocalDate scheduledDate, String scheduledTime);

    /** Upcoming confirmed/en-route visits for a HW */
    List<HealthWorkerVisit> findByHealthWorkerIdAndScheduledDateGreaterThanEqualAndStatusInOrderByScheduledDateAscScheduledTimeAsc(
            String healthWorkerId, LocalDate from, List<String> statuses);

    // ── Access control checks ─────────────────────────────────────────────────
    /** Does the HW have an active/confirmed visit with this patient today? */
    boolean existsByHealthWorkerIdAndPatientIdAndScheduledDateAndStatusIn(
            String healthWorkerId, String patientId, LocalDate scheduledDate, List<String> statuses);
}

