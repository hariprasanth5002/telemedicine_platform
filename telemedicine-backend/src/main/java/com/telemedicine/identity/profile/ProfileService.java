package com.telemedicine.identity.profile;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class ProfileService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public ApiResponse<User> getProfile(String userId) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            user.setPassword(null); // Never return password
            return ApiResponse.<User>builder().success(true).data(user).build();
        }
        return ApiResponse.<User>builder().success(false).message("User not found").build();
    }

    public ApiResponse<User> updateProfile(String userId, ProfileUpdateRequest request) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (request.getFullName() != null) user.setFullName(request.getFullName());
            if (request.getMobile() != null) user.setMobile(request.getMobile());
            if (request.getRoleSpecificDetails() != null) {
                user.setRoleSpecificDetails(request.getRoleSpecificDetails());
            }
            userRepository.save(user);
            user.setPassword(null);
            return ApiResponse.<User>builder().success(true).message("Profile updated").data(user).build();
        }
        return ApiResponse.<User>builder().success(false).message("User not found").build();
    }

    public ApiResponse<String> changePassword(String userId, PasswordChangeRequest request) {
        Optional<User> userOpt = userRepository.findById(userId);
        if (userOpt.isPresent()) {
            User user = userOpt.get();
            if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
                return ApiResponse.<String>builder().success(false).message("Incorrect old password").build();
            }
            user.setPassword(passwordEncoder.encode(request.getNewPassword()));
            userRepository.save(user);
            return ApiResponse.<String>builder().success(true).message("Password updated successfully").build();
        }
        return ApiResponse.<String>builder().success(false).message("User not found").build();
    }
}
