package com.telemedicine.appointment;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Appointment;
import com.telemedicine.common.entity.AppointmentRepository;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.security.UserDetailsImpl;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;

/**
 * Generates LiveKit participant access tokens for video consultations using standard JWT.
 */
@RestController
@RequestMapping("/api/v1/video")
public class VideoController {

    @Value("${livekit.url}")
    private String livekitUrl;

    @Value("${livekit.api.key}")
    private String livekitApiKey;

    @Value("${livekit.api.secret}")
    private String livekitApiSecret;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Returns a LiveKit access token + server URL for the given appointment's video room.
     * Enforces time windows & Doctor-first join rule.
     */
    @GetMapping("/token")
    @PreAuthorize("hasRole('PATIENT') or hasRole('DOCTOR')")
    public ResponseEntity<ApiResponse<Map<String, String>>> getToken(
            @RequestParam String appointmentId,
            @AuthenticationPrincipal UserDetailsImpl currentUser) {

        // 1. Load appointment
        Appointment appt = appointmentRepository.findById(appointmentId)
                .orElseThrow(() -> new RuntimeException("Appointment not found: " + appointmentId));

        // 2. Ownership check
        boolean isDoctor = currentUser.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_DOCTOR"));

        String userId = currentUser.getId();

        if (isDoctor && !userId.equals(appt.getDoctorId())) {
            throw new RuntimeException("Unauthorized: you are not the assigned doctor for this appointment.");
        }
        if (!isDoctor && !userId.equals(appt.getPatientId())) {
            throw new RuntimeException("Unauthorized: you are not the patient for this appointment.");
        }

        // 3. Type check
        if (!"VIDEO_CONSULTATION".equals(appt.getConsultationType())) {
            throw new RuntimeException("This appointment is not a video consultation.");
        }

        // 4. Status check
        if (!List.of("CONFIRMED", "ONGOING").contains(appt.getStatus())) {
            throw new RuntimeException(
                    "Video room is no longer active for this appointment (Status: " + appt.getStatus() + ").");
        }

        // 5. Doctor-first enforcement: Patient can only join if Doctor has started the appointment (Status = ONGOING)
        if (!isDoctor && !"ONGOING".equals(appt.getStatus())) {
            throw new RuntimeException("The doctor has not started the consultation yet. Please wait for the doctor to join first.");
        }

        // 6. Time window enforcement: Doctor 15 mins before, Patient 10 mins before
        LocalDate today = LocalDate.now();
        if (appt.getScheduledDate() != null) {
            if (appt.getScheduledDate().isAfter(today)) {
                throw new RuntimeException("It is too early to join this consultation.");
            }

            if (appt.getScheduledDate().equals(today) && appt.getScheduledTime() != null) {
                try {
                    DateTimeFormatter formatter = new DateTimeFormatterBuilder()
                            .parseCaseInsensitive()
                            .appendPattern("[hh:mm a][h:mm a][HH:mm][H:mm]")
                            .toFormatter(Locale.ENGLISH);
                    LocalTime scheduledTime = LocalTime.parse(appt.getScheduledTime(), formatter);
                    LocalDateTime scheduledDateTime = LocalDateTime.of(today, scheduledTime);
                    LocalDateTime now = LocalDateTime.now();

                    if (now.isBefore(scheduledDateTime)) {
                        long minutesUntil = java.time.Duration.between(now, scheduledDateTime).toMinutes();
                        long allowedMinutes = isDoctor ? 15 : 10;
                        if (minutesUntil > allowedMinutes) {
                            throw new RuntimeException(String.format(
                                    "You can only join %d minutes before the scheduled time. Please wait %d more minute(s).",
                                    allowedMinutes, (minutesUntil - allowedMinutes)
                            ));
                        }
                    }
                } catch (Exception e) {
                    System.err.println("Failed to parse scheduled time: " + appt.getScheduledTime());
                }
            }
        }

        // 7. Standardized, deterministic Room Name — saved permanently on the appointment record
        String roomName = appt.getVideoRoomName();
        if (roomName == null || roomName.isBlank()) {
            roomName = "telemedicine-appt-" + appointmentId;
            appt.setVideoRoomName(roomName);
            appointmentRepository.save(appt);
        }

        // 8. Resolve display name from User record
        User user = userRepository.findById(userId).orElse(null);
        String displayName = (user != null && user.getFullName() != null && !user.getFullName().isBlank())
                ? user.getFullName()
                : currentUser.getUsername();

        // 9. Build LiveKit JWT Access Token using JJWT
        try {
            byte[] secretBytes = livekitApiSecret.getBytes(StandardCharsets.UTF_8);

            Map<String, Object> videoGrant = new HashMap<>();
            videoGrant.put("roomJoin", true);
            videoGrant.put("room", roomName);
            videoGrant.put("canPublish", true);
            videoGrant.put("canSubscribe", true);
            videoGrant.put("canPublishData", isDoctor);

            long nowMs = System.currentTimeMillis();
            long expMs = nowMs + (24 * 3600 * 1000L); // 24 hours validity

            String jwt = Jwts.builder()
                    .issuer(livekitApiKey)
                    .subject(userId)
                    .claim("name", displayName)
                    .claim("video", videoGrant)
                    .issuedAt(new Date(nowMs))
                    .expiration(new Date(expMs))
                    .signWith(Keys.hmacShaKeyFor(secretBytes))
                    .compact();

            return ResponseEntity.ok(
                    ApiResponse.<Map<String, String>>builder()
                            .success(true)
                            .message("LiveKit token generated successfully.")
                            .data(Map.of(
                                    "token", jwt,
                                    "serverUrl", livekitUrl,
                                    "roomName", roomName
                            ))
                            .build()
            );

        } catch (Exception e) {
            throw new RuntimeException("Failed to generate video token: " + e.getMessage(), e);
        }
    }
}
