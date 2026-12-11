package com.telemedicine.wearable;

import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.FindAndModifyOptions;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.data.mongodb.core.query.Update;
import org.springframework.data.domain.Sort;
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
import java.util.UUID;

@Service
public class WearablePairingService {

    private static final Duration TOKEN_LIFETIME = Duration.ofMinutes(5);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final UserRepository userRepository;
    private final WearablePairingTokenRepository tokenRepository;
    private final MongoTemplate mongoTemplate;

    public WearablePairingService(
            UserRepository userRepository,
            WearablePairingTokenRepository tokenRepository,
            MongoTemplate mongoTemplate) {
        this.userRepository = userRepository;
        this.tokenRepository = tokenRepository;
        this.mongoTemplate = mongoTemplate;
    }

    public WearablePairingTokenResponse generateToken(String authenticatedUserId) {
        User patient = userRepository.findById(authenticatedUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Authenticated patient account not found"));

        if (patient.getRole() != Role.PATIENT) {
            throw new AccessDeniedException("Only patients can generate wearable pairing tokens");
        }

        Instant now = Instant.now();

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

    public WearablePairResponse redeemToken(WearablePairRequest request) {
        Instant now = Instant.now();
        Query query = new Query(Criteria.where("tokenHash").is(sha256(request.getPairingToken()))
                .and("usedAt").is(null)
                .and("revokedAt").is(null)
                .and("expiresAt").gt(now));

        WearablePairingToken redeemed = mongoTemplate.findAndModify(
                query,
                new Update().set("usedAt", now),
                FindAndModifyOptions.options().returnNew(true),
                WearablePairingToken.class);

        if (redeemed == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Pairing token is invalid, expired, revoked, or already used");
        }

        byte[] credentialBytes = new byte[32];
        SECURE_RANDOM.nextBytes(credentialBytes);
        String deviceCredential = Base64.getUrlEncoder().withoutPadding().encodeToString(credentialBytes);

        // Keep only one active gateway for each patient account.
        Query activeDevices = new Query(Criteria.where("patientUserId").is(redeemed.getPatientUserId())
                .and("active").is(true));
        mongoTemplate.updateMulti(activeDevices,
                new Update().set("active", false).set("deactivatedAt", now),
                WearableDevice.class);

        WearableDevice device = WearableDevice.builder()
                .id(UUID.randomUUID().toString())
                .patientUserId(redeemed.getPatientUserId())
                .patientId(redeemed.getPatientId())
                .deviceName(request.getDeviceName().trim())
                .credentialHash(sha256(deviceCredential))
                .pairedAt(now)
                .active(true)
                .build();

        mongoTemplate.save(device);

        return WearablePairResponse.builder()
                .deviceId(device.getId())
                .patientId(device.getPatientId())
                .deviceName(device.getDeviceName())
                .pairedAt(device.getPairedAt())
.status("PAIRED")
                .deviceCredential(deviceCredential)
                .build();
    }

    public void deactivateDevice(String authenticatedUserId, String deviceId) {
        Query query = new Query(Criteria.where("_id").is(deviceId)
                .and("patientUserId").is(authenticatedUserId)
                .and("active").is(true));
        WearableDevice device = mongoTemplate.findAndModify(query,
                new Update().set("active", false).set("deactivatedAt", Instant.now()),
                FindAndModifyOptions.options().returnNew(true), WearableDevice.class);
        if (device == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                    "Active wearable gateway was not found for this patient");
        }
    }

    public void deactivateDeviceByCredential(String rawCredential) {
        Query query = new Query(Criteria.where("credentialHash").is(sha256(rawCredential))
                .and("active").is(true));
        WearableDevice device = mongoTemplate.findAndModify(query,
                new Update().set("active", false).set("deactivatedAt", Instant.now()),
                FindAndModifyOptions.options().returnNew(true), WearableDevice.class);
        if (device == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "Invalid or already deactivated gateway credential");
        }
    }

    public java.util.List<WearablePairingStatusResponse> getPatientDevices(String authenticatedUserId) {
        Query query = new Query(Criteria.where("patientUserId").is(authenticatedUserId))
                .with(Sort.by(Sort.Direction.DESC, "pairedAt"));
        return mongoTemplate.find(query, WearableDevice.class).stream()
                .map(device -> WearablePairingStatusResponse.builder()
                        .paired(device.isActive())
                        .deviceId(device.getId())
                        .patientId(device.getPatientId())
                        .deviceName(device.getDeviceName())
                        .pairedAt(device.getPairedAt())
                        .lastSeenAt(device.getLastSeenAt())
                        .deactivatedAt(device.getDeactivatedAt())
                        .connectionStatus(!device.isActive() ? "INACTIVE" :
                                device.getLastSeenAt() == null ? "WAITING" :
                                device.getLastSeenAt().isAfter(Instant.now().minusSeconds(30)) ? "RECEIVING" : "STOPPED_RECEIVING")
                        .status(device.isActive() ? "PAIRED" : "INACTIVE")
                        .build())
                .toList();
    }

    public WearablePairingStatusResponse getPairingStatus(String authenticatedUserId) {
        Query query = new Query(Criteria.where("patientUserId").is(authenticatedUserId)
                .and("active").is(true)).with(Sort.by(Sort.Direction.DESC, "pairedAt")).limit(1);
        WearableDevice device = mongoTemplate.findOne(query, WearableDevice.class);
        if (device == null) {
            return WearablePairingStatusResponse.builder().paired(false).status("NOT_PAIRED").build();
        }
        return WearablePairingStatusResponse.builder()
                .paired(true)
                .deviceId(device.getId())
                .patientId(device.getPatientId())
                .deviceName(device.getDeviceName())
                .pairedAt(device.getPairedAt())
                .status("PAIRED")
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
