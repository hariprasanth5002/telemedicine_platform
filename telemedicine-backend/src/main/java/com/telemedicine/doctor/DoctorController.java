package com.telemedicine.doctor;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.User;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/doctor")
public class DoctorController {

    @Autowired
    private DoctorService doctorService;

    // ── Doctor-side: manage / search their patients ─────────────────────────

    /**
     * Doctor searches ALL patients registered in the system.
     * Method-level @PreAuthorize enforces DOCTOR-only access.
     */
    @GetMapping("/patients")
    @PreAuthorize("hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<List<User>>> searchPatients(
            @RequestParam(required = false) String query,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(doctorService.searchAllPatients(query));
    }

    @GetMapping("/patients/{id}")
    @PreAuthorize("hasRole('DOCTOR') or hasRole('HEALTH_WORKER') or hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<User>> getPatientOverview(@PathVariable String id) {
        return ResponseEntity.ok(doctorService.getPatientOverview(id));
    }

    // ── Cross-role: any authenticated user can discover/browse approved doctors ──

    /**
     * Available to patients, health workers, admin — any authenticated user.
     * Security config grants "authenticated" access to /api/v1/doctor/discover.
     */
    @GetMapping("/discover")
    public ResponseEntity<ApiResponse<List<User>>> discoverDoctors(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String specialization,
            @RequestParam(required = false) String hospital,
            @RequestParam(required = false) String district) {
        return ResponseEntity.ok(doctorService.discoverDoctors(query, specialization, hospital, district));
    }

    @GetMapping("/{doctorId}/profile")
    public ResponseEntity<ApiResponse<User>> getDoctorProfile(@PathVariable String doctorId) {
        return ResponseEntity.ok(doctorService.getDoctorProfile(doctorId));
    }
}
