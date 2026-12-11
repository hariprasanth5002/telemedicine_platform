package com.telemedicine.wearable;

import com.telemedicine.common.entity.HealthRecord;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.mongodb.core.MongoTemplate;
import org.springframework.data.mongodb.core.query.Query;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

class WearableVitalsServiceTest {

    private MongoTemplate mongo;
    private WearableVitalsService service;
    private WearableDevice device;

    @BeforeEach
    void setUp() {
        mongo = mock(MongoTemplate.class);
        service = new WearableVitalsService(mongo);
        device = WearableDevice.builder()
                .id("device-1")
                .patientUserId("patient-user-1")
                .patientId("PAT-001")
                .deviceName("Test Gateway")
                .active(true)
                .build();
        when(mongo.findOne(any(Query.class), eq(WearableDevice.class))).thenReturn(device);
        when(mongo.save(any(WearableDevice.class))).thenAnswer(inv -> inv.getArgument(0));
        when(mongo.save(any(VitalReading.class))).thenAnswer(inv -> inv.getArgument(0));
        when(mongo.save(any(HealthRecord.class))).thenAnswer(inv -> inv.getArgument(0));
    }

    @Test
    void ingestCreatesTimeSeriesAndCentralHealthRecord() {
        Instant recordedAt = Instant.now().minusSeconds(5);
        when(mongo.findById("reading-1", VitalReading.class)).thenReturn(null);
        when(mongo.findById("WEARABLE-reading-1", HealthRecord.class)).thenReturn(null);

        VitalReadingsResponse response = service.ingest("device-secret", batch("reading-1", recordedAt));

        assertEquals(1, response.getCount());
        assertEquals("reading-1", response.getReadings().get(0).getId());

        var recordCaptor = org.mockito.ArgumentCaptor.forClass(HealthRecord.class);
        verify(mongo).save(recordCaptor.capture());
        HealthRecord record = recordCaptor.getValue();
        assertEquals("WEARABLE-reading-1", record.getId());
        assertEquals("patient-user-1", record.getPatientId());
        assertEquals("WEARABLE_VITAL", record.getType());
        assertEquals("WEARABLE_GATEWAY", record.getSource());
        assertEquals(78, record.getVitals().getPulse());
        assertEquals(97.5, record.getVitals().getOxygenSaturation());
        assertEquals(98.6, record.getVitals().getTemperature(), 0.01);
        assertEquals(16.0, record.getVitals().getRespiratoryRate(), 0.01);
        assertEquals(1200, record.getVitals().getSteps());
        assertEquals(recordedAt.toEpochMilli(), record.getRecordDate().toInstant().toEpochMilli());
    }

    @Test
    void idempotentRetryRepairsMissingCentralRecordWithoutDuplicatingReading() {
        Instant recordedAt = Instant.now().minusSeconds(10);
        VitalReading existing = VitalReading.builder()
                .id("reading-retry")
                .patientUserId("patient-user-1")
                .patientId("PAT-001")
                .deviceId("device-1")
                .recordedAt(recordedAt)
                .heartRate(72.0)
                .spo2(98.0)
                .temperatureC(37.0)
                .respiratoryRate(15.0)
                .steps(900)
                .source("BLE")
                .build();
        when(mongo.findById("reading-retry", VitalReading.class)).thenReturn(existing);
        when(mongo.findById("WEARABLE-reading-retry", HealthRecord.class)).thenReturn(null);

        VitalReadingsResponse response = service.ingest("device-secret", batch("reading-retry", recordedAt));

        assertEquals(1, response.getCount());
        assertSame(existing, response.getReadings().get(0));
        verify(mongo, never()).save(any(VitalReading.class));
        verify(mongo).save(any(HealthRecord.class));
    }

    @Test
    void rejectsInactiveOrUnknownGatewayCredential() {
        when(mongo.findOne(any(Query.class), eq(WearableDevice.class))).thenReturn(null);
        var error = assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> service.ingest("invalid-secret", batch("reading-invalid", Instant.now())));
        assertEquals(401, error.getStatusCode().value());
        verify(mongo, never()).save(any(VitalReading.class));
        verify(mongo, never()).save(any(HealthRecord.class));
    }

    @Test
    void rejectsReadingOutsideAcceptedThirtyDayWindow() {
        var error = assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> service.ingest("device-secret", batch("reading-old", Instant.now().minusSeconds(31L * 24 * 60 * 60))));
        assertEquals(400, error.getStatusCode().value());
        verify(mongo, never()).save(any(VitalReading.class));
        verify(mongo, never()).save(any(HealthRecord.class));
    }

    @Test
    void rejectsReadingIdOwnedByAnotherDevice() {
        VitalReading otherDeviceReading = VitalReading.builder()
                .id("reading-collision")
                .deviceId("different-device")
                .recordedAt(Instant.now().minusSeconds(3))
                .build();
        when(mongo.findById("reading-collision", VitalReading.class)).thenReturn(otherDeviceReading);

        var error = assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> service.ingest("device-secret", batch("reading-collision", Instant.now().minusSeconds(3))));
        assertEquals(409, error.getStatusCode().value());
        verify(mongo, never()).save(any(HealthRecord.class));
    }

    private VitalBatchRequest batch(String readingId, Instant recordedAt) {
        VitalBatchRequest.Reading reading = new VitalBatchRequest.Reading();
        reading.setReadingId(readingId);
        reading.setRecordedAt(recordedAt);
        reading.setHeartRate(78.0);
        reading.setSpo2(97.5);
        reading.setTemperatureC(37.0);
        reading.setRespiratoryRate(16.0);
        reading.setSteps(1200);
        reading.setSource("SIMULATOR");
        VitalBatchRequest request = new VitalBatchRequest();
        request.setReadings(List.of(reading));
        return request;
    }
}
