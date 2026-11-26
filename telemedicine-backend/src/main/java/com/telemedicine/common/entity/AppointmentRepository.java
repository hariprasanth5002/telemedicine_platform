package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AppointmentRepository extends MongoRepository<Appointment, String> {

    // ── Patient queries ───────────────────────────────────────────────────────
    List<Appointment> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<Appointment> findByPatientIdAndStatusOrderByCreatedAtDesc(String patientId, String status);
    List<Appointment> findByPatientIdAndDoctorIdOrderByCreatedAtDesc(String patientId, String doctorId);
    List<Appointment> findByDoctorIdAndPatientId(String doctorId, String patientId);

    // ── Doctor queries ────────────────────────────────────────────────────────
    List<Appointment> findByDoctorIdOrderByCreatedAtDesc(String doctorId);
    List<Appointment> findByDoctorIdAndStatusOrderByCreatedAtDesc(String doctorId, String status);
    List<Appointment> findByDoctorIdAndStatusInOrderByScheduledDateAscScheduledTimeAsc(String doctorId, List<String> statuses);

    /** All appointments on a given scheduled date for a doctor (for double-booking checks) */
    List<Appointment> findByDoctorIdAndScheduledDate(String doctorId, LocalDate scheduledDate);

    /** Appointments for a doctor on a specific date that are not cancelled/declined */
    List<Appointment> findByDoctorIdAndScheduledDateAndStatusIn(String doctorId, LocalDate scheduledDate, List<String> statuses);

    /** Appointments on a given scheduled date and time — used to detect double-booking */
    List<Appointment> findByDoctorIdAndScheduledDateAndScheduledTime(String doctorId, LocalDate scheduledDate, String scheduledTime);

    // ── Calendar / schedule queries ───────────────────────────────────────────
    /** Week range: find appointments with scheduledDate between two dates */
    List<Appointment> findByDoctorIdAndScheduledDateBetweenOrderByScheduledDateAscScheduledTimeAsc(
            String doctorId, LocalDate from, LocalDate to);

    /** Upcoming confirmed/ongoing appointments for a doctor */
    List<Appointment> findByDoctorIdAndScheduledDateGreaterThanEqualAndStatusInOrderByScheduledDateAscScheduledTimeAsc(
            String doctorId, LocalDate from, List<String> statuses);

    // ── Shared access-control checks ─────────────────────────────────────────
    /** Used by AppointmentSecurityService: is there a confirmed appointment today? */
    boolean existsByDoctorIdAndPatientIdAndScheduledDateAndStatusIn(
            String doctorId, String patientId, LocalDate scheduledDate, List<String> statuses);

    /** Does any appointment exist between doctor and patient (any status)? */
    boolean existsByDoctorIdAndPatientId(String doctorId, String patientId);

    // ── Reminder & Cleanup queries ────────────────────────────────────────────────────────
    /** All confirmed or ongoing video consultations on a given date — for reminder polling */
    List<Appointment> findByConsultationTypeAndStatusInAndScheduledDate(
            String consultationType, List<String> statuses, LocalDate scheduledDate);

    /** Find all appointments (any type) for reminders */
    List<Appointment> findByStatusInAndScheduledDate(List<String> statuses, LocalDate scheduledDate);

    /** Find all appointments that are on or before a given date (for cleanup) */
    List<Appointment> findByStatusInAndScheduledDateLessThanEqual(List<String> statuses, LocalDate scheduledDate);

    // ── Legacy compat (kept so older code doesn't break) ─────────────────────
    List<Appointment> findByPatientIdOrderByAppointmentDateDesc(String patientId);
    List<Appointment> findByDoctorIdOrderByAppointmentDateDesc(String doctorId);
    List<Appointment> findByDoctorIdAndAppointmentDate(String doctorId, LocalDate date);
    List<Appointment> findByDoctorIdAndStatusOrderByAppointmentDateDesc(String doctorId, String status);
    List<Appointment> findByHealthWorkerIdOrderByAppointmentDateDesc(String healthWorkerId);
    boolean existsByDoctorIdAndPatientIdAndStatus(String doctorId, String patientId, String status);
}
