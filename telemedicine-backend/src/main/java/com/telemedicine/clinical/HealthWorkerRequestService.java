package com.telemedicine.clinical;

import com.telemedicine.audit.AuditLogService;
import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthWorkerRequest;
import com.telemedicine.common.entity.HealthWorkerRequestRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class HealthWorkerRequestService {

    /** Statuses that block a time slot (used for conflict detection). */
    private static final List<String> ACTIVE_STATUSES = List.of(
            "PENDING_PATIENT_CONFIRMATION", "CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"
    );

    /** Statuses where write access to patient records is allowed. */
    private static final List<String> WRITE_STATUSES = List.of(
            "CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"
    );

    @Autowired private HealthWorkerRequestRepository repo;
    @Autowired private NotificationService           notificationService;
    @Autowired private AuditLogService               auditLogService;

    // ─────────────────────────────────────────────────────────────────────────
    // 1. Patient submits a visit request
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> createRequest(HealthWorkerRequest req, String patientId) {
        if (req.getVisitType() == null || req.getVisitType().isBlank())
            throw new RuntimeException("Visit type is required.");
        if (req.getReasonForVisit() == null || req.getReasonForVisit().isBlank())
            throw new RuntimeException("Reason for visit is required.");

        req.setPatientId(patientId);
        req.setStatus("REQUESTED");
        HealthWorkerRequest saved = repo.save(req);

        // Notify assigned HW or broadcast to all HWs if unassigned
        if (saved.getHealthWorkerId() != null) {
            notificationService.notifyNewVisitRequest(saved.getHealthWorkerId(), patientId, saved.getId());
        } else {
            notificationService.notifyAllHealthWorkersNewVisitRequest(patientId, saved.getId());
        }
        auditLogService.logAction(patientId, patientId, saved.getId(), "VISIT_REQUESTED", null, "REQUESTED");
        return ok(saved, "Visit request submitted.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. Health Worker schedules a visit (assigns date + time to a REQUESTED visit)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> scheduleVisit(String id, String hwId, VisitScheduleRequest s) {
        HealthWorkerRequest req = findById(id);

        if (!"REQUESTED".equals(req.getStatus()) && !"RESCHEDULED".equals(req.getStatus()))
            throw new RuntimeException("Only REQUESTED visits can be scheduled.");
        validateScheduleInput(s);

        checkConflict(hwId, s.getScheduledDate(), s.getScheduledTime(), id);

        req.setHealthWorkerId(hwId);
        req.setScheduledDate(s.getScheduledDate());
        req.setScheduledTime(s.getScheduledTime());
        if (s.getHwInstructions() != null) req.setHwInstructions(s.getHwInstructions());
        req.setStatus("PENDING_PATIENT_CONFIRMATION");
        HealthWorkerRequest saved = repo.save(req);

        notificationService.notifyVisitScheduled(req.getPatientId(), hwId, saved.getId(),
                s.getScheduledDate(), s.getScheduledTime());
        auditLogService.logAction(hwId, req.getPatientId(), saved.getId(),
                "VISIT_SCHEDULED", "REQUESTED", "PENDING_PATIENT_CONFIRMATION");
        return ok(saved, "Visit scheduled. Awaiting patient confirmation.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 3. Patient confirms or declines
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> patientRespond(String id, String patientId,
                                                            boolean accepted, String reason) {
        HealthWorkerRequest req = findById(id);
        assertPatient(req, patientId);

        if (!"PENDING_PATIENT_CONFIRMATION".equals(req.getStatus()))
            throw new RuntimeException("This visit is not awaiting your confirmation.");

        if (accepted) {
            req.setStatus("CONFIRMED");
            HealthWorkerRequest saved = repo.save(req);
            notificationService.notifyVisitConfirmedByPatient(req.getHealthWorkerId(), patientId,
                    saved.getId(), saved.getScheduledDate(), saved.getScheduledTime());
            auditLogService.logAction(patientId, patientId, saved.getId(),
                    "VISIT_CONFIRMED", "PENDING_PATIENT_CONFIRMATION", "CONFIRMED");
            return ok(saved, "Visit confirmed.");
        } else {
            req.setStatus("DECLINED");
            req.setCancellationReason(reason);
            req.setCancelledBy("PATIENT");
            HealthWorkerRequest saved = repo.save(req);
            notificationService.notifyVisitDeclinedByPatient(req.getHealthWorkerId(), patientId, saved.getId());
            auditLogService.logAction(patientId, patientId, saved.getId(),
                    "VISIT_DECLINED", "PENDING_PATIENT_CONFIRMATION", "DECLINED");
            return ok(saved, "Visit declined.");
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 4. HW marks EN_ROUTE
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> markEnRoute(String id, String hwId) {
        HealthWorkerRequest req = findById(id);
        assertHw(req, hwId);
        if (!"CONFIRMED".equals(req.getStatus()))
            throw new RuntimeException("Visit must be CONFIRMED before marking en route.");
        req.setStatus("EN_ROUTE");
        HealthWorkerRequest saved = repo.save(req);
        notificationService.notifyVisitEnRoute(req.getPatientId(), saved.getId());
        return ok(saved, "Marked as en route.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 5. HW marks ARRIVED
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> markArrived(String id, String hwId) {
        HealthWorkerRequest req = findById(id);
        assertHw(req, hwId);
        if (!"EN_ROUTE".equals(req.getStatus()))
            throw new RuntimeException("Visit must be EN_ROUTE before marking arrived.");
        req.setStatus("ARRIVED");
        HealthWorkerRequest saved = repo.save(req);
        notificationService.notifyVisitArrived(req.getPatientId(), saved.getId());
        return ok(saved, "Marked as arrived.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 6. HW starts the visit (ARRIVED → IN_PROGRESS)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> startVisit(String id, String hwId) {
        HealthWorkerRequest req = findById(id);
        assertHw(req, hwId);
        if (!"ARRIVED".equals(req.getStatus()) && !"CONFIRMED".equals(req.getStatus()))
            throw new RuntimeException("Visit must be CONFIRMED or ARRIVED to start.");
        req.setStatus("IN_PROGRESS");
        HealthWorkerRequest saved = repo.save(req);
        return ok(saved, "Visit in progress.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 7. HW completes the visit
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> completeVisit(String id, String hwId, String visitNotes) {
        HealthWorkerRequest req = findById(id);
        assertHw(req, hwId);
        if (!"IN_PROGRESS".equals(req.getStatus()))
            throw new RuntimeException("Only IN_PROGRESS visits can be completed.");
        req.setStatus("COMPLETED");
        if (visitNotes != null && !visitNotes.isBlank()) req.setHwVisitNotes(visitNotes);
        HealthWorkerRequest saved = repo.save(req);
        notificationService.notifyVisitCompleted(req.getPatientId(), saved.getId());
        auditLogService.logAction(hwId, req.getPatientId(), saved.getId(),
                "VISIT_COMPLETED", "IN_PROGRESS", "COMPLETED");
        return ok(saved, "Visit completed.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 8. HW marks patient not available
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> markPatientNotAvailable(String id, String hwId) {
        HealthWorkerRequest req = findById(id);
        assertHw(req, hwId);
        if (!List.of("EN_ROUTE","ARRIVED","CONFIRMED").contains(req.getStatus()))
            throw new RuntimeException("Cannot mark patient unavailable at this stage.");
        req.setStatus("PATIENT_NOT_AVAILABLE");
        HealthWorkerRequest saved = repo.save(req);
        notificationService.notifyPatientNotAvailable(req.getPatientId(), hwId, saved.getId());
        return ok(saved, "Marked patient not available.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 9. Patient cancels (only until day before)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> patientCancel(String id, String patientId, String reason) {
        HealthWorkerRequest req = findById(id);
        assertPatient(req, patientId);

        if (!List.of("REQUESTED","PENDING_PATIENT_CONFIRMATION","CONFIRMED").contains(req.getStatus()))
            throw new RuntimeException("This visit cannot be cancelled in its current state.");

        if (req.getScheduledDate() != null && !req.getScheduledDate().isAfter(LocalDate.now()))
            throw new RuntimeException(
                "You cannot cancel on or after the scheduled visit date. Please contact the health worker.");

        req.setStatus("CANCELLED_BY_PATIENT");
        req.setCancellationReason(reason);
        req.setCancelledBy("PATIENT");
        HealthWorkerRequest saved = repo.save(req);

        if (saved.getHealthWorkerId() != null)
            notificationService.notifyVisitCancelledByPatient(saved.getHealthWorkerId(), patientId,
                    saved.getId(), reason);
        auditLogService.logAction(patientId, patientId, saved.getId(),
                "VISIT_CANCELLED_PATIENT", req.getStatus(), "CANCELLED_BY_PATIENT");
        return ok(saved, "Visit cancelled.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 10. HW cancels (any time)
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> hwCancel(String id, String hwId, String reason) {
        HealthWorkerRequest req = findById(id);
        assertHw(req, hwId);

        List<String> cancellable = List.of(
                "REQUESTED","PENDING_PATIENT_CONFIRMATION","CONFIRMED","EN_ROUTE","ARRIVED","IN_PROGRESS");
        if (!cancellable.contains(req.getStatus()))
            throw new RuntimeException("This visit cannot be cancelled in its current state.");

        req.setStatus("CANCELLED_BY_HEALTH_WORKER");
        req.setCancellationReason(reason);
        req.setCancelledBy("HEALTH_WORKER");
        HealthWorkerRequest saved = repo.save(req);

        notificationService.notifyVisitCancelledByHW(req.getPatientId(), hwId, saved.getId(), reason);
        auditLogService.logAction(hwId, req.getPatientId(), saved.getId(),
                "VISIT_CANCELLED_HW", req.getStatus(), "CANCELLED_BY_HEALTH_WORKER");
        return ok(saved, "Visit cancelled.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 11. HW reschedules
    // ─────────────────────────────────────────────────────────────────────────
    public ApiResponse<HealthWorkerRequest> reschedule(String id, String hwId, VisitScheduleRequest s) {
        HealthWorkerRequest req = findById(id);
        assertHw(req, hwId);

        if (!List.of("CONFIRMED","PENDING_PATIENT_CONFIRMATION").contains(req.getStatus()))
            throw new RuntimeException("Only CONFIRMED or PENDING_PATIENT_CONFIRMATION visits can be rescheduled.");
        validateScheduleInput(s);
        checkConflict(hwId, s.getScheduledDate(), s.getScheduledTime(), id);

        req.setScheduledDate(s.getScheduledDate());
        req.setScheduledTime(s.getScheduledTime());
        if (s.getHwInstructions() != null) req.setHwInstructions(s.getHwInstructions());
        req.setStatus("PENDING_PATIENT_CONFIRMATION");
        HealthWorkerRequest saved = repo.save(req);

        notificationService.notifyVisitRescheduled(req.getPatientId(), hwId, saved.getId(),
                s.getScheduledDate(), s.getScheduledTime());
        auditLogService.logAction(hwId, req.getPatientId(), saved.getId(),
                "VISIT_RESCHEDULED", req.getStatus(), "PENDING_PATIENT_CONFIRMATION");
        return ok(saved, "Visit rescheduled. Awaiting patient confirmation.");
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Read endpoints
    // ─────────────────────────────────────────────────────────────────────────

    public ApiResponse<List<HealthWorkerRequest>> getPatientRequests(String patientId) {
        return ok(repo.findByPatientIdOrderByCreatedAtDesc(patientId));
    }

    public ApiResponse<List<HealthWorkerRequest>> getHwRequests(String hwId, String status) {
        List<HealthWorkerRequest> list = (status != null && !status.isBlank())
                ? repo.findByHealthWorkerIdAndStatusOrderByCreatedAtDesc(hwId, status)
                : repo.findByHealthWorkerIdOrderByCreatedAtDesc(hwId);
        return ok(list);
    }

    /** All REQUESTED visits not yet claimed by any HW — shown in HW's "Pending" queue. */
    public ApiResponse<List<HealthWorkerRequest>> getUnassignedRequests() {
        return ok(repo.findByHealthWorkerIdIsNullAndStatusOrderByCreatedAtDesc("REQUESTED"));
    }

    /** Day schedule for the HW planner. */
    public ApiResponse<List<HealthWorkerRequest>> getHwDaySchedule(String hwId, LocalDate date) {
        return ok(repo.findByHealthWorkerIdAndScheduledDateAndStatusIn(hwId, date, ACTIVE_STATUSES));
    }

    /** Week schedule for calendar view. */
    public ApiResponse<List<HealthWorkerRequest>> getHwWeekSchedule(String hwId, LocalDate weekStart) {
        return ok(repo.findByHealthWorkerIdAndScheduledDateBetweenOrderByScheduledDateAscScheduledTimeAsc(
                hwId, weekStart, weekStart.plusDays(6)));
    }

    /** Upcoming confirmed/active visits from today. */
    public ApiResponse<List<HealthWorkerRequest>> getHwUpcoming(String hwId) {
        return ok(repo.findByHealthWorkerIdAndScheduledDateGreaterThanEqualAndStatusInOrderByScheduledDateAscScheduledTimeAsc(
                hwId, LocalDate.now(), List.of("CONFIRMED","EN_ROUTE","ARRIVED","IN_PROGRESS")));
    }

    /** Existing active visits on a given date — shown in schedule modal so HW avoids conflicts. */
    public ApiResponse<List<HealthWorkerRequest>> getHwDateVisits(String hwId, LocalDate date) {
        return ok(repo.findByHealthWorkerIdAndScheduledDateAndStatusIn(hwId, date, ACTIVE_STATUSES));
    }

    public ApiResponse<HealthWorkerRequest> getById(String id) {
        return ok(findById(id));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Helpers
    // ─────────────────────────────────────────────────────────────────────────

    private HealthWorkerRequest findById(String id) {
        return repo.findById(id).orElseThrow(() -> new RuntimeException("Visit request not found: " + id));
    }

    private void assertHw(HealthWorkerRequest req, String hwId) {
        if (req.getHealthWorkerId() != null && !hwId.equals(req.getHealthWorkerId()))
            throw new RuntimeException("You are not the assigned health worker for this visit.");
    }

    private void assertPatient(HealthWorkerRequest req, String patientId) {
        if (!patientId.equals(req.getPatientId()))
            throw new RuntimeException("You are not the patient for this visit.");
    }

    private void validateScheduleInput(VisitScheduleRequest s) {
        if (s.getScheduledDate() == null)
            throw new RuntimeException("Scheduled date is required.");
        if (s.getScheduledTime() == null || s.getScheduledTime().isBlank())
            throw new RuntimeException("Scheduled time is required.");
        if (s.getScheduledDate().isBefore(LocalDate.now()))
            throw new RuntimeException("Scheduled date cannot be in the past.");
    }

    private void checkConflict(String hwId, LocalDate date, String time, String excludeId) {
        List<HealthWorkerRequest> conflicts = repo
                .findByHealthWorkerIdAndScheduledDateAndScheduledTime(hwId, date, time);
        boolean clash = conflicts.stream()
                .anyMatch(c -> !c.getId().equals(excludeId) && ACTIVE_STATUSES.contains(c.getStatus()));
        if (clash)
            throw new RuntimeException("You already have a visit scheduled at " + time + " on " + date + ".");
    }

    private <T> ApiResponse<T> ok(T data) {
        return ApiResponse.<T>builder().success(true).data(data).build();
    }

    private <T> ApiResponse<T> ok(T data, String msg) {
        return ApiResponse.<T>builder().success(true).message(msg).data(data).build();
    }
}
