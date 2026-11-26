package com.telemedicine.clinical;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.HealthWorkerRequest;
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
@RequestMapping("/api/v1/health-worker-requests")
public class HealthWorkerRequestController {

    @Autowired
    private HealthWorkerRequestService service;

    // ── Patient endpoints ─────────────────────────────────────────────────────

    /** Patient submits a new visit request */
    @PostMapping
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> create(
            @RequestBody HealthWorkerRequest req,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.createRequest(req, user.getId()));
    }

    /** Patient: all their own visit requests */
    @GetMapping("/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> getMyRequests(
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.getPatientRequests(user.getId()));
    }

    /** Patient confirms or declines after HW schedules */
    @PostMapping("/{id}/respond")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> respond(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        boolean accepted = Boolean.parseBoolean(body.get("accepted"));
        return ResponseEntity.ok(service.patientRespond(id, user.getId(), accepted, body.get("reason")));
    }

    /** Patient cancels (only until day before) */
    @PostMapping("/{id}/patient-cancel")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> patientCancel(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String reason = body != null ? body.getOrDefault("reason", "") : "";
        return ResponseEntity.ok(service.patientCancel(id, user.getId(), reason));
    }

    // ── Health Worker endpoints ───────────────────────────────────────────────

    /** HW: all requests assigned to them, optionally filtered by status */
    @GetMapping("/hw/my")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> getHwRequests(
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.getHwRequests(user.getId(), status));
    }

    /** HW: unassigned REQUESTED visits available to claim */
    @GetMapping("/hw/unassigned")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> getUnassigned() {
        return ResponseEntity.ok(service.getUnassignedRequests());
    }

    /** HW schedules a visit (assigns date + time) */
    @PostMapping("/{id}/schedule")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> schedule(
            @PathVariable String id,
            @RequestBody VisitScheduleRequest req,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.scheduleVisit(id, user.getId(), req));
    }

    /** HW reschedules an already-scheduled visit */
    @PostMapping("/{id}/reschedule")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> reschedule(
            @PathVariable String id,
            @RequestBody VisitScheduleRequest req,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.reschedule(id, user.getId(), req));
    }

    /** HW marks EN_ROUTE */
    @PostMapping("/{id}/en-route")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> enRoute(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.markEnRoute(id, user.getId()));
    }

    /** HW marks ARRIVED */
    @PostMapping("/{id}/arrived")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> arrived(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.markArrived(id, user.getId()));
    }

    /** HW starts the visit (IN_PROGRESS) */
    @PostMapping("/{id}/start")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> start(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.startVisit(id, user.getId()));
    }

    /** HW completes the visit */
    @PostMapping("/{id}/complete")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> complete(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String notes = body != null ? body.getOrDefault("visitNotes", "") : "";
        return ResponseEntity.ok(service.completeVisit(id, user.getId(), notes));
    }

    /** HW marks patient not available */
    @PostMapping("/{id}/not-available")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> notAvailable(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.markPatientNotAvailable(id, user.getId()));
    }

    /** HW cancels a visit */
    @PostMapping("/{id}/hw-cancel")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> hwCancel(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String reason = body != null ? body.getOrDefault("reason", "") : "";
        return ResponseEntity.ok(service.hwCancel(id, user.getId(), reason));
    }

    /** HW: daily schedule for a given date */
    @GetMapping("/hw/schedule/day")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> daySchedule(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.getHwDaySchedule(user.getId(), date));
    }

    /** HW: weekly schedule */
    @GetMapping("/hw/schedule/week")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> weekSchedule(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.getHwWeekSchedule(user.getId(), weekStart));
    }

    /** HW: upcoming confirmed/active visits */
    @GetMapping("/hw/upcoming")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> upcoming(
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.getHwUpcoming(user.getId()));
    }

    /** HW: existing active visits on a specific date (used in scheduling modal for conflict display) */
    @GetMapping("/hw/date-visits")
    @PreAuthorize("hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> dateVisits(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(service.getHwDateVisits(user.getId(), date));
    }

    // ── Shared ───────────────────────────────────────────────────────────────

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> getById(@PathVariable String id) {
        return ResponseEntity.ok(service.getById(id));
    }

    // ── Legacy PATCH kept for backward compat ────────────────────────────────
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<HealthWorkerRequest>> legacyStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String status = body.get("status");
        // Route to new dedicated endpoints
        return switch (status) {
            case "CANCELLED", "CANCELLED_BY_HEALTH_WORKER" ->
                ResponseEntity.ok(service.hwCancel(id, user.getId(), body.getOrDefault("reason", "")));
            case "COMPLETED" ->
                ResponseEntity.ok(service.completeVisit(id, user.getId(), ""));
            case "IN_PROGRESS" ->
                ResponseEntity.ok(service.startVisit(id, user.getId()));
            default -> throw new RuntimeException("Use dedicated endpoint for: " + status);
        };
    }

    /** Legacy: all pending unassigned requests (kept for ADMIN) */
    @GetMapping("/pending")
    @PreAuthorize("hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<List<HealthWorkerRequest>>> getPending() {
        return ResponseEntity.ok(service.getUnassignedRequests());
    }
}
