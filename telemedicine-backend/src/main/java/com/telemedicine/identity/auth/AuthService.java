package com.telemedicine.identity.auth;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.security.JwtUtils;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;

@Service
public class AuthService {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private UserRepository userRepository;

    public ApiResponse<AuthResponse> login(LoginRequest loginRequest) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(
                        loginRequest.getIdentifier(), loginRequest.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);
        String jwt = jwtUtils.generateJwtToken(authentication);

        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();

        // Fetch full user to include fullName and status in response
        User user = userRepository.findByEmail(userDetails.getUsername())
                .orElseGet(() -> userRepository.findByMobile(userDetails.getUsername())
                        .orElseThrow(() -> new RuntimeException("User not found after authentication")));

        AuthResponse authResponse = AuthResponse.builder()
                .token(jwt)
                .id(userDetails.getId())
                .email(user.getEmail())
                .fullName(user.getFullName())
                .role(user.getRole())
                .status(user.getStatus())
                .build();

        return ApiResponse.<AuthResponse>builder()
                .success(true)
                .message("Login successful")
                .data(authResponse)
                .build();
    }
}
