package com.telemedicine.sync;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.telemedicine.clinical.HealthRecordService;
import com.telemedicine.common.entity.*;
import com.telemedicine.identity.registration.PatientIdGenerator;
import com.telemedicine.security.UserDetailsImpl;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.text.SimpleDateFormat;
import java.util.*;

@Slf4j
@Service
public class SyncService {

    @Autowired
    private SyncProcessedOperationRepository syncProcessedRepo;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private HealthRecordRepository healthRecordRepository;

    @Autowired
    private PatientIdGenerator patientIdGenerator;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ObjectMapper objectMapper = new ObjectMapper();

    /**
     * Process a batch of offline outbox operations idempotently.
     */
    public SyncPushResponse processSyncPush(SyncPushRequest request, UserDetailsImpl actor) {
        SyncPushResponse response = new SyncPushResponse();
        if (request == null || request.getOperations() == null || request.getOperations().isEmpty()) {
            return response;
        }

        // Map to keep track of localId -> serverId within this sync batch
        Map<String, String> localToServerUserIds = new HashMap<>();
        Map<String, String> localToServerPatientIds = new HashMap<>();

        // 1. Sort operations: PATIENT first, then HEALTH_RECORD, then others
        List<SyncOperationDto> sortedOps = new ArrayList<>(request.getOperations());
        sortedOps.sort((a, b) -> {
            int priorityA = getEntityPriority(a.getEntityType());
            int priorityB = getEntityPriority(b.getEntityType());
            return Integer.compare(priorityA, priorityB);
        });

        for (SyncOperationDto op : sortedOps) {
            try {
                // Idempotency check: has this operationId already been processed?
                if (op.getOperationId() != null && !op.getOperationId().isBlank()) {
                    Optional<SyncProcessedOperation> existing = syncProcessedRepo.findById(op.getOperationId());
                    if (existing.isPresent()) {
                        SyncProcessedOperation prev = existing.get();
                        log.info("Operation {} already processed. Returning cached result.", op.getOperationId());
                        SyncResultItem resultItem = SyncResultItem.builder()
                                .operationId(op.getOperationId())
                                .entityType(op.getEntityType())
                                .operation(op.getOperation())
                                .localId(prev.getLocalEntityId())
                                .serverId(prev.getServerEntityId())
                                .patientId(prev.getServerPatientId())
                                .serverPatientId(prev.getServerPatientId())
                                .status(prev.getStatus())
                                .message(prev.getMessage() != null ? prev.getMessage() : "Already processed (idempotent)")
                                .build();

                        if ("SUCCESS".equals(prev.getStatus())) {
                            response.getSuccessful().add(resultItem);
                            if (prev.getLocalEntityId() != null && prev.getServerEntityId() != null) {
                                localToServerUserIds.put(prev.getLocalEntityId(), prev.getServerEntityId());
                            }
                            if (prev.getLocalEntityId() != null && prev.getServerPatientId() != null) {
                                localToServerPatientIds.put(prev.getLocalEntityId(), prev.getServerPatientId());
                            }
                        } else {
                            response.getFailed().add(resultItem);
                        }
                        continue;
                    }
                }

                // Process based on entity type
                SyncResultItem result;
                if ("PATIENT".equalsIgnoreCase(op.getEntityType())) {
                    result = processPatientOperation(op, actor, request.getDeviceId());
                    if ("SUCCESS".equals(result.getStatus())) {
                        if (result.getLocalId() != null && result.getServerId() != null) {
                            localToServerUserIds.put(result.getLocalId(), result.getServerId());
                        }
                        if (result.getLocalId() != null && result.getServerPatientId() != null) {
                            localToServerPatientIds.put(result.getLocalId(), result.getServerPatientId());
                        }
                    }
                } else if ("HEALTH_RECORD".equalsIgnoreCase(op.getEntityType())) {
                    result = processHealthRecordOperation(op, actor, request.getDeviceId(), localToServerUserIds);
                } else {
                    result = SyncResultItem.builder()
                            .operationId(op.getOperationId())
                            .entityType(op.getEntityType())
                            .operation(op.getOperation())
                            .localId(op.getEntityId())
                            .status("FAILED")
                            .message("Unsupported entity type for sync: " + op.getEntityType())
                            .build();
                }

                // Persist processed operation record
                persistProcessedOp(op, result, request.getDeviceId(), actor);

                if ("SUCCESS".equals(result.getStatus())) {
                    response.getSuccessful().add(result);
                } else if ("CONFLICT".equals(result.getStatus())) {
                    response.getConflicts().add(result);
                } else {
                    response.getFailed().add(result);
                }

            } catch (Exception e) {
                log.error("Error processing sync operation {}: {}", op.getOperationId(), e.getMessage(), e);
                SyncResultItem errorItem = SyncResultItem.builder()
                        .operationId(op.getOperationId())
                        .entityType(op.getEntityType())
                        .operation(op.getOperation())
                        .localId(op.getEntityId())
                        .status("FAILED")
                        .message("Internal sync error: " + e.getMessage())
                        .build();

                persistProcessedOp(op, errorItem, request.getDeviceId(), actor);
                response.getFailed().add(errorItem);
            }
        }

        return response;
    }

    private int getEntityPriority(String entityType) {
        if ("PATIENT".equalsIgnoreCase(entityType)) return 1;
        if ("HEALTH_RECORD".equalsIgnoreCase(entityType)) return 2;
        return 3;
    }

    // ── PATIENT OPERATION ──────────────────────────────────────────────────────

    private SyncResultItem processPatientOperation(SyncOperationDto op, UserDetailsImpl actor, String deviceId) {
        Map<String, Object> p = op.getPayload() != null ? op.getPayload() : new HashMap<>();
        String localId = op.getLocalId() != null ? op.getLocalId() : op.getEntityId();

        // 1. Check if this localId was ALREADY mapped in any previous sync
        if (localId != null && !localId.isBlank()) {
            Optional<SyncProcessedOperation> prevLocal = syncProcessedRepo.findByLocalEntityId(localId);
            if (prevLocal.isPresent() && "SUCCESS".equals(prevLocal.get().getStatus()) && prevLocal.get().getServerEntityId() != null) {
                SyncProcessedOperation prev = prevLocal.get();
                log.info("Local patient ID {} already mapped to server ID {}. Reusing existing mapped patient.", localId, prev.getServerEntityId());
                User existingUser = userRepository.findById(prev.getServerEntityId()).orElse(null);
                String servPatId = prev.getServerPatientId();
                if (servPatId == null && existingUser != null) {
                    servPatId = existingUser.getPatientId();
                }
                return SyncResultItem.builder()
                        .operationId(op.getOperationId())
                        .entityType("PATIENT")
                        .operation(op.getOperation())
                        .localId(localId)
                        .serverId(prev.getServerEntityId())
                        .patientId(servPatId)
                        .serverPatientId(servPatId)
                        .status("SUCCESS")
                        .message("Already mapped to server patient")
                        .syncedEntity(existingUser)
                        .build();
            }
        }

        // Extract client-provided permanent patientId (e.g. PAT-7K4M9X2Q)
        String clientPatientId = op.getPatientId();
        if (clientPatientId == null || clientPatientId.isBlank()) {
            if (p.get("patientId") != null && !p.get("patientId").toString().isBlank()) {
                clientPatientId = p.get("patientId").toString().trim();
            }
        }
        if (clientPatientId != null && clientPatientId.startsWith("LOCAL-PAT-")) {
            clientPatientId = null; // Ignore if localId was accidentally passed as patientId
        }

        // 2. Check if permanent patientId already exists in MongoDB
        if (clientPatientId != null && !clientPatientId.isBlank()) {
            Optional<User> byPatId = userRepository.findByPatientId(clientPatientId);
            if (byPatId.isPresent()) {
                User existing = byPatId.get();
                log.info("Patient with patientId {} already exists: {}. Reusing existing server patient.", clientPatientId, existing.getId());
                return SyncResultItem.builder()
                        .operationId(op.getOperationId())
                        .entityType("PATIENT")
                        .operation(op.getOperation())
                        .localId(localId)
                        .serverId(existing.getId())
                        .patientId(existing.getPatientId())
                        .serverPatientId(existing.getPatientId())
                        .status("SUCCESS")
                        .message("Associated with existing patient record")
                        .syncedEntity(existing)
                        .build();
            }
        }

        String fullName = p.get("fullName") != null ? p.get("fullName").toString().trim() : "Unnamed Patient";
        String email = p.get("email") != null ? p.get("email").toString().trim() : null;
        String mobile = p.get("mobile") != null ? p.get("mobile").toString().trim() : null;
        String gender = p.get("gender") != null ? p.get("gender").toString() : null;
        String address = p.get("address") != null ? p.get("address").toString() : null;
        String bloodGroup = p.get("bloodGroup") != null ? p.get("bloodGroup").toString() : null;

        // 3. Check if existing user by email or mobile already exists (never match by name alone)
        User existingUser = null;
        if (email != null && !email.isBlank()) {
            existingUser = userRepository.findByEmail(email).orElse(null);
        }
        if (existingUser == null && mobile != null && !mobile.isBlank()) {
            existingUser = userRepository.findByMobile(mobile).orElse(null);
            if (existingUser == null) {
                String cleanDigits = mobile.replaceAll("[^0-9]", "");
                if (!cleanDigits.isBlank()) {
                    existingUser = userRepository.findByMobile(cleanDigits).orElse(null);
                }
            }
        }

        if (existingUser != null) {
            log.info("Patient with email/mobile already exists: {}. Reusing existing server patient.", existingUser.getId());
            return SyncResultItem.builder()
                    .operationId(op.getOperationId())
                    .entityType("PATIENT")
                    .operation(op.getOperation())
                    .localId(localId)
                    .serverId(existingUser.getId())
                    .patientId(existingUser.getPatientId())
                    .serverPatientId(existingUser.getPatientId())
                    .status("SUCCESS")
                    .message("Associated with existing patient record")
                    .syncedEntity(existingUser)
                    .build();
        }

        // 4. Generate deterministic email if empty (never use random UUID)
        if (email == null || email.isBlank()) {
            String safeIdentifier = (mobile != null && !mobile.isBlank())
                    ? mobile.replaceAll("[^0-9]", "")
                    : (clientPatientId != null ? clientPatientId : (localId != null ? localId.replaceAll("[^a-zA-Z0-9]", "-") : "offline"));
            email = "patient." + safeIdentifier + "@telemed.rural";
        }

        // Generate password if empty
        String rawPassword = p.get("password") != null && !p.get("password").toString().isBlank()
                ? p.get("password").toString()
                : "Patient@123";

        User newUser = new User();
        newUser.setRole(Role.PATIENT);
        newUser.setStatus(UserStatus.APPROVED);
        newUser.setFullName(fullName);
        newUser.setEmail(email);
        newUser.setMobile(mobile);
        newUser.setPassword(passwordEncoder.encode(rawPassword));

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setGender(gender);
        details.setAddress(address);
        details.setBloodGroup(bloodGroup);

        if (p.get("dateOfBirth") != null) {
            try {
                String dobStr = p.get("dateOfBirth").toString();
                Date dob = new SimpleDateFormat("yyyy-MM-dd").parse(dobStr);
                details.setDateOfBirth(dob);
                details.computeAge();
            } catch (Exception ignored) {}
        }
        newUser.setRoleSpecificDetails(details);

        // 5. Assign permanent patientId: preserve client-supplied permanent ID or generate new
        String finalPatientId = clientPatientId;
        if (finalPatientId == null || finalPatientId.isBlank() || userRepository.existsByPatientId(finalPatientId)) {
            finalPatientId = patientIdGenerator.generateUnique();
        }
        newUser.setPatientId(finalPatientId);
        newUser.setCreatedAt(new Date());
        newUser.setUpdatedAt(new Date());

        User savedUser = userRepository.save(newUser);
        savedUser.setPassword(null);

        // Initialize empty baseline health record if none exists
        HealthRecord record = HealthRecord.builder()
                .patientId(savedUser.getId())
                .vitals(HealthRecord.Vitals.builder().bloodGroup(bloodGroup).build())
                .type("GENERAL_CHECKUP")
                .createdAt(new Date())
                .updatedAt(new Date())
                .build();
        healthRecordRepository.save(record);

        return SyncResultItem.builder()
                .operationId(op.getOperationId())
                .entityType("PATIENT")
                .operation(op.getOperation())
                .localId(localId)
                .serverId(savedUser.getId())
                .patientId(savedUser.getPatientId())
                .serverPatientId(savedUser.getPatientId())
                .status("SUCCESS")
                .message("Patient synced and registered successfully")
                .syncedEntity(savedUser)
                .build();
    }

    // ── HEALTH RECORD OPERATION ────────────────────────────────────────────────

    private SyncResultItem processHealthRecordOperation(
            SyncOperationDto op,
            UserDetailsImpl actor,
            String deviceId,
            Map<String, String> localToServerUserIds) {

        Map<String, Object> p = op.getPayload() != null ? op.getPayload() : new HashMap<>();
        String rawPatientId = p.get("patientId") != null ? p.get("patientId").toString() : op.getEntityId();

        if (rawPatientId == null || rawPatientId.isBlank()) {
            return SyncResultItem.builder()
                    .operationId(op.getOperationId())
                    .entityType("HEALTH_RECORD")
                    .operation(op.getOperation())
                    .localId(op.getEntityId())
                    .status("FAILED")
                    .message("Missing patientId in health record payload")
                    .build();
        }

        // Resolve real server patient userId
        String resolvedPatientId = resolveServerUserId(rawPatientId, localToServerUserIds);
        if (resolvedPatientId == null) {
            return SyncResultItem.builder()
                    .operationId(op.getOperationId())
                    .entityType("HEALTH_RECORD")
                    .operation(op.getOperation())
                    .localId(op.getEntityId())
                    .status("FAILED")
                    .message("Could not resolve patient: " + rawPatientId)
                    .build();
        }

        // Find existing health record or create new
        List<HealthRecord> existingList = healthRecordRepository.findByPatientIdOrderByCreatedAtDesc(resolvedPatientId);
        HealthRecord record = existingList.stream()
                .filter(r -> "GENERAL_CHECKUP".equals(r.getType()) || r.getType() == null)
                .findFirst()
                .orElse(null);

        if (record == null) {
            record = HealthRecord.builder()
                    .patientId(resolvedPatientId)
                    .type("GENERAL_CHECKUP")
                    .vitals(new HealthRecord.Vitals())
                    .createdAt(new Date())
                    .build();
        }

        // Deterministic partial update of fields
        applyPartialMerge(record, p);
        deriveBmi(record);
        record.setUpdatedAt(new Date());

        HealthRecord savedRecord = healthRecordRepository.save(record);

        return SyncResultItem.builder()
                .operationId(op.getOperationId())
                .entityType("HEALTH_RECORD")
                .operation(op.getOperation())
                .localId(op.getEntityId())
                .serverId(savedRecord.getId())
                .status("SUCCESS")
                .message("Health record synced successfully")
                .syncedEntity(savedRecord)
                .build();
    }

    private String resolveServerUserId(String rawId, Map<String, String> localToServerUserIds) {
        if (localToServerUserIds.containsKey(rawId)) {
            return localToServerUserIds.get(rawId);
        }

        // Check if rawId matches an operation in SyncProcessedOperation
        Optional<SyncProcessedOperation> prevOp = syncProcessedRepo.findByLocalEntityId(rawId);
        if (prevOp.isPresent() && prevOp.get().getServerEntityId() != null) {
            return prevOp.get().getServerEntityId();
        }

        // Check if rawId is already a valid MongoDB User ID or PAT-XXXXXXXX
        Optional<User> userById = userRepository.findById(rawId);
        if (userById.isPresent()) return userById.get().getId();

        Optional<User> userByPatientId = userRepository.findByPatientId(rawId);
        if (userByPatientId.isPresent()) return userByPatientId.get().getId();

        return null;
    }

    @SuppressWarnings("unchecked")
    private void applyPartialMerge(HealthRecord existing, Map<String, Object> payload) {
        // Vitals partial merge
        if (payload.containsKey("vitals") && payload.get("vitals") instanceof Map) {
            Map<String, Object> vMap = (Map<String, Object>) payload.get("vitals");
            HealthRecord.Vitals v = existing.getVitals() != null ? existing.getVitals() : new HealthRecord.Vitals();

            if (vMap.get("height") != null) v.setHeight(toDouble(vMap.get("height")));
            if (vMap.get("weight") != null) v.setWeight(toDouble(vMap.get("weight")));
            if (vMap.get("bloodGroup") != null) v.setBloodGroup(vMap.get("bloodGroup").toString());
            if (vMap.get("bloodPressure") != null) v.setBloodPressure(vMap.get("bloodPressure").toString());
            if (vMap.get("pulse") != null) v.setPulse(toInteger(vMap.get("pulse")));
            if (vMap.get("sugar") != null) v.setSugar(toDouble(vMap.get("sugar")));
            if (vMap.get("oxygenSaturation") != null) v.setOxygenSaturation(toDouble(vMap.get("oxygenSaturation")));
            if (vMap.get("temperature") != null) v.setTemperature(toDouble(vMap.get("temperature")));

            existing.setVitals(v);
        }

        if (payload.containsKey("medicalConditions") && payload.get("medicalConditions") instanceof List) {
            existing.setMedicalConditions((List<String>) payload.get("medicalConditions"));
        }
        if (payload.containsKey("allergies") && payload.get("allergies") instanceof List) {
            existing.setAllergies((List<String>) payload.get("allergies"));
        }
        if (payload.containsKey("symptoms") && payload.get("symptoms") instanceof List) {
            existing.setSymptoms((List<String>) payload.get("symptoms"));
        }

        if (payload.get("smoking") != null) existing.setSmoking(payload.get("smoking").toString());
        if (payload.get("alcohol") != null) existing.setAlcohol(payload.get("alcohol").toString());
        if (payload.get("exercise") != null) existing.setExercise(payload.get("exercise").toString());
        if (payload.get("diet") != null) existing.setDiet(payload.get("diet").toString());
        if (payload.get("sleep") != null) existing.setSleep(payload.get("sleep").toString());

        if (payload.get("primaryDiagnosis") != null) existing.setPrimaryDiagnosis(payload.get("primaryDiagnosis").toString());
        if (payload.get("secondaryDiagnosis") != null) existing.setSecondaryDiagnosis(payload.get("secondaryDiagnosis").toString());
        if (payload.get("severity") != null) existing.setSeverity(payload.get("severity").toString());
        if (payload.get("clinicalNotes") != null) existing.setClinicalNotes(payload.get("clinicalNotes").toString());
        if (payload.get("followUpRemarks") != null) existing.setFollowUpRemarks(payload.get("followUpRemarks").toString());
        if (payload.get("doctorInstructions") != null) existing.setDoctorInstructions(payload.get("doctorInstructions").toString());
    }

    private void deriveBmi(HealthRecord record) {
        HealthRecord.Vitals vitals = record.getVitals();
        if (vitals == null) return;
        if (vitals.getHeight() != null && vitals.getWeight() != null && vitals.getHeight() > 0) {
            double heightM = vitals.getHeight() / 100.0;
            vitals.setBmi(Math.round((vitals.getWeight() / (heightM * heightM)) * 10.0) / 10.0);
        }
    }

    private Double toDouble(Object val) {
        if (val == null) return null;
        if (val instanceof Number) return ((Number) val).doubleValue();
        try { return Double.parseDouble(val.toString()); } catch (Exception e) { return null; }
    }

    private Integer toInteger(Object val) {
        if (val == null) return null;
        if (val instanceof Number) return ((Number) val).intValue();
        try { return Integer.parseInt(val.toString()); } catch (Exception e) { return null; }
    }

    private void persistProcessedOp(SyncOperationDto op, SyncResultItem result, String deviceId, UserDetailsImpl actor) {
        if (op.getOperationId() == null || op.getOperationId().isBlank()) return;

        SyncProcessedOperation processed = SyncProcessedOperation.builder()
                .operationId(op.getOperationId())
                .deviceId(deviceId)
                .entityType(op.getEntityType())
                .operation(op.getOperation())
                .localEntityId(result.getLocalId())
                .serverEntityId(result.getServerId())
                .serverPatientId(result.getServerPatientId())
                .createdBy(actor != null ? actor.getId() : op.getCreatedBy())
                .createdByRole(actor != null && actor.getAuthorities() != null ? actor.getAuthorities().toString() : op.getCreatedByRole())
                .status(result.getStatus())
                .message(result.getMessage())
                .processedAt(new Date())
                .build();

        syncProcessedRepo.save(processed);
    }
}
