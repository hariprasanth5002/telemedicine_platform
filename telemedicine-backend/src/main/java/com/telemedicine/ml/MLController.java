package com.telemedicine.ml;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.ml.dto.CDSSResponse;
import com.telemedicine.ml.dto.MLPredictionRequest;
import com.telemedicine.ml.entity.MLPrediction;
import com.telemedicine.ml.service.MLCDSSService;
import com.telemedicine.ml.service.MLServiceClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST controller exposing CDSS (Clinical Decision Support System) endpoints.
 *
 * All endpoints require authentication. Doctors and admins may trigger
 * assessments. Patients may only view their own prediction history.
 */
@Slf4j
@RestController
@RequestMapping("/api/ml")
@RequiredArgsConstructor
public class MLController {

    private final MLCDSSService cdssService;
    private final MLServiceClient mlServiceClient;
    private final com.telemedicine.ml.service.PatientContextService patientContextService;
    private final com.telemedicine.ml.service.ModelReadinessService modelReadinessService;
    private final com.telemedicine.ml.service.MissingFeatureStrategyService missingFeatureStrategyService;

    /**
     * Run a full CDSS assessment (triage + prediction + persist).
     *
     * POST /api/ml/assess
     * Body: { "disease": "diabetes", "features": { ... }, "includeExplanation": false }
     * Params: patientId, requestedBy (optional), symptoms (optional)
     */
    @PostMapping("/assess")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER')")
    public ResponseEntity<ApiResponse<CDSSResponse>> assess(
            @RequestBody MLPredictionRequest request,
            @RequestParam String patientId,
            @RequestParam(required = false) String requestedBy,
            @RequestParam(required = false, defaultValue = "") String symptoms) {

        log.info("CDSS assessment requested for patient={} disease={}", patientId, request.getDisease());
        CDSSResponse response = cdssService.assess(request, patientId, requestedBy, symptoms);

        return ResponseEntity.ok(ApiResponse.<CDSSResponse>builder()
                .success(true)
                .message("Assessment complete")
                .data(response)
                .build());
    }

    /**
     * Get full ML prediction history for a patient.
     *
     * GET /api/ml/history/{patientId}
     */
    @GetMapping("/history/{patientId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER') or #patientId == authentication.principal.id")
    public ResponseEntity<ApiResponse<List<MLPrediction>>> getHistory(
            @PathVariable String patientId,
            @RequestParam(required = false) String disease) {

        List<MLPrediction> history = (disease != null && !disease.isBlank())
                ? cdssService.getPatientHistoryByDisease(patientId, disease)
                : cdssService.getPatientHistory(patientId);

        return ResponseEntity.ok(ApiResponse.<List<MLPrediction>>builder()
                .success(true)
                .message("Prediction history retrieved")
                .data(history)
                .build());
    }

    /**
     * Health check — verify the Python ML service is reachable.
     *
     * GET /api/ml/health
     */
    @GetMapping("/health")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> mlHealth() {
        boolean healthy = mlServiceClient.isHealthy();
        return ResponseEntity.ok(ApiResponse.<Map<String, Object>>builder()
                .success(healthy)
                .message(healthy ? "ML service is reachable" : "ML service is unreachable")
                .data(Map.of("mlServiceHealthy", healthy))
                .build());
    }

    /**
     * Quick triage check without running a full prediction.
     *
     * POST /api/ml/triage?symptoms=...
     */
    @PostMapping("/triage")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER', 'PATIENT')")
    public ResponseEntity<ApiResponse<?>> triage(
            @RequestParam String symptoms) {
        var result = mlServiceClient.triage(symptoms);
        return ResponseEntity.ok(ApiResponse.builder()
                .success(true)
                .message(result.isEmergency() ? "EMERGENCY DETECTED" : "Non-emergency")
                .data(result)
                .build());
    }

    /**
     * TEST ONLY: Send a exact Diabetes request to Python ML Service.
     */
    @PostMapping("/test/diabetes")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER', 'PATIENT')")
    public ResponseEntity<com.telemedicine.ml.dto.MLPythonResponse> testDiabetes(
            @RequestBody com.telemedicine.ml.dto.DiabetesMLRequest request) {
        return ResponseEntity.ok(mlServiceClient.predictDiabetes(request));
    }

    /**
     * TEST ONLY: Send an exact Heart request to Python ML Service.
     */
    @PostMapping("/test/heart")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER', 'PATIENT')")
    public ResponseEntity<com.telemedicine.ml.dto.MLPythonResponse> testHeart(
            @RequestBody com.telemedicine.ml.dto.HeartMLRequest request) {
        return ResponseEntity.ok(mlServiceClient.predictHeart(request));
    }

    /**
     * TEST ONLY: Send an exact CKD request to Python ML Service.
     */
    @PostMapping("/test/ckd")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER', 'PATIENT')")
    public ResponseEntity<com.telemedicine.ml.dto.MLPythonResponse> testCkd(
            @RequestBody com.telemedicine.ml.dto.CkdMLRequest request) {
        return ResponseEntity.ok(mlServiceClient.predictCkd(request));
    }

    /**
     * TEST/DEV ONLY: Build patient context and evaluate ML feature availability.
     *
     * POST /api/ml/context/{patientId}
     */
    @PostMapping("/context/{patientId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER') or #patientId == authentication.principal.id")
    public ResponseEntity<com.telemedicine.ml.dto.PatientContextResponse> getPatientContext(
            @PathVariable String patientId,
            @RequestBody com.telemedicine.ml.dto.ContextQueryRequest request) {
        String query = request != null ? request.getQuery() : null;
        return ResponseEntity.ok(patientContextService.buildPatientContext(patientId, query));
    }

    /**
     * TEST/DEV ONLY: Evaluate model readiness for a patient.
     *
     * POST /api/ml/readiness/{patientId}
     */
    @PostMapping("/readiness/{patientId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER') or #patientId == authentication.principal.id")
    public ResponseEntity<com.telemedicine.ml.dto.ModelReadinessResponse> getModelReadiness(
            @PathVariable String patientId,
            @RequestBody com.telemedicine.ml.dto.ContextQueryRequest request) {
        String query = request != null ? request.getQuery() : null;
        return ResponseEntity.ok(modelReadinessService.evaluateReadiness(patientId, query));
    }

    /**
     * TEST/DEV ONLY: Classify missing features by acquisition strategy.
     *
     * POST /api/ml/missing-data/{patientId}
     */
    @PostMapping("/missing-data/{patientId}")
    @PreAuthorize("hasAnyRole('DOCTOR', 'ADMIN', 'HEALTH_WORKER') or #patientId == authentication.principal.id")
    public ResponseEntity<com.telemedicine.ml.dto.MissingDataStrategyResponse> getMissingDataStrategy(
            @PathVariable String patientId,
            @RequestBody com.telemedicine.ml.dto.ContextQueryRequest request) {
        String query = request != null ? request.getQuery() : null;
        return ResponseEntity.ok(missingFeatureStrategyService.buildStrategy(patientId, query));
    }
}
