package com.telemedicine.ai.service;

import com.telemedicine.ai.context.ClinicalContextBuilder;
import com.telemedicine.ai.dto.ChatRequest;
import com.telemedicine.ai.dto.ChatResponse;
import com.telemedicine.ai.provider.AiProvider;
import com.telemedicine.ai.router.AiIntentRouter;
import com.telemedicine.ai.router.AiIntentRouter.IntentCategory;
import com.telemedicine.ai.router.AiIntentRouter.RoutingResult;
import com.telemedicine.common.entity.*;
import com.telemedicine.ml.dto.MLPredictionResult;
import com.telemedicine.ml.dto.PatientContextResponse;
import com.telemedicine.ml.service.*;
import com.telemedicine.security.AppointmentSecurityService;
import com.telemedicine.security.UserDetailsImpl;
import com.telemedicine.security.VisitAccessControlService;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

@Slf4j
@Service
public class AiService {

    public static final String SYSTEM_PROMPT = """
            You are the AI Medical Assistant of the TeleMed Rural Healthcare platform.
            
            Strict Guidelines:
            1. Keep responses concise, clear, and demonstration-ready (maximum 3-5 short sentences).
            2. For general medical questions, provide a brief, accurate 3-4 sentence explanation.
            3. For ML risk assessments, strictly use this format:
               "[Disease] Risk: [Probability]% ([Risk Level])
               
               [1-2 sentences explaining that this is an automated screening estimate based on recorded data, not a medical diagnosis. Recommend discussing with a doctor.]"
            4. Never calculate, invent, or override the ML probability or prediction. Use the exact ML values provided.
            5. If ML is unavailable due to missing data, state: "Automated risk assessment is unavailable because required clinical data is missing."
            6. Never output raw database JSON, entity strings, or internal IDs.
            7. Do not generate large tables, lengthy lifestyle essays, or repeat full medical records.
            """;

    @Autowired
    private AiProvider aiProvider;

    @Autowired
    private AiIntentRouter intentRouter;

    @Autowired
    private ClinicalContextBuilder contextBuilder;

    @Autowired
    private PatientContextService patientContextService;

    @Autowired
    private HeartDiseasePredictionService heartDiseasePredictionService;

    @Autowired
    private DiabetesPredictionService diabetesPredictionService;

    @Autowired
    private CKDPredictionService ckdPredictionService;

    @Autowired
    private AppointmentSecurityService appointmentSecurityService;

    @Autowired
    private VisitAccessControlService visitAccessControlService;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private HealthWorkerVisitRepository healthWorkerVisitRepository;

    @Autowired
    private UserRepository userRepository;

    public ChatResponse processChat(ChatRequest request) {
        if (request == null || (request.getMessage() == null && request.getCollectedData() == null)) {
            return buildErrorResponse("Please provide a question or health concern.");
        }

        String userMessage = request.getMessage() != null ? request.getMessage().trim() : "";
        log.info("[AI] Query: {}", userMessage);

        // 1. Resolve authenticated user & role
        UserDetailsImpl userDetails = getAuthenticatedUser();
        String authority = userDetails.getAuthorities().iterator().next().getAuthority();
        String userId = userDetails.getId();

        // 2. Resolve patient ID for medical records
        String selectedPatientId = request.getSelectedPatientId();
        String patientIdForContext = null;

        if ("ROLE_PATIENT".equals(authority)) {
            patientIdForContext = userId;
        } else if (selectedPatientId != null && !selectedPatientId.isBlank()) {
            if ("ROLE_DOCTOR".equals(authority) && !appointmentSecurityService.canViewPatient(userId, selectedPatientId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to access this patient's records.");
            }
            if ("ROLE_HEALTH_WORKER".equals(authority) && !visitAccessControlService.canViewPatient(userId, selectedPatientId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You are not authorized to access this patient's records.");
            }
            patientIdForContext = selectedPatientId;
        }

        // 3. Deterministic Intent Routing
        RoutingResult routing = intentRouter.route(userMessage, patientIdForContext != null, request.getTargetModel());
        IntentCategory category = routing.getCategory();

        log.info("[AI ROUTER] detected_intent={}", category);
        log.info("[AI ROUTER] patient_id={}", patientIdForContext != null ? patientIdForContext : "NONE");

        // ── 1. EMERGENCY FAST-PATH (Only acute distress) ─────────────────────
        if (routing.isEmergency()) {
            String emergencyReply = "Severe chest pain or acute distress can be a medical emergency. Please seek immediate emergency medical care or contact local emergency services now.";
            log.info("[AI] Final Response (EMERGENCY): {}", emergencyReply);
            return ChatResponse.builder()
                    .reply(emergencyReply)
                    .provider(aiProvider.getProviderName())
                    .timestamp(Instant.now().toString())
                    .build();
        }

        // ── 2. NON_MEDICAL ────────────────────────────────────────────────────
        if (category == IntentCategory.NON_MEDICAL) {
            String nonMedReply = "I am the TeleMed AI Medical Assistant, dedicated exclusively to healthcare guidance, clinical risk support, and appointment inquiries. How can I help with your health today?";
            return ChatResponse.builder()
                    .reply(nonMedReply)
                    .provider(aiProvider.getProviderName())
                    .timestamp(Instant.now().toString())
                    .build();
        }

        // ── 3. SCHEDULE_QUERY ────────────────────────────────────────────────
        if (category == IntentCategory.SCHEDULE_QUERY) {
            return handleAppointmentOperation(userMessage, userDetails, authority, userId);
        }

        // ── 4. PATIENT_RECORD_QUERY (Direct lookup: blood sugar, pulse, BP, etc. NO ML) ──
        if (category == IntentCategory.PATIENT_RECORD_QUERY) {
            Map<String, Object> patientContext = getPatientContext(patientIdForContext, userMessage);
            String reply = handleMedicalRecordQuery(userMessage, patientContext, authority);
            log.info("[AI] Final Response (RECORD_QUERY): {}", reply);
            return ChatResponse.builder()
                    .reply(reply)
                    .provider(aiProvider.getProviderName())
                    .timestamp(Instant.now().toString())
                    .build();
        }

        // ── 5. LIFESTYLE_WELLNESS ────────────────────────────────────────────
        if (category == IntentCategory.LIFESTYLE_WELLNESS) {
            Map<String, Object> patientContext = getPatientContext(patientIdForContext, userMessage);
            String prompt = SYSTEM_PROMPT + "\n\nPatient Context: " + patientContext + "\n\nUser Question: \"" + userMessage + "\"\n\nProvide practical, concise lifestyle and dietary recommendations.";
            String reply;
            try {
                reply = aiProvider.generateResponse(userMessage, prompt);
            } catch (Exception e) {
                reply = "Maintaining a balanced diet, regular moderate exercise, and adequate sleep are foundational for overall wellness. Please consult with your healthcare provider for personalized recommendations.";
            }
            return ChatResponse.builder()
                    .reply(reply)
                    .provider(aiProvider.getProviderName())
                    .timestamp(Instant.now().toString())
                    .build();
        }

        // ── 6. GENERAL_HEALTH_QUESTION (LLM only when no disease model requested) ──
        if (category == IntentCategory.GENERAL_HEALTH_QUESTION && patientIdForContext == null) {
            String prompt = SYSTEM_PROMPT + "\n\nUser Query: \"" + userMessage + "\"\n\nProvide a concise 3-4 sentence medical explanation.";
            String reply;
            try {
                reply = aiProvider.generateResponse(userMessage, prompt);
            } catch (Exception e) {
                reply = "I am currently unable to reach the AI service. " + e.getMessage();
            }
            return ChatResponse.builder()
                    .reply(reply)
                    .provider(aiProvider.getProviderName())
                    .timestamp(Instant.now().toString())
                    .build();
        }

        // ── 7. DISEASE RISK INTENTS (HEART_RISK / DIABETES_RISK / CKD_RISK) ──
        Map<String, Object> patientContext = getPatientContext(patientIdForContext, userMessage);
        List<MLPredictionResult> mlResults = new ArrayList<>();

        if (category == IntentCategory.HEART_RISK || routing.getDetectedDiseases().contains("heart")) {
            mlResults.add(heartDiseasePredictionService.assess(patientContext, userMessage));
        }
        if (category == IntentCategory.DIABETES_RISK || routing.getDetectedDiseases().contains("diabetes")) {
            mlResults.add(diabetesPredictionService.assess(patientContext, userMessage));
        }
        if (category == IntentCategory.CKD_RISK || routing.getDetectedDiseases().contains("ckd")) {
            mlResults.add(ckdPredictionService.assess(patientContext, userMessage));
        }

        log.info("[AI] generating_explanation_from_ml_result");

        String clinicalContext = contextBuilder.buildContext(patientContext, mlResults, userMessage, routing.isEmergency());
        String fullSystemPrompt = SYSTEM_PROMPT + "\n\n" + clinicalContext;

        String finalReply;
        try {
            finalReply = aiProvider.generateResponse(userMessage, fullSystemPrompt);
            log.info("[AI] Final Response: SUCCESS");
        } catch (Exception e) {
            log.error("[AI] Provider call failed ({}), using structured ML fallback", e.getMessage());
            finalReply = buildNaturalLanguageFallback(userMessage, patientContext, mlResults);
        }

        return ChatResponse.builder()
                .reply(finalReply)
                .provider(aiProvider.getProviderName())
                .timestamp(Instant.now().toString())
                .build();
    }

    private Map<String, Object> getPatientContext(String patientId, String query) {
        if (patientId == null) return Collections.emptyMap();
        try {
            PatientContextResponse resp = patientContextService.buildPatientContext(patientId, query);
            return resp.getContext() != null ? resp.getContext() : Collections.emptyMap();
        } catch (Exception e) {
            log.warn("Could not retrieve patient context: {}", e.getMessage());
            return Collections.emptyMap();
        }
    }

    private String handleMedicalRecordQuery(String userMessage, Map<String, Object> ctx, String authority) {
        String lower = userMessage.toLowerCase();
        boolean isDoctor = "ROLE_DOCTOR".equals(authority) || "ROLE_HEALTH_WORKER".equals(authority);

        // Pulse lookup
        if (lower.contains("pulse") || lower.contains("heart rate")) {
            Object pulse = ctx != null ? ctx.get("pulse") : null;
            if (pulse != null) {
                return isDoctor
                        ? "This patient's latest recorded pulse is " + pulse + " bpm."
                        : "Your latest recorded pulse is " + pulse + " bpm.";
            } else {
                return isDoctor
                        ? "There is no pulse reading recorded in this patient's profile."
                        : "There is currently no pulse measurement recorded in your medical profile.";
            }
        }

        // Blood Sugar lookup
        if (lower.contains("sugar") || lower.contains("glucose")) {
            Object sugar = ctx != null ? ctx.get("sugar") : null;
            if (sugar != null) {
                return isDoctor
                        ? "This patient's latest recorded blood glucose level is " + sugar + " mg/dL."
                        : "Your latest recorded blood sugar is " + sugar + " mg/dL. If this was a fasting measurement, discuss the result with your healthcare provider.";
            } else {
                return isDoctor
                        ? "There is no blood glucose reading recorded in this patient's profile."
                        : "There is currently no blood glucose level recorded in your medical profile.";
            }
        }

        // Blood Pressure lookup
        if (lower.contains("bp") || lower.contains("blood pressure")) {
            Object bp = ctx != null ? ctx.get("bloodPressure") : null;
            if (bp != null) {
                return isDoctor
                        ? "This patient's latest recorded blood pressure is " + bp + " mmHg."
                        : "Your latest recorded blood pressure is " + bp + " mmHg. Continue to monitor your blood pressure regularly.";
            } else {
                return isDoctor
                        ? "There is no blood pressure reading recorded in this patient's profile."
                        : "There is no blood pressure reading recorded in your medical profile.";
            }
        }

        // Prescription lookup
        if (lower.contains("prescription")) {
            Object p = ctx != null ? ctx.get("prescriptions") : null;
            if (p != null) {
                return "Latest prescriptions on file: " + p.toString();
            } else {
                return "No active prescriptions are currently recorded.";
            }
        }

        // Generic lookup with Groq
        String prompt = SYSTEM_PROMPT + "\n\nPatient Clinical Data: " + ctx + "\n\nUser Question: \"" + userMessage + "\"\n\nProvide a concise 1-2 sentence response summarizing only the requested record without dumping JSON or other fields.";
        try {
            return aiProvider.generateResponse(userMessage, prompt);
        } catch (Exception e) {
            return "Unable to retrieve the requested record at this time.";
        }
    }

    private ChatResponse handleAppointmentOperation(String userMessage, UserDetailsImpl userDetails, String authority, String userId) {
        StringBuilder sb = new StringBuilder();
        LocalDate today = LocalDate.now();

        if ("ROLE_DOCTOR".equals(authority)) {
            List<Appointment> todayAppts = appointmentRepository.findByDoctorIdAndScheduledDate(userId, today);
            if (todayAppts.isEmpty()) {
                sb.append("You have no appointments scheduled for today (").append(today).append(").");
            } else {
                sb.append("You have ").append(todayAppts.size()).append(" appointment(s) scheduled for today:\n");
                for (int i = 0; i < todayAppts.size(); i++) {
                    Appointment a = todayAppts.get(i);
                    String pName = getPatientDisplayName(a.getPatientId());
                    sb.append(String.format("%d. %s — %s (%s)\n", i + 1, pName, a.getScheduledTime() != null ? a.getScheduledTime() : "TBD", a.getConsultationType()));
                }
            }
        } else if ("ROLE_HEALTH_WORKER".equals(authority)) {
            List<HealthWorkerVisit> todayVisits = healthWorkerVisitRepository.findByHealthWorkerIdAndScheduledDateOrderByScheduledTimeAsc(userId, today);
            if (todayVisits.isEmpty()) {
                sb.append("You have no home visits scheduled for today (").append(today).append(").");
            } else {
                sb.append("You have ").append(todayVisits.size()).append(" home visit(s) scheduled for today:\n");
                for (int i = 0; i < todayVisits.size(); i++) {
                    HealthWorkerVisit v = todayVisits.get(i);
                    String pName = getPatientDisplayName(v.getPatientId());
                    sb.append(String.format("%d. %s at %s (%s)\n", i + 1, pName, v.getScheduledTime() != null ? v.getScheduledTime() : "TBD", v.getVisitType()));
                }
            }
        } else {
            List<Appointment> appts = appointmentRepository.findByPatientIdOrderByCreatedAtDesc(userId);
            boolean hasAny = false;
            sb.append("Upcoming appointments:\n");
            for (Appointment a : appts) {
                if ("CONFIRMED".equals(a.getStatus()) || "SCHEDULED".equals(a.getStatus())) {
                    hasAny = true;
                    sb.append(String.format("• Doctor Consultation on %s at %s (%s)\n", a.getScheduledDate(), a.getScheduledTime() != null ? a.getScheduledTime() : "TBD", a.getConsultationType()));
                }
            }
            if (!hasAny) {
                sb.setLength(0);
                sb.append("You currently have no upcoming appointments scheduled.");
            }
        }

        String reply = sb.toString();
        log.info("[AI] Final Response: {}", reply);
        return ChatResponse.builder()
                .reply(reply)
                .provider(aiProvider.getProviderName())
                .timestamp(Instant.now().toString())
                .build();
    }

    private String buildNaturalLanguageFallback(String query, Map<String, Object> ctx, List<MLPredictionResult> mlResults) {
        if (!mlResults.isEmpty()) {
            StringBuilder sb = new StringBuilder();
            for (MLPredictionResult r : mlResults) {
                if (r.isExecuted()) {
                    sb.append(String.format("%s Risk: %.0f%% (%s)\n\nBased on the available clinical data, the model estimates a %s %s risk. This is an automated screening estimate based on recorded data, not a medical diagnosis. Please discuss these results with your doctor.",
                            r.getDisease(), r.getProbability(), r.getRisk(), r.getRisk().toLowerCase(), r.getDisease().toLowerCase()));
                } else {
                    sb.append(String.format("%s Risk: Unavailable\n\nAutomated risk assessment is unavailable because required clinical data is missing.", r.getDisease()));
                }
            }
            return sb.toString();
        }
        return "Your medical profile has been reviewed. Please consult with your healthcare provider for clinical guidance.";
    }

    private String getPatientDisplayName(String patientId) {
        if (patientId == null) return "Unknown Patient";
        return userRepository.findById(patientId)
                .map(u -> u.getFullName() + (u.getPatientId() != null ? " (" + u.getPatientId() + ")" : ""))
                .orElse("Patient (" + patientId.substring(0, Math.min(6, patientId.length())) + ")");
    }

    private UserDetailsImpl getAuthenticatedUser() {
        Object principal = SecurityContextHolder.getContext().getAuthentication().getPrincipal();
        if (principal instanceof UserDetailsImpl userDetails) {
            return userDetails;
        }
        throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not authenticated.");
    }

    private ChatResponse buildErrorResponse(String message) {
        return ChatResponse.builder()
                .reply(message)
                .provider(aiProvider != null ? aiProvider.getProviderName() : "System")
                .timestamp(Instant.now().toString())
                .build();
    }
}
