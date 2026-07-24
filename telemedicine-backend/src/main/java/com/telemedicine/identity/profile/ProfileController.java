package com.telemedicine.identity.profile;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.User;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/profile")
public class ProfileController {

    @Autowired
    private ProfileService profileService;

    @GetMapping
    public ResponseEntity<ApiResponse<User>> getProfile(@AuthenticationPrincipal UserDetailsImpl userDetails) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(profileService.getProfile(userDetails.getId()));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<User>> updateProfile(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestBody ProfileUpdateRequest request) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(profileService.updateProfile(userDetails.getId(), request));
    }

    @PutMapping("/password")
    public ResponseEntity<ApiResponse<String>> changePassword(
            @AuthenticationPrincipal UserDetailsImpl userDetails,
            @RequestBody PasswordChangeRequest request) {
        if (userDetails == null) return ResponseEntity.status(401).build();
        return ResponseEntity.ok(profileService.changePassword(userDetails.getId(), request));
    }
}
