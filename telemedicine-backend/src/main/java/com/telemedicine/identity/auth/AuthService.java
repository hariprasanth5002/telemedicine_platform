package com.telemedicine.identity.auth;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.security.JwtUtils;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class AuthService {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private UserRepository userRepository;

    public ApiResponse<AuthResponse> login(LoginRequest loginRequest) {
        String identifier = loginRequest.getIdentifier() != null ? loginRequest.getIdentifier().trim() : "";
        String password = loginRequest.getPassword();

        Authentication authentication;
        User user;

        // Check if login is via permanent Patient ID (e.g. PAT-XXXXXXXX) - Passwordless login for patients
        Optional<User> patientOpt = userRepository.findByPatientId(identifier);
        if (patientOpt.isEmpty() && identifier.toUpperCase().startsWith("PAT-")) {
            patientOpt = userRepository.findByPatientId(identifier.toUpperCase());
        }

        if (patientOpt.isPresent()) {
            user = patientOpt.get();
            UserDetailsImpl userDetails = UserDetailsImpl.build(user);
            authentication = new UsernamePasswordAuthenticationToken(
                    userDetails, null, userDetails.getAuthorities());
            SecurityContextHolder.getContext().setAuthentication(authentication);
        } else {
            // Standard username/email/mobile + password authentication
            if (password == null || password.isBlank()) {
                throw new BadCredentialsException("Password is required for email/mobile login");
            }
            authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(identifier, password));

            SecurityContextHolder.getContext().setAuthentication(authentication);
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

            user = userRepository.findById(userDetails.getId())
                    .orElseThrow(() -> new RuntimeException("User not found after authentication"));
        }

        String jwt = jwtUtils.generateJwtToken(authentication);

        AuthResponse authResponse = AuthResponse.builder()
                .token(jwt)
                .id(user.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .status(user.getStatus())
                .patientId(user.getPatientId())
                .build();

        return ApiResponse.<AuthResponse>builder()
                .success(true)
                .message("Login successful")
                .data(authResponse)
                .build();
    }
}

