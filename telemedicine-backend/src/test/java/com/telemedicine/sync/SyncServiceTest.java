package com.telemedicine.sync;

import com.telemedicine.common.entity.*;
import com.telemedicine.identity.registration.PatientIdGenerator;
import com.telemedicine.security.UserDetailsImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.*;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class SyncServiceTest {

    @Mock
    private SyncProcessedOperationRepository syncProcessedRepo;

    @Mock
    private UserRepository userRepository;

    @Mock
    private HealthRecordRepository healthRecordRepository;

    @Mock
    private PatientIdGenerator patientIdGenerator;

    @Mock
    private PasswordEncoder passwordEncoder;

    @InjectMocks
    private SyncService syncService;

    private UserDetailsImpl healthWorkerUser;

    @BeforeEach
    void setUp() {
        healthWorkerUser = new UserDetailsImpl(
                "hw-123",
                "healthworker@telemed.org",
                "password",
                Role.HEALTH_WORKER,
                List.of(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_HEALTH_WORKER"))
        );
    }

    @Test
    void testProcessSyncPush_PatientCreateSuccess() {
        when(syncProcessedRepo.findById("op-1")).thenReturn(Optional.empty());
        when(userRepository.findByEmail(anyString())).thenReturn(Optional.empty());
        when(userRepository.findByMobile(anyString())).thenReturn(Optional.empty());
        when(patientIdGenerator.generateUnique()).thenReturn("PAT-12345678");
        when(passwordEncoder.encode(anyString())).thenReturn("hashed-pwd");

        User savedUser = new User();
        savedUser.setId("server-user-001");
        savedUser.setPatientId("PAT-12345678");
        savedUser.setFullName("Ramesh Kumar");
        savedUser.setEmail("ramesh@test.com");
        when(userRepository.save(any(User.class))).thenReturn(savedUser);

        SyncOperationDto patientOp = SyncOperationDto.builder()
                .operationId("op-1")
                .entityType("PATIENT")
                .entityId("LOCAL-PAT-20260818-0001")
                .operation("CREATE")
                .payload(Map.of(
                        "fullName", "Ramesh Kumar",
                        "email", "ramesh@test.com",
                        "mobile", "9876543210",
                        "gender", "Male"
                ))
                .createdAt(new Date())
                .createdBy("hw-123")
                .createdByRole("HEALTH_WORKER")
                .deviceId("device-browser-01")
                .build();

        SyncPushRequest request = SyncPushRequest.builder()
                .deviceId("device-browser-01")
                .operations(List.of(patientOp))
                .build();

        SyncPushResponse response = syncService.processSyncPush(request, healthWorkerUser);

        assertNotNull(response);
        assertEquals(1, response.getSuccessful().size());
        assertEquals(0, response.getFailed().size());

        SyncResultItem result = response.getSuccessful().get(0);
        assertEquals("op-1", result.getOperationId());
        assertEquals("LOCAL-PAT-20260818-0001", result.getLocalId());
        assertEquals("server-user-001", result.getServerId());
        assertEquals("PAT-12345678", result.getServerPatientId());

        verify(syncProcessedRepo, times(1)).save(any(SyncProcessedOperation.class));
    }

    @Test
    void testProcessSyncPush_IdempotencyReturnsCachedResult() {
        SyncProcessedOperation cached = SyncProcessedOperation.builder()
                .operationId("op-1")
                .localEntityId("LOCAL-PAT-20260818-0001")
                .serverEntityId("server-user-001")
                .serverPatientId("PAT-12345678")
                .status("SUCCESS")
                .message("Already processed")
                .build();

        when(syncProcessedRepo.findById("op-1")).thenReturn(Optional.of(cached));

        SyncOperationDto patientOp = SyncOperationDto.builder()
                .operationId("op-1")
                .entityType("PATIENT")
                .entityId("LOCAL-PAT-20260818-0001")
                .operation("CREATE")
                .payload(Map.of("fullName", "Ramesh Kumar"))
                .build();

        SyncPushRequest request = SyncPushRequest.builder()
                .deviceId("device-browser-01")
                .operations(List.of(patientOp))
                .build();

        SyncPushResponse response = syncService.processSyncPush(request, healthWorkerUser);

        assertEquals(1, response.getSuccessful().size());
        assertEquals("server-user-001", response.getSuccessful().get(0).getServerId());

        // userRepository.save should NOT have been called again!
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    void testProcessSyncPush_DeterministicPartialHealthRecordMerge() {
        when(syncProcessedRepo.findById("op-hr-1")).thenReturn(Optional.empty());

        User existingPatient = new User();
        existingPatient.setId("server-user-001");
        existingPatient.setPatientId("PAT-12345678");
        when(userRepository.findById("server-user-001")).thenReturn(Optional.of(existingPatient));

        HealthRecord existingRecord = HealthRecord.builder()
                .id("hr-999")
                .patientId("server-user-001")
                .type("GENERAL_CHECKUP")
                .vitals(HealthRecord.Vitals.builder()
                        .bloodPressure("120/80")
                        .pulse(72)
                        .oxygenSaturation(98.0)
                        .temperature(98.4)
                        .sugar(110.0)
                        .height(175.0)
                        .weight(70.0)
                        .build())
                .build();

        when(healthRecordRepository.findByPatientIdOrderByCreatedAtDesc("server-user-001"))
                .thenReturn(List.of(existingRecord));
        when(healthRecordRepository.save(any(HealthRecord.class))).thenAnswer(i -> i.getArgument(0));

        // Change only pulse to 75
        Map<String, Object> vitalsMap = new HashMap<>();
        vitalsMap.put("pulse", 75);

        SyncOperationDto hrOp = SyncOperationDto.builder()
                .operationId("op-hr-1")
                .entityType("HEALTH_RECORD")
                .entityId("hr-999")
                .operation("UPDATE")
                .payload(Map.of(
                        "patientId", "server-user-001",
                        "vitals", vitalsMap
                ))
                .build();

        SyncPushRequest request = SyncPushRequest.builder()
                .deviceId("device-01")
                .operations(List.of(hrOp))
                .build();

        SyncPushResponse response = syncService.processSyncPush(request, healthWorkerUser);

        assertEquals(1, response.getSuccessful().size());
        HealthRecord saved = (HealthRecord) response.getSuccessful().get(0).getSyncedEntity();
        assertNotNull(saved);
        // Pulse changed to 75
        assertEquals(75, saved.getVitals().getPulse());
        // All other vitals preserved!
        assertEquals("120/80", saved.getVitals().getBloodPressure());
        assertEquals(98.0, saved.getVitals().getOxygenSaturation());
        assertEquals(98.4, saved.getVitals().getTemperature());
        assertEquals(110.0, saved.getVitals().getSugar());
        assertEquals(175.0, saved.getVitals().getHeight());
        assertEquals(70.0, saved.getVitals().getWeight());
    }

    @Test
    void testProcessSyncPush_BatchPatientAndHealthRecordLocalIdResolution() {
        when(syncProcessedRepo.findById(anyString())).thenReturn(Optional.empty());
        when(patientIdGenerator.generateUnique()).thenReturn("PAT-99999999");
        when(passwordEncoder.encode(anyString())).thenReturn("hashed-pwd");

        User savedUser = new User();
        savedUser.setId("server-user-new");
        savedUser.setPatientId("PAT-99999999");
        when(userRepository.save(any(User.class))).thenReturn(savedUser);

        when(healthRecordRepository.findByPatientIdOrderByCreatedAtDesc("server-user-new"))
                .thenReturn(new ArrayList<>());
        when(healthRecordRepository.save(any(HealthRecord.class))).thenAnswer(i -> i.getArgument(0));

        SyncOperationDto patientOp = SyncOperationDto.builder()
                .operationId("op-p-1")
                .entityType("PATIENT")
                .entityId("LOCAL-PAT-20260818-7777")
                .operation("CREATE")
                .payload(Map.of("fullName", "New Offline Patient"))
                .build();

        SyncOperationDto hrOp = SyncOperationDto.builder()
                .operationId("op-hr-1")
                .entityType("HEALTH_RECORD")
                .entityId("LOCAL-HR-1")
                .operation("CREATE")
                .payload(Map.of(
                        "patientId", "LOCAL-PAT-20260818-7777",
                        "vitals", Map.of("pulse", 80)
                ))
                .build();

        // Pass health record first in list, verify sort puts patient first
        SyncPushRequest request = SyncPushRequest.builder()
                .deviceId("device-01")
                .operations(List.of(hrOp, patientOp))
                .build();

        SyncPushResponse response = syncService.processSyncPush(request, healthWorkerUser);

        assertEquals(2, response.getSuccessful().size());
        assertEquals(0, response.getFailed().size());

        SyncResultItem pResult = response.getSuccessful().stream()
                .filter(r -> "PATIENT".equals(r.getEntityType()))
                .findFirst().orElseThrow();
        assertEquals("server-user-new", pResult.getServerId());

        SyncResultItem hrResult = response.getSuccessful().stream()
                .filter(r -> "HEALTH_RECORD".equals(r.getEntityType()))
                .findFirst().orElseThrow();
        assertEquals("SUCCESS", hrResult.getStatus());
        HealthRecord hrEntity = (HealthRecord) hrResult.getSyncedEntity();
        assertEquals("server-user-new", hrEntity.getPatientId());
    }
}
