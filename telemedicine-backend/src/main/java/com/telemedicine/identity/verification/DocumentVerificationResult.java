package com.telemedicine.identity.verification;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * Detailed verification result from the multi-stage pipeline.
 * Stored in MongoDB as an embedded document on the User.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DocumentVerificationResult {

    /** Overall classification: VERIFIED | REVIEW_REQUIRED | REJECTED */
    private String status;

    /** 0-100 weighted overall score */
    private double overallScore;

    // ── Individual component scores (0-100) ─────────────────────────────

    /** OCR text-match accuracy score */
    private double ocrScore;

    /** Whether an official seal was detected */
    private boolean sealDetected;

    /** Whether an authorized signature was detected */
    private boolean signatureDetected;

    /** Whether an institutional logo was detected */
    private boolean logoDetected;

    /** Image quality score (0-100, derived from sharpness & contrast) */
    private double documentQualityScore;

    // ── Diagnostics ──────────────────────────────────────────────────────

    /** The raw text extracted from the document */
    private String extractedText;

    /** Details of which fields matched the OCR text (Key: field name, Value: true/false) */
    private java.util.Map<String, Boolean> fieldMatchResults;

    /** Fields that were expected but not found or mismatched */
    private java.util.List<String> mismatchedFields;

    /** Mandatory fields that were missing/mismatched (used for strict gating) */
    private java.util.List<String> missingFields;

    /** Human-readable remarks for admin review */
    private String reviewRemarks;

    /** Timestamp when verification was performed */
    private java.util.Date verifiedAt;
}
