package com.telemedicine.appointment;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.dto.WorkspaceStateDto;
import com.telemedicine.common.entity.Appointment;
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
@RequestMapping("/api/v1/appointments")
public class AppointmentController {

    @Autowired
    private AppointmentService appointmentService;

    // ─────────────────────────────────────────────────────────────────────────
    // Patient endpoints
    // ─────────────────────────────────────────────────────────────────────────

    /** Submit a new appointment request */
    @PostMapping
    @PreAuthorize("hasRole('PATIENT') or hasRole('HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<Appointment>> requestAppointment(
            @RequestBody Appointment appointment,
            @AuthenticationPrincipal UserDetailsImpl user) {
        // Health workers may book on behalf of a patient (patientId in body)
        String patientId = (appointment.getPatientId() != null
                && user.getAuthorities().stream()
                        .anyMatch(a -> a.getAuthority().equals("ROLE_HEALTH_WORKER")))
                ? appointment.getPatientId()
                : user.getId();
        return ResponseEntity.ok(appointmentService.requestAppointment(appointment, patientId));
    }

    /** Patient: get all their appointments */
    @GetMapping("/patient/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getMyAppointments(
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getPatientAppointments(user.getId()));
    }

    /** Patient confirms or declines after doctor schedules */
    @PostMapping("/{id}/respond")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<Appointment>> patientRespond(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        boolean accepted = "true".equalsIgnoreCase(body.get("accepted"))
                || Boolean.parseBoolean(body.get("accepted"));
        String reason = body.get("reason");
        return ResponseEntity.ok(appointmentService.patientRespond(id, user.getId(), accepted, reason));
    }

    /** Patient cancels (only until day before) */
    @PostMapping("/{id}/patient-cancel")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<Appointment>> patientCancel(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String reason = (body != null) ? body.getOrDefault("reason", "") : "";
        return ResponseEntity.ok(appointmentService.patientCancel(id, user.getId(), reason));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Doctor endpoints
    // ─────────────────────────────────────────────────────────────────────────

    /** Doctor: get all their requests, optionally filtered by status */
    @GetMapping("/doctor/my")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getDoctorAppointments(
            @RequestParam(required = false) String status,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getDoctorAppointments(user.getId(), status));
    }

    /** Doctor/Health Worker: get the workspace state for a given patient */
    @GetMapping("/workspace-state/{patientId}")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<WorkspaceStateDto>> getWorkspaceState(
            @PathVariable String patientId,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getWorkspaceState(user.getId(), patientId));
    }

    /** Doctor: schedule an appointment (assign date + time) */
    @PostMapping("/{id}/schedule")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<Appointment>> schedule(
            @PathVariable String id,
            @RequestBody ScheduleRequest req,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.scheduleAppointment(id, user.getId(), req));
    }

    /** Doctor: reschedule an already-scheduled appointment */
    @PostMapping("/{id}/reschedule")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<Appointment>> reschedule(
            @PathVariable String id,
            @RequestBody ScheduleRequest req,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.reschedule(id, user.getId(), req));
    }

    /** Doctor: mark appointment as ONGOING */
    @PostMapping("/{id}/start")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<Appointment>> start(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.startAppointment(id, user.getId()));
    }

    /** Doctor: mark appointment as COMPLETED */
    @PostMapping("/{id}/complete")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<Appointment>> complete(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.completeAppointment(id, user.getId()));
    }

    /** Doctor: cancel an appointment */
    @PostMapping("/{id}/doctor-cancel")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<Appointment>> doctorCancel(
            @PathVariable String id,
            @RequestBody(required = false) Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        String reason = (body != null) ? body.getOrDefault("reason", "") : "";
        return ResponseEntity.ok(appointmentService.doctorCancel(id, user.getId(), reason));
    }

    /** Doctor: daily schedule for a given date */
    @GetMapping("/doctor/schedule/day")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getDaySchedule(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getDoctorDaySchedule(user.getId(), date));
    }

    /** Doctor: weekly schedule — provide the Monday of the week */
    @GetMapping("/doctor/schedule/week")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getWeekSchedule(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getDoctorWeekSchedule(user.getId(), weekStart));
    }

    /** Doctor: upcoming confirmed/ongoing appointments */
    @GetMapping("/doctor/upcoming")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getUpcoming(
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getDoctorUpcoming(user.getId()));
    }

    /** Doctor: today's appointments */
    @GetMapping("/doctor/today")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getToday(
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getDoctorTodayAppointments(user.getId()));
    }

    /**
     * Doctor: get existing active appointments on a specific date.
     * Used when scheduling to show existing commitments.
     */
    @GetMapping("/doctor/date-appointments")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<Appointment>>> getDateAppointments(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            @AuthenticationPrincipal UserDetailsImpl user) {
        return ResponseEntity.ok(appointmentService.getDoctorDateAppointments(user.getId(), date));
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Shared
    // ─────────────────────────────────────────────────────────────────────────

    /** Get a single appointment by ID */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Appointment>> getById(@PathVariable String id) {
        return ResponseEntity.ok(appointmentService.getById(id));
    }

    // ── Legacy PATCH kept for any existing calls ──────────────────────────────
    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<Appointment>> legacyUpdateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal UserDetailsImpl user) {
        // Route to the appropriate new action based on status string
        String status = body.get("status");
        String reason = body.getOrDefault("cancellationReason", "");
        if ("CANCELLED".equals(status) || "CANCELLED_BY_PATIENT".equals(status)) {
            return ResponseEntity.ok(appointmentService.patientCancel(id, user.getId(), reason));
        }
        if ("CANCELLED_BY_DOCTOR".equals(status)) {
            return ResponseEntity.ok(appointmentService.doctorCancel(id, user.getId(), reason));
        }
        if ("COMPLETED".equals(status)) {
            return ResponseEntity.ok(appointmentService.completeAppointment(id, user.getId()));
        }
        if ("ONGOING".equals(status) || "ACTIVE".equals(status)) {
            return ResponseEntity.ok(appointmentService.startAppointment(id, user.getId()));
        }
        throw new RuntimeException("Use the dedicated endpoints for status transition: " + status);
    }

    /** Get the secure video room name */
    @GetMapping("/{id}/video-room")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<String>> getVideoRoom(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl user) {
        boolean isDoctor = user.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_DOCTOR"));
        return ResponseEntity.ok(appointmentService.getVideoRoomName(id, user.getId(), isDoctor));
    }
}
