package com.telemedicine.healthworker;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthWorkerVisit;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/hw-visits")
public class HealthWorkerVisitController {

    @Autowired
    private HealthWorkerVisitService visitService;

    // -------------------------------------------------------------------------
    // Patient endpoints
    // -------------------------------------------------------------------------

    /** Patient submits a visit request */
    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> requestVisit(
            @RequestBody HealthWorkerVisit visit,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(visitService.requestVisit(visit, user.getId()));
    }

    /** Patient: get all their visits (optionally filtered by status) */
    @GetMapping("/patient/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<HealthWorkerVisit>>> getMyVisits(
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(visitService.getPatientVisits(user.getId(), status));
    }

    /** Patient confirms or declines after health worker schedules */
    @PostMapping("/{id}/respond")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> patientRespond(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        boolean accepted = "true".equalsIgnoreCase(body.get("accepted"))
                || Boolean.parseBoolean(body.get("accepted"));
        String reason = body.get("reason");
        return ResponseEntity.ok(visitService.patientRespond(id, user.getId(), accepted, reason));
    }

    /** Patient cancels (only until day before the scheduled visit) */
    @PostMapping("/{id}/patient-cancel")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> patientCancel(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String reason = (body != null) ? body.getOrDefault("reason", "") : "";
        return ResponseEntity.ok(visitService.patientCancel(id, user.getId(), reason));
    }

    // -------------------------------------------------------------------------
    // Health Worker endpoints
    // -------------------------------------------------------------------------

    /** Health Worker: get all requests / visits assigned to them */
    @GetMapping("/hw/requests")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerVisit>>> getHwRequests(
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(visitService.getHwRequests(user.getId(), status));
    }

    /** Health Worker: schedule a visit (assign date + time) */
    @PostMapping("/{id}/schedule")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> schedule(
            @PathVariable String id,
            @RequestBody VisitScheduleRequest req,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(visitService.scheduleVisit(id, user.getId(), req));
    }

    /** Health Worker: reschedule an already-scheduled visit */
    @PostMapping("/{id}/reschedule")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> reschedule(
            @PathVariable String id,
            @RequestBody VisitScheduleRequest req,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(visitService.hwReschedule(id, user.getId(), req));
    }

    /** Health Worker: cancel a visit */
    @PostMapping("/{id}/hw-cancel")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> hwCancel(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String reason = (body != null) ? body.getOrDefault("reason", "") : "";
        return ResponseEntity.ok(visitService.hwCancel(id, user.getId(), reason));
    }

    /** Health Worker: update visit status (EN_ROUTE / ARRIVED / IN_PROGRESS / COMPLETED / PATIENT_NOT_AVAILABLE) */
    @PostMapping("/{id}/status")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String newStatus = body.get("status");
        if (newStatus == null || newStatus.isBlank()) {
            throw new RuntimeException("Status is required.");
        }
        return ResponseEntity.ok(visitService.updateVisitStatus(id, user.getId(), newStatus));
    }

    /** Health Worker: daily planner -- all visits for a given date, ordered by time */
    @GetMapping("/hw/day-plan")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerVisit>>> getHwDayPlan(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(visitService.getHwDayPlan(user.getId(), date));
    }

    /**
     * Health Worker: existing active visits on a given date.
     * Used when scheduling to display conflicts.
     */
    @GetMapping("/hw/date-visits")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerVisit>>> getHwDateVisits(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(visitService.getHwDateVisits(user.getId(), date));
    }

    // -------------------------------------------------------------------------
    // Shared
    // -------------------------------------------------------------------------

    /** Get a single visit by ID (accessible to patient and health worker) */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<HealthWorkerVisit>> getById(@PathVariable String id) {
        return ResponseEntity.ok(visitService.getById(id));
    }
}