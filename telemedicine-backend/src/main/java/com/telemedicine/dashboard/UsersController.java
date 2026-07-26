package com.telemedicine.dashboard;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.common.entity.UserStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

/**
 * Provides cross-role provider discovery endpoints.
 * Any authenticated user (patient, doctor, health worker) can use these to
 * discover providers registered in the system.
 * 
 * Note: /api/v1/users/me is handled by PatientDashboardController.
 */
@RestController
@RequestMapping("/api/v1/users")
public class UsersController {

    @Autowired
    private UserRepository userRepository;

    /** Patient-facing: list all APPROVED health workers */
    @GetMapping("/providers/health-workers")
    public ResponseEntity<ApiResponse<List<User>>> getHealthWorkers(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String district) {
        List<User> workers = userRepository.findByRoleAndStatus(Role.HEALTH_WORKER, UserStatus.APPROVED)
                .stream()
                .peek(u -> u.setPassword(null))
                .collect(Collectors.toList());

        if (query != null && !query.isBlank()) {
            String lq = query.toLowerCase(Locale.ROOT);
            workers = workers.stream()
                    .filter(u -> (u.getFullName() != null && u.getFullName().toLowerCase(Locale.ROOT).contains(lq))
                            || (u.getRoleSpecificDetails() != null
                                && u.getRoleSpecificDetails().getPhc() != null
                                && u.getRoleSpecificDetails().getPhc().toLowerCase(Locale.ROOT).contains(lq)))
                    .collect(Collectors.toList());
        }

        if (district != null && !district.isBlank()) {
            workers = workers.stream()
                    .filter(u -> u.getRoleSpecificDetails() != null
                            && district.equalsIgnoreCase(u.getRoleSpecificDetails().getDistrict()))
                    .collect(Collectors.toList());
        }

        return ResponseEntity.ok(ApiResponse.<List<User>>builder().success(true).data(workers).build());
    }

    /** Patient-facing: list all APPROVED pharmacies */
    @GetMapping("/providers/pharmacies")
    public ResponseEntity<ApiResponse<List<User>>> getPharmacies(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String district) {
        List<User> pharmacies = userRepository.findByRoleAndStatus(Role.PHARMACY, UserStatus.APPROVED)
                .stream()
                .peek(u -> u.setPassword(null))
                .collect(Collectors.toList());

        if (query != null && !query.isBlank()) {
            String lq = query.toLowerCase(Locale.ROOT);
            pharmacies = pharmacies.stream()
                    .filter(u -> (u.getFullName() != null && u.getFullName().toLowerCase(Locale.ROOT).contains(lq))
                            || (u.getRoleSpecificDetails() != null
                                && u.getRoleSpecificDetails().getPharmacyName() != null
                                && u.getRoleSpecificDetails().getPharmacyName().toLowerCase(Locale.ROOT).contains(lq)))
                    .collect(Collectors.toList());
        }

        if (district != null && !district.isBlank()) {
            pharmacies = pharmacies.stream()
                    .filter(u -> u.getRoleSpecificDetails() != null
                            && district.equalsIgnoreCase(u.getRoleSpecificDetails().getDistrict()))
                    .collect(Collectors.toList());
        }

        return ResponseEntity.ok(ApiResponse.<List<User>>builder().success(true).data(pharmacies).build());
    }

    /** Get a specific provider's public profile by ID */
    @GetMapping("/providers/{id}")
    public ResponseEntity<ApiResponse<User>> getProviderProfile(@PathVariable String id) {
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setPassword(null);
            return ResponseEntity.ok(ApiResponse.<User>builder().success(true).data(user).build());
        }
        return ResponseEntity.ok(ApiResponse.<User>builder().success(false).message("Provider not found").build());
    }
}
