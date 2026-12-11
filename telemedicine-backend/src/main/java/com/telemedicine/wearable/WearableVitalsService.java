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

            VitalReading reading = mongo.findById(r.getReadingId(), VitalReading.class);
            if (reading != null) {
                if (!device.getId().equals(reading.getDeviceId()))
                    throw new ResponseStatusException(HttpStatus.CONFLICT, "Reading ID is already associated with another device");
                // Also repair the central record if an earlier attempt saved the time-series row but failed to mirror it.
                mirrorToHealthRecord(reading, device, now);
                return reading;
            }

            reading = mongo.save(VitalReading.builder().id(r.getReadingId())
                    .patientUserId(device.getPatientUserId()).patientId(device.getPatientId())
                    .deviceId(device.getId()).recordedAt(r.getRecordedAt())
                    .heartRate(r.getHeartRate()).spo2(r.getSpo2()).temperatureC(r.getTemperatureC())
                    .respiratoryRate(r.getRespiratoryRate()).steps(r.getSteps())
                    .source(r.getSource()).receivedAt(now).build());

            mirrorToHealthRecord(reading, device, now);
            return reading;

        return VitalReadingsResponse.builder().readings(saved).count(saved.size()).build();
    }


    private void mirrorToHealthRecord(VitalReading reading, WearableDevice device, Instant now) {
        String healthRecordId = "WEARABLE-" + reading.getId();
        if (mongo.findById(healthRecordId, HealthRecord.class) != null) return;

        HealthRecord.Vitals vitals = HealthRecord.Vitals.builder()
                .pulse(reading.getHeartRate() == null ? null : (int) Math.round(reading.getHeartRate()))
                .oxygenSaturation(reading.getSpo2())
                .temperature(reading.getTemperatureC() == null ? null : (reading.getTemperatureC() * 9.0 / 5.0) + 32.0)
                .respiratoryRate(reading.getRespiratoryRate())
                .steps(reading.getSteps())
                .build();

        HealthRecord healthRecord = HealthRecord.builder()
                .id(healthRecordId)
                .patientId(reading.getPatientUserId())
                .vitals(vitals)
                .type("WEARABLE_VITAL")
                .category("Wearable Reading")
                .source("WEARABLE_GATEWAY")
                .sourceDeviceId(device.getId())
                .sourceReadingId(reading.getId())
                .uploaderName(device.getDeviceName())
                .recordDate(java.util.Date.from(reading.getRecordedAt()))
                .createdAt(java.util.Date.from(now))
                .updatedAt(java.util.Date.from(now))
                .status("ACTIVE")
                .build();
        mongo.save(healthRecord);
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
