package com.telemedicine.security;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
@EnableMethodSecurity
public class WebSecurityConfig {
    @Autowired
    UserDetailsServiceImpl userDetailsService;

    @Autowired
    private AuthEntryPointJwt unauthorizedHandler;

    @Bean
    public AuthTokenFilter authenticationJwtTokenFilter() {
        return new AuthTokenFilter();
    }

    @Bean
    public DaoAuthenticationProvider authenticationProvider(UserDetailsServiceImpl userDetailsService) {
        DaoAuthenticationProvider authProvider = new DaoAuthenticationProvider(userDetailsService);
        authProvider.setPasswordEncoder(passwordEncoder());
        return authProvider;
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration authConfig) throws Exception {
        return authConfig.getAuthenticationManager();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, DaoAuthenticationProvider authProvider) throws Exception {
        http.csrf(csrf -> csrf.disable())
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .exceptionHandling(exception -> exception.authenticationEntryPoint(unauthorizedHandler))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth ->
                auth
                    // ── Public endpoints (no auth required) ──────────────────────
                    .requestMatchers("/api/v1/auth/**").permitAll()
                    .requestMatchers("/api/v1/wearable/pair").permitAll()
                    .requestMatchers("/api/v1/wearable/readings/batch").permitAll()
                    .requestMatchers("/api/v1/sync/health").permitAll()
                    .requestMatchers("/uploads/**").permitAll()

                    // ── Cross-role discovery endpoints (any authenticated user) ──
                    // Patients need to discover doctors, health workers, pharmacies
                    .requestMatchers(
                        "/api/v1/doctor/discover",
                        "/api/v1/doctor/*/profile",
                        "/api/v1/users/providers/**"
                    ).authenticated()

                    // ── Patient-only endpoints ────────────────────────────────────
                    .requestMatchers(
                        "/api/v1/dashboard/patient",
                        "/api/v1/consultations/my",
                        "/api/v1/invoices/patient/**",
                        "/api/v1/medicine-tracker/**"
                    ).hasRole("PATIENT")

                    // ── Doctor-only endpoints ─────────────────────────────────────
                    // Note: /doctor/discover and /doctor/*/profile are in "authenticated" above
                    .requestMatchers(
                        "/api/v1/doctor/patients",
                        "/api/v1/doctor/patients/**",
                        "/api/v1/consultations/doctor/**",
                        "/api/v1/prescriptions/doctor/**"
                    ).hasRole("DOCTOR")

                    // ── Health Worker endpoints ───────────────────────────────────
                    .requestMatchers(
                        "/api/v1/health-worker/register-patient",
                        "/api/v1/health-worker/visits"
                    ).hasAnyRole("HEALTH_WORKER", "ADMIN")
                    // Patient can view their own HW visits
                    .requestMatchers("/api/v1/health-worker/visits/**").authenticated()

                    // ── Health Worker Request / Visit Scheduling endpoints ────────
                    // Patient creates requests and views/responds to their own
                    .requestMatchers(
                        "/api/v1/health-worker-requests/my",
                        "/api/v1/health-worker-requests/*/respond",
                        "/api/v1/health-worker-requests/*/patient-cancel"
                    ).hasRole("PATIENT")
                    // HW-only management endpoints
                    .requestMatchers(
                        "/api/v1/health-worker-requests/hw/**",
                        "/api/v1/health-worker-requests/*/schedule",
                        "/api/v1/health-worker-requests/*/reschedule",
                        "/api/v1/health-worker-requests/*/en-route",
                        "/api/v1/health-worker-requests/*/arrived",
                        "/api/v1/health-worker-requests/*/start",
                        "/api/v1/health-worker-requests/*/complete",
                        "/api/v1/health-worker-requests/*/hw-cancel",
                        "/api/v1/health-worker-requests/*/not-available",
                        "/api/v1/health-worker-requests/pending"
                    ).hasAnyRole("HEALTH_WORKER", "ADMIN")
                    // Shared — single request lookup
                    .requestMatchers("/api/v1/health-worker-requests/**").authenticated()

                    // ── Pharmacy endpoints ────────────────────────────────────────
                    .requestMatchers(
                        "/api/v1/pharmacy/inventory",
                        "/api/v1/pharmacy/prescriptions/**",
                        "/api/v1/invoices/pharmacy/**"
                    ).hasRole("PHARMACY")
                    // Patient can view pharmacy list (providers)
                    .requestMatchers("/api/v1/pharmacy/public/**").authenticated()

                    // ── Admin-only endpoints ──────────────────────────────────────
                    .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")

                    // ── Shared authenticated endpoints ────────────────────────────
                    // Method-level @PreAuthorize handles fine-grained role checks
                    .requestMatchers(
                        "/api/v1/consultations/**",
                        "/api/v1/appointments/**",
                        "/api/v1/video/**",
                        "/api/v1/ai/**",
                        "/api/ai/**",
                        "/api/v1/hw-visits/**",
                        "/api/v1/investigations/**",
                        "/api/v1/prescriptions/**",
                        "/api/v1/health-records/**",
                        "/api/v1/medicines/**",
                        "/api/v1/files/**",
                        "/api/v1/profile/**",
                        "/api/v1/notifications/**",
                        "/api/v1/users/**",
                        "/api/v1/dashboard/**"
                    ).authenticated()

                    .anyRequest().authenticated()
            );

        http.authenticationProvider(authProvider);
        http.addFilterBefore(authenticationJwtTokenFilter(), UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration configuration = new CorsConfiguration();
        configuration.setAllowedOrigins(List.of("http://localhost:5173", "http://localhost:5174"));
        configuration.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        configuration.setAllowedHeaders(List.of("Authorization", "Cache-Control", "Content-Type"));
        configuration.setAllowCredentials(true);
        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", configuration);
        return source;
    }
}
