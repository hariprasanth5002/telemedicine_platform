package com.telemedicine.healthworker;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthWorkerVisit;
import com.telemedicine.common.entity.HealthWorkerVisitRepository;
import com.telemedicine.common.entity.LocationInfo;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

@Service
public class HealthWorkerVisitService {

    // -- Active statuses for conflict / access-control checks ------------------
    private static final List<String> ACTIVE_STATUSES = List.of(
            "PENDING_PATIENT_CONFIRMATION", "CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"
    );

    // Statuses that count as "visit today is active" for patient record access
    private static final List<String> VISIT_DAY_STATUSES = List.of(
            "CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS"
    );

    @Autowired private HealthWorkerVisitRepository visitRepository;
    @Autowired private NotificationService notificationService;
    @Autowired private UserRepository userRepository;

    // -------------------------------------------------------------------------
    // 1. Patient submits a visit request
    // -------------------------------------------------------------------------
    public ApiResponse<HealthWorkerVisit> requestVisit(HealthWorkerVisit visit, String patientId) {
        if (visit.getHealthWorkerId() == null || visit.getHealthWorkerId().isBlank()) {
            throw new RuntimeException("Health Worker ID is required.");
        }
        if (visit.getVisitType() == null || visit.getVisitType().isBlank()) {
            throw new RuntimeException("Visit type is required.");
        }
        if (visit.getReasonForVisit() == null || visit.getReasonForVisit().isBlank()) {
            throw new RuntimeException("Reason for visit is required.");
        }

        visit.setPatientId(patientId);
        visit.setStatus("REQUESTED");

        // -- Resolve visit location ------------------------------------------------
        LocationInfo loc = visit.getVisitLocation();
        boolean isCustom = Boolean.TRUE.equals(visit.getIsCustomLocation());

        if (isCustom && loc != null && loc.hasAddress()) {
            // Patient supplied a custom location for this visit — use it as-is
            visit.setIsCustomLocation(true);
        } else {
            // Auto-populate from patient's saved home location
            User patient = userRepository.findById(patientId)
                    .orElseThrow(() -> new RuntimeException("Patient not found."));
            LocationInfo homeLocation = patient.getRoleSpecificDetails() != null
                    ? patient.getRoleSpecificDetails().getHomeLocation()
                    : null;

            if (homeLocation != null && homeLocation.hasAddress()) {
                visit.setVisitLocation(homeLocation);
                visit.setIsCustomLocation(false);
                // Populate legacy fields for backward compat
                visit.setPatientAddress(homeLocation.toDisplayAddress());
                if (homeLocation.getLatitude() != null) visit.setLatitude(homeLocation.getLatitude());
                if (homeLocation.getLongitude() != null) visit.setLongitude(homeLocation.getLongitude());
            } else if (loc != null && loc.hasAddress()) {
                // Partial location from request body (no home location saved)
                visit.setIsCustomLocation(true);
                visit.setPatientAddress(loc.toDisplayAddress());
            } else if (visit.getPatientAddress() != null && !visit.getPatientAddress().isBlank()) {
                // Fallback: plain-text address provided via legacy field — wrap in LocationInfo
                LocationInfo legacy = LocationInfo.builder()
                        .fullAddress(visit.getPatientAddress())
                        .build();
                visit.setVisitLocation(legacy);
                visit.setIsCustomLocation(true);
            } else {
                throw new RuntimeException(
                        "A visit address is required. " +
                        "Please set your home location in your profile or provide one for this visit.");
            }
        }

        // Propagate to legacy patientAddress if still blank
        if (visit.getPatientAddress() == null || visit.getPatientAddress().isBlank()) {
            if (visit.getVisitLocation() != null) {
                visit.setPatientAddress(visit.getVisitLocation().toDisplayAddress());
            }
        }

        HealthWorkerVisit saved = visitRepository.save(visit);

        notificationService.notifyNewVisitRequest(saved.getHealthWorkerId(), patientId, saved.getId());

        return ApiResponse.<HealthWorkerVisit>builder()
                .success(true)
                .message("Visit request submitted successfully.")
                .data(saved)
                .build();
    }

    // -------------------------------------------------------------------------
    // 2. Health Worker schedules the visit (assigns date + time)
    // -------------------------------------------------------------------------
    public ApiResponse<HealthWorkerVisit> scheduleVisit(String visitId, String hwId,
                                                        VisitScheduleRequest req) {
        HealthWorkerVisit visit = findById(visitId);
        assertHealthWorker(visit, hwId);

        if (!"REQUESTED".equals(visit.getStatus()) && !"RESCHEDULED".equals(visit.getStatus())) {
            throw new RuntimeException("Only REQUESTED visits can be scheduled.");
        }
        if (req.getScheduledDate() == null) {
            throw new RuntimeException("Scheduled date is required.");
        }
        if (req.getScheduledTime() == null || req.getScheduledTime().isBlank()) {
            throw new RuntimeException("Scheduled time is required.");
        }
        if (req.getScheduledDate().isBefore(LocalDate.now())) {
            throw new RuntimeException("Scheduled date cannot be in the past.");
        }

        // Overlap check: same HW, same date+time, active status
        List<HealthWorkerVisit> conflicts = visitRepository
                .findByHealthWorkerIdAndScheduledDateAndScheduledTime(
                        hwId, req.getScheduledDate(), req.getScheduledTime());
        boolean hasConflict = conflicts.stream()
                .anyMatch(c -> !c.getId().equals(visitId) && ACTIVE_STATUSES.contains(c.getStatus()));
        if (hasConflict) {
            throw new RuntimeException(
                    "You already have a visit scheduled at " + req.getScheduledTime()
                    + " on " + req.getScheduledDate() + ". Please choose a different time.");
        }

        visit.setScheduledDate(req.getScheduledDate());
        visit.setScheduledTime(req.getScheduledTime());
        if (req.getHwInstructions() != null) {
            visit.setHwInstructions(req.getHwInstructions());
        }
        visit.setStatus("PENDING_PATIENT_CONFIRMATION");
        HealthWorkerVisit saved = visitRepository.save(visit);

        notificationService.notifyVisitScheduled(visit.getPatientId(), hwId, saved.getId(),
                req.getScheduledDate(), req.getScheduledTime());

        return ApiResponse.<HealthWorkerVisit>builder()
                .success(true)
                .message("Visit scheduled. Awaiting patient confirmation.")
                .data(saved)
                .build();
    }

    // -------------------------------------------------------------------------
    // 3. Patient confirms or declines the scheduled visit
    // -------------------------------------------------------------------------
    public ApiResponse<HealthWorkerVisit> patientRespond(String visitId, String patientId,
                                                          boolean accepted, String reason) {
        HealthWorkerVisit visit = findById(visitId);
        assertPatient(visit, patientId);

        if (!"PENDING_PATIENT_CONFIRMATION".equals(visit.getStatus())) {
            throw new RuntimeException("This visit is not awaiting your confirmation.");
        }

        if (accepted) {
            visit.setStatus("CONFIRMED");
            HealthWorkerVisit saved = visitRepository.save(visit);
            notificationService.notifyPatientVisitConfirmed(visit.getHealthWorkerId(), patientId,
                    saved.getId(), saved.getScheduledDate(), saved.getScheduledTime());
            return ApiResponse.<HealthWorkerVisit>builder()
                    .success(true).message("Visit confirmed.").data(saved).build();
        } else {
            visit.setStatus("DECLINED");
            visit.setCancellationReason(reason);
            visit.setCancelledBy("PATIENT");
            HealthWorkerVisit saved = visitRepository.save(visit);
            notificationService.notifyPatientVisitDeclined(visit.getHealthWorkerId(), patientId, saved.getId());
            return ApiResponse.<HealthWorkerVisit>builder()
                    .success(true).message("Visit declined.").data(saved).build();
        }
    }

    // -------------------------------------------------------------------------
    // 4. Patient cancels (only until day before; not on visit day)
    // -------------------------------------------------------------------------
    public ApiResponse<HealthWorkerVisit> patientCancel(String visitId, String patientId, String reason) {
        HealthWorkerVisit visit = findById(visitId);
        assertPatient(visit, patientId);

        List<String> cancellable = List.of("REQUESTED", "PENDING_PATIENT_CONFIRMATION", "CONFIRMED");
        if (!cancellable.contains(visit.getStatus())) {
            throw new RuntimeException("This visit cannot be cancelled in its current state.");
        }

        // Enforce: cannot cancel on or after the visit day
        if (visit.getScheduledDate() != null && !visit.getScheduledDate().isAfter(LocalDate.now())) {
            throw new RuntimeException(
                    "You cannot cancel on or after the visit date. Please contact the health worker directly.");
        }

        visit.setStatus("CANCELLED_BY_PATIENT");
        visit.setCancellationReason(reason);
        visit.setCancelledBy("PATIENT");
        HealthWorkerVisit saved = visitRepository.save(visit);

        notificationService.notifyVisitCancelledByPatient(
                visit.getHealthWorkerId(), patientId, saved.getId(), reason);

        return ApiResponse.<HealthWorkerVisit>builder()
                .success(true).message("Visit cancelled.").data(saved).build();
    }

    // -------------------------------------------------------------------------
    // 5. Health Worker cancels (any time)
    // -------------------------------------------------------------------------
    public ApiResponse<HealthWorkerVisit> hwCancel(String visitId, String hwId, String reason) {
        HealthWorkerVisit visit = findById(visitId);
        assertHealthWorker(visit, hwId);

        List<String> cancellable = List.of(
                "REQUESTED", "PENDING_PATIENT_CONFIRMATION", "CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS");
        if (!cancellable.contains(visit.getStatus())) {
            throw new RuntimeException("This visit cannot be cancelled in its current state.");
        }

        visit.setStatus("CANCELLED_BY_HEALTH_WORKER");
        visit.setCancellationReason(reason);
        visit.setCancelledBy("HEALTH_WORKER");
        HealthWorkerVisit saved = visitRepository.save(visit);

        notificationService.notifyVisitCancelledByHW(visit.getPatientId(), hwId, saved.getId(), reason);

        return ApiResponse.<HealthWorkerVisit>builder()
                .success(true).message("Visit cancelled.").data(saved).build();
    }

    // -------------------------------------------------------------------------
    // 6. Health Worker reschedules
    // -------------------------------------------------------------------------
    public ApiResponse<HealthWorkerVisit> hwReschedule(String visitId, String hwId,
                                                        VisitScheduleRequest req) {
        HealthWorkerVisit visit = findById(visitId);
        assertHealthWorker(visit, hwId);

        List<String> reschedulable = List.of("CONFIRMED", "PENDING_PATIENT_CONFIRMATION");
        if (!reschedulable.contains(visit.getStatus())) {
            throw new RuntimeException(
                    "Only CONFIRMED or PENDING_PATIENT_CONFIRMATION visits can be rescheduled.");
        }
        if (req.getScheduledDate() == null || req.getScheduledTime() == null) {
            throw new RuntimeException("New date and time are required for rescheduling.");
        }
        if (req.getScheduledDate().isBefore(LocalDate.now())) {
            throw new RuntimeException("Rescheduled date cannot be in the past.");
        }

        // Overlap check (exclude current visit)
        List<HealthWorkerVisit> conflicts = visitRepository
                .findByHealthWorkerIdAndScheduledDateAndScheduledTime(
                        hwId, req.getScheduledDate(), req.getScheduledTime());
        boolean hasConflict = conflicts.stream()
                .anyMatch(c -> !c.getId().equals(visitId) && ACTIVE_STATUSES.contains(c.getStatus()));
        if (hasConflict) {
            throw new RuntimeException(
                    "You already have a visit scheduled at " + req.getScheduledTime()
                    + " on " + req.getScheduledDate() + ". Please choose a different time.");
        }

        visit.setScheduledDate(req.getScheduledDate());
        visit.setScheduledTime(req.getScheduledTime());
        if (req.getHwInstructions() != null) {
            visit.setHwInstructions(req.getHwInstructions());
        }
        visit.setStatus("PENDING_PATIENT_CONFIRMATION");
        HealthWorkerVisit saved = visitRepository.save(visit);

        notificationService.notifyVisitRescheduled(visit.getPatientId(), hwId, saved.getId(),
                req.getScheduledDate(), req.getScheduledTime());

        return ApiResponse.<HealthWorkerVisit>builder()
                .success(true)
                .message("Visit rescheduled. Awaiting patient confirmation.")
                .data(saved)
                .build();
    }

    // -------------------------------------------------------------------------
    // 7. Health Worker updates visit status (EN_ROUTE -> ARRIVED -> IN_PROGRESS -> COMPLETED)
    // -------------------------------------------------------------------------
    public ApiResponse<HealthWorkerVisit> updateVisitStatus(String visitId, String hwId,
                                                             String newStatus) {
        HealthWorkerVisit visit = findById(visitId);
        assertHealthWorker(visit, hwId);

        validateStatusTransition(visit.getStatus(), newStatus);

        visit.setStatus(newStatus);
        HealthWorkerVisit saved = visitRepository.save(visit);

        // Notify patient on meaningful transitions
        if ("COMPLETED".equals(newStatus)) {
            notificationService.createNotification(
                    visit.getPatientId(),
                    "Visit Completed",
                    "Your health worker visit has been completed.",
                    "VISIT_COMPLETED",
                    saved.getId());
        } else if ("EN_ROUTE".equals(newStatus)) {
            notificationService.createNotification(
                    visit.getPatientId(),
                    "Health Worker On the Way",
                    "Your health worker is on the way to your location.",
                    "VISIT_EN_ROUTE",
                    saved.getId());
        } else if ("PATIENT_NOT_AVAILABLE".equals(newStatus)) {
            notificationService.createNotification(
                    visit.getPatientId(),
                    "Visit Attempt -- Patient Not Available",
                    "The health worker visited but could not find you at the location.",
                    "VISIT_PATIENT_NOT_AVAILABLE",
                    saved.getId());
        }

        return ApiResponse.<HealthWorkerVisit>builder()
                .success(true)
                .message("Visit status updated to " + newStatus + ".")
                .data(saved)
                .build();
    }

    // -------------------------------------------------------------------------
    // 8. Read endpoints
    // -------------------------------------------------------------------------

    /** Patient: all their visits (optionally filtered by status) */
    public ApiResponse<List<HealthWorkerVisit>> getPatientVisits(String patientId, String status) {
        List<HealthWorkerVisit> list = (status != null && !status.isBlank())
                ? visitRepository.findByPatientIdAndStatusOrderByCreatedAtDesc(patientId, status)
                : visitRepository.findByPatientIdOrderByCreatedAtDesc(patientId);
        return ApiResponse.<List<HealthWorkerVisit>>builder().success(true).data(list).build();
    }

    /** Health Worker: all visits assigned to them (optionally filtered by status) */
    public ApiResponse<List<HealthWorkerVisit>> getHwRequests(String hwId, String status) {
        List<HealthWorkerVisit> list = (status != null && !status.isBlank())
                ? visitRepository.findByHealthWorkerIdAndStatusOrderByCreatedAtDesc(hwId, status)
                : visitRepository.findByHealthWorkerIdOrderByCreatedAtDesc(hwId);
        return ApiResponse.<List<HealthWorkerVisit>>builder().success(true).data(list).build();
    }

    /** Health Worker: daily planner -- visits for a specific date, ordered by time */
    public ApiResponse<List<HealthWorkerVisit>> getHwDayPlan(String hwId, LocalDate date) {
        List<HealthWorkerVisit> list = visitRepository
                .findByHealthWorkerIdAndScheduledDateOrderByScheduledTimeAsc(hwId, date);
        return ApiResponse.<List<HealthWorkerVisit>>builder().success(true).data(list).build();
    }

    /** Health Worker: existing active visits on a given date -- used for overlap display when scheduling */
    public ApiResponse<List<HealthWorkerVisit>> getHwDateVisits(String hwId, LocalDate date) {
        List<HealthWorkerVisit> list = visitRepository
                .findByHealthWorkerIdAndScheduledDateAndStatusIn(hwId, date, ACTIVE_STATUSES);
        return ApiResponse.<List<HealthWorkerVisit>>builder().success(true).data(list).build();
    }

    /** Single visit by ID */
    public ApiResponse<HealthWorkerVisit> getById(String id) {
        return ApiResponse.<HealthWorkerVisit>builder().success(true).data(findById(id)).build();
    }

    /**
     * Access control: does the health worker have an active visit with this patient today?
     * Used to gate write access to patient records.
     */
    public boolean hasActiveVisitToday(String hwId, String patientId) {
        return visitRepository.existsByHealthWorkerIdAndPatientIdAndScheduledDateAndStatusIn(
                hwId, patientId, LocalDate.now(), VISIT_DAY_STATUSES);
    }

    // -------------------------------------------------------------------------
    // Helpers
    // -------------------------------------------------------------------------
    private HealthWorkerVisit findById(String id) {
        return visitRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Visit not found: " + id));
    }

    private void assertHealthWorker(HealthWorkerVisit visit, String hwId) {
        if (!hwId.equals(visit.getHealthWorkerId())) {
            throw new RuntimeException("You are not the health worker assigned to this visit.");
        }
    }

    private void assertPatient(HealthWorkerVisit visit, String patientId) {
        if (!patientId.equals(visit.getPatientId())) {
            throw new RuntimeException("You are not the patient for this visit.");
        }
    }

    private void validateStatusTransition(String currentStatus, String newStatus) {
        // Allow HW to progress through the visit lifecycle
        java.util.Map<String, List<String>> allowed = java.util.Map.of(
                "CONFIRMED", List.of("EN_ROUTE", "PATIENT_NOT_AVAILABLE", "IN_PROGRESS"),
                "EN_ROUTE", List.of("ARRIVED", "PATIENT_NOT_AVAILABLE"),
                "ARRIVED", List.of("IN_PROGRESS", "PATIENT_NOT_AVAILABLE"),
                "IN_PROGRESS", List.of("COMPLETED")
        );
        List<String> validNext = allowed.get(currentStatus);
        if (validNext == null || !validNext.contains(newStatus)) {
            throw new RuntimeException(
                    "Cannot transition from " + currentStatus + " to " + newStatus + ".");
        }
    }
}