package com.telemedicine.wearable;

import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;

@Service
public class WearablePairingService {

    private static final Duration TOKEN_LIFETIME = Duration.ofMinutes(5);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final WearablePairingTokenRepository tokenRepository;

    public WearablePairingService(
            UserRepository userRepository,
            WearablePairingTokenRepository tokenRepository) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
    }

    public WearablePairingTokenResponse generateToken(String authenticatedUserId) {
        User patient = userRepository.findById(authenticatedUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Authenticated patient account not found"));

        if (patient.getRole() != Role.PATIENT) {
            throw new AccessDeniedException("Only patients can generate wearable pairing tokens");
        }

        Instant now = Instant.now();

        // Revoke any earlier unused token so only the latest QR pairing token remains valid.
        tokenRepository.findAllByPatientUserIdAndUsedAtIsNullAndRevokedAtIsNull(authenticatedUserId)
                .stream()
                .filter(existing -> existing.getExpiresAt() != null && existing.getExpiresAt().isAfter(now))
                .forEach(existing -> {
                    existing.setRevokedAt(now);
                    tokenRepository.save(existing);
                });

        byte[] randomBytes = new byte[32];
        SECURE_RANDOM.nextBytes(randomBytes);
        String rawToken = Base64.getUrlEncoder().withoutPadding().encodeToString(randomBytes);

        Instant expiresAt = now.plus(TOKEN_LIFETIME);

        WearablePairingToken token = WearablePairingToken.builder()
                .patientUserId(patient.getId())
                .patientId(patient.getPatientId())
                .tokenHash(sha256(rawToken))
                .createdAt(now)
                .expiresAt(expiresAt)
                .build();

        tokenRepository.save(token);

        return WearablePairingTokenResponse.builder()
                .pairingToken(rawToken)
                .expiresAt(expiresAt)
                .expiresInSeconds(TOKEN_LIFETIME.toSeconds())
                .build();
    }

    private String sha256(String value) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(digest.digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available", exception);
        }
    }
}
