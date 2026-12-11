package com.telemedicine.wearable;

import org.springframework.data.domain.Sort;
import com.telemedicine.common.entity.HealthRecord;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Criteria;
import org.springframework.data.mongodb.core.query.Query;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class WearableVitalsService {
    private final MongoTemplate mongo;
    public WearableVitalsService(MongoTemplate mongo) { this.mongo = mongo; }

    public VitalReadingsResponse ingest(String rawToken, VitalBatchRequest request) {
        WearableDevice device = mongo.findOne(new Query(Criteria.where("credentialHash").is(sha256(rawToken))
                .and("active").is(true)), WearableDevice.class);
        if (device == null) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid or inactive device credential");
        Instant now = Instant.now();
        device.setLastSeenAt(now);
        mongo.save(device);
        List<VitalReading> saved = request.getReadings().stream().map(r -> {
            // Offline readings may be uploaded later; retain their original recordedAt timestamp.
            if (r.getRecordedAt().isAfter(now.plusSeconds(60)) || r.getRecordedAt().isBefore(now.minus(30, ChronoUnit.DAYS)))
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reading timestamp is outside the accepted 30-day window");
            VitalReading existing = mongo.findById(r.getReadingId(), VitalReading.class);
            if (existing != null) {
                if (!device.getId().equals(existing.getDeviceId()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Reading ID is already associated with another device");
                return existing; // Idempotent retry: acknowledge without creating a duplicate.
            }
            VitalReading reading = mongo.save(VitalReading.builder().id(r.getReadingId())
                    .patientUserId(device.getPatientUserId()).patientId(device.getPatientId())
                    .deviceId(device.getId()).recordedAt(r.getRecordedAt())
                    .heartRate(r.getHeartRate()).spo2(r.getSpo2()).temperatureC(r.getTemperatureC())
                    .respiratoryRate(r.getRespiratoryRate()).steps(r.getSteps())
                    .source(r.getSource()).receivedAt(now).build());

            // Mirror each accepted wearable sample into the patient's central health-record timeline.
            // Keep the original wearable collection as the time-series source of truth.
            String healthRecordId = "WEARABLE-" + r.getReadingId();
            if (mongo.findById(healthRecordId, HealthRecord.class) == null) {
                HealthRecord.Vitals vitals = HealthRecord.Vitals.builder()
                        .pulse(r.getHeartRate() == null ? null : (int) Math.round(r.getHeartRate()))
                        .oxygenSaturation(r.getSpo2())
                        .temperature(r.getTemperatureC() == null ? null : (r.getTemperatureC() * 9.0 / 5.0) + 32.0)
                        .build();
                HealthRecord healthRecord = HealthRecord.builder()
                        .id(healthRecordId)
                        .patientId(device.getPatientUserId())
                        .vitals(vitals)
                        .type("WEARABLE_VITAL")
                        .category("Wearable Reading")
                        .source("WEARABLE_GATEWAY")
                        .sourceDeviceId(device.getId())
                        .sourceReadingId(r.getReadingId())
                        .uploaderName(device.getDeviceName())
                        .recordDate(java.util.Date.from(r.getRecordedAt()))
                        .createdAt(java.util.Date.from(now))
                        .updatedAt(java.util.Date.from(now))
                        .status("ACTIVE")
                        .build();
                // Additional wearable-only metrics are retained on the central observation.
                vitals.setRespiratoryRate(r.getRespiratoryRate());
                vitals.setSteps(r.getSteps());
                mongo.save(healthRecord);
            }
            return reading;
        }).toList();
        return VitalReadingsResponse.builder().readings(saved).count(saved.size()).build();
    }

    public VitalReadingsResponse latest(String patientUserId) {
        Query q = new Query(Criteria.where("patientUserId").is(patientUserId))
                .with(Sort.by(Sort.Direction.DESC, "recordedAt")).limit(1);
        List<VitalReading> rows = mongo.find(q, VitalReading.class);
        return VitalReadingsResponse.builder().readings(rows).count(rows.size()).build();
    }

    public VitalReadingsResponse history(String patientUserId, int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        Query q = new Query(Criteria.where("patientUserId").is(patientUserId).and("recordedAt").gte(since))
                .with(Sort.by(Sort.Direction.ASC, "recordedAt")).limit(5000);
        List<VitalReading> rows = mongo.find(q, VitalReading.class);
        return VitalReadingsResponse.builder().readings(rows).count(rows.size()).build();
    }

    private String sha256(String value) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8))); }
        catch (Exception e) { throw new IllegalStateException("SHA-256 unavailable", e); }
    }
}
