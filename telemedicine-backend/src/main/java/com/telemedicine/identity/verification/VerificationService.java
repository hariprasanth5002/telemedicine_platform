package com.telemedicine.identity.verification;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import net.sourceforge.tess4j.Tesseract;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Date;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.ArrayList;

/**
 * Multi-stage document verification pipeline.
 *
 * Stage 1 — OCR / Text Extraction  : extract text from PDF (direct + OCR fallback)
 * Stage 2 — Field Matching          : check that the provided fields appear in text
 * Stage 3 — Seal Detection          : image-based analysis for circular/oval stamp patterns
 * Stage 4 — Signature Detection     : detect cursive ink trace region below main body text
 * Stage 5 — Logo Detection          : detect a high-contrast emblem/letterhead region
 * Stage 6 — Quality Assessment      : sharpness (Laplacian variance) + contrast analysis
 * Stage 7 — Strict Status Gating    : classify as VERIFIED / REVIEW_REQUIRED / REJECTED based on mandatory field matches
 */
@Service
public class VerificationService {

    // ── Weights (must sum to 100) ────────────────────────────────────────────
    private static final double W_OCR       = 40.0;
    private static final double W_SEAL      = 20.0;
    private static final double W_SIGNATURE = 20.0;
    private static final double W_LOGO      = 10.0;
    private static final double W_QUALITY   = 10.0;

    // ── Tesseract data paths ─────────────────────────────────────────────────
    private static final String[] TESSERACT_PATHS = {
        "C:\\Program Files\\Tesseract-OCR\\tessdata",
        "C:\\Program Files (x86)\\Tesseract-OCR\\tessdata",
        "/usr/share/tesseract-ocr/4.00/tessdata",
        "/usr/share/tessdata"
    };

    // ═══════════════════════════════════════════════════════════════════════════
    // PUBLIC API
    // ═══════════════════════════════════════════════════════════════════════════

    /**
     * Run the full verification pipeline on the uploaded document.
     *
     * @param file            the uploaded PDF certificate / government ID
     * @param mandatoryFields key-value pairs of fields that MUST match
     * @param optionalFields  key-value pairs of fields that are nice to match
     * @return                a rich {@link DocumentVerificationResult}
     */
    public DocumentVerificationResult verify(MultipartFile file, Map<String, String> mandatoryFields, Map<String, String> optionalFields) {
        DocumentVerificationResult.DocumentVerificationResultBuilder result =
                DocumentVerificationResult.builder()
                        .verifiedAt(new Date());

        if (file == null || file.isEmpty()) {
            return result
                    .status("REJECTED")
                    .overallScore(0)
                    .ocrScore(0.0)
                    .sealDetected(false)
                    .signatureDetected(false)
                    .logoDetected(false)
                    .documentQualityScore(0.0)
                    .fieldMatchResults(new HashMap<>())
                    .missingFields(new ArrayList<>())
                    .mismatchedFields(new ArrayList<>())
                    .reviewRemarks("No document uploaded.")
                    .build();
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.equals("application/pdf")) {
            return result
                    .status("REJECTED")
                    .overallScore(0)
                    .ocrScore(0.0)
                    .sealDetected(false)
                    .signatureDetected(false)
                    .logoDetected(false)
                    .documentQualityScore(0.0)
                    .fieldMatchResults(new HashMap<>())
                    .missingFields(new ArrayList<>())
                    .mismatchedFields(new ArrayList<>())
                    .reviewRemarks("Only PDF documents are accepted.")
                    .build();
        }

        File tempPdf   = null;
        File tempImage = null;
        try {
            // ── Save to temp ─────────────────────────────────────────────────
            Path tempPath = Files.createTempFile("verify_", ".pdf");
            tempPdf = tempPath.toFile();
            file.transferTo(tempPdf);

            // ── Stage 1: Text Extraction ─────────────────────────────────────
            String extractedText = extractTextFromPdf(tempPdf);
            if (extractedText == null || extractedText.trim().isEmpty()) {
                extractedText = performOcr(tempPdf);
            }
            if (extractedText == null) extractedText = "";

            System.out.println("========== OCR RESULT ==========");
            System.out.println(extractedText);

            // ── Stage 2: Field Matching ──────────────────────────────────────
            Map<String, Boolean> fieldMatchResults = new HashMap<>();
            List<String> missingFields = new ArrayList<>();
            List<String> mismatchedFields = new ArrayList<>();

            System.out.println("========== FIELD COMPARISON ==========");
            int totalFields = 0;
            int matchedFields = 0;

            if (mandatoryFields != null) {
                for (Map.Entry<String, String> entry : mandatoryFields.entrySet()) {
                    boolean matched = matchField(extractedText, entry.getValue());
                    fieldMatchResults.put(entry.getKey(), matched);
                    totalFields++;
                    System.out.println("[MANDATORY] " + entry.getKey() + " (" + entry.getValue() + ") -> " + (matched ? "MATCH" : "MISMATCH"));
                    if (!matched) {
                        missingFields.add(entry.getKey());
                        mismatchedFields.add(entry.getKey());
                    } else {
                        matchedFields++;
                    }
                }
            }

            if (optionalFields != null) {
                for (Map.Entry<String, String> entry : optionalFields.entrySet()) {
                    boolean matched = matchField(extractedText, entry.getValue());
                    fieldMatchResults.put(entry.getKey(), matched);
                    totalFields++;
                    System.out.println("[OPTIONAL] " + entry.getKey() + " (" + entry.getValue() + ") -> " + (matched ? "MATCH" : "MISMATCH"));
                    if (!matched) {
                        mismatchedFields.add(entry.getKey());
                    } else {
                        matchedFields++;
                    }
                }
            }

            double ocrScore = computeOcrScore(extractedText, totalFields, matchedFields);

            result.extractedText(extractedText.length() > 2000
                    ? extractedText.substring(0, 2000) + "…"
                    : extractedText)
                  .fieldMatchResults(fieldMatchResults)
                  .missingFields(missingFields)
                  .mismatchedFields(mismatchedFields)
                  .ocrScore(ocrScore);

            // ── Render first page for image analysis ─────────────────────────
            BufferedImage pageImage = renderFirstPage(tempPdf);
            tempImage = Files.createTempFile("verify_img_", ".png").toFile();
            if (pageImage != null) {
                ImageIO.write(pageImage, "PNG", tempImage);
            }

            // ── Stage 3: Seal Detection ──────────────────────────────────────
            boolean sealDetected = pageImage != null && detectSeal(pageImage);

            // ── Stage 4: Signature Detection ─────────────────────────────────
            boolean signatureDetected = pageImage != null && detectSignature(pageImage);

            // ── Stage 5: Logo Detection ──────────────────────────────────────
            boolean logoDetected = pageImage != null && detectLogo(pageImage);

            // ── Stage 6: Document Quality ────────────────────────────────────
            double qualityScore = pageImage != null ? assessQuality(pageImage) : 50.0;

            result.sealDetected(sealDetected)
                  .signatureDetected(signatureDetected)
                  .logoDetected(logoDetected)
                  .documentQualityScore(qualityScore);

            // ── Stage 7: Weighted Score & Strict Classification ─────────────────────
            double overall = computeOverallScore(ocrScore,
                    sealDetected ? 100.0 : 0.0,
                    signatureDetected ? 100.0 : 0.0,
                    logoDetected ? 100.0 : 0.0,
                    qualityScore);

            String status = classify(missingFields);
            String remarks = buildRemarks(status, missingFields, mismatchedFields, sealDetected, signatureDetected, logoDetected, qualityScore, ocrScore);

            System.out.println("========== VERIFICATION DECISION ==========");
            System.out.println("Status: " + status);
            System.out.println("Overall Score: " + round2(overall));
            System.out.println("Missing Mandatory Fields: " + missingFields);

            return result
                    .overallScore(round2(overall))
                    .status(status)
                    .reviewRemarks(remarks)
                    .build();

        } catch (Exception e) {
            System.err.println("[VerificationService] Pipeline error: " + e.getMessage());
            return result
                    .status("REJECTED")
                    .overallScore(0.0)
                    .ocrScore(0.0)
                    .sealDetected(false)
                    .signatureDetected(false)
                    .logoDetected(false)
                    .documentQualityScore(0.0)
                    .fieldMatchResults(new HashMap<>())
                    .missingFields(new ArrayList<>())
                    .mismatchedFields(new ArrayList<>())
                    .reviewRemarks("Document verification could not be completed. The document may be unreadable or corrupted.")
                    .build();
        } finally {
            deleteQuietly(tempPdf);
            deleteQuietly(tempImage);
        }
    }

    /**
     * Backward-compatible boolean wrapper (deprecated).
     */
    public boolean verifyDocument(MultipartFile file, String expectedValue) {
        Map<String, String> m = new HashMap<>();
        if (expectedValue != null) m.put("ExpectedValue", expectedValue);
        DocumentVerificationResult r = verify(file, m, null);
        return "VERIFIED".equals(r.getStatus());
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 1 — TEXT EXTRACTION
    // ═══════════════════════════════════════════════════════════════════════════

    private String extractTextFromPdf(File pdfFile) {
        try (PDDocument document = org.apache.pdfbox.Loader.loadPDF(pdfFile)) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        } catch (Exception e) {
            System.err.println("[Stage1-PDF] Text extraction failed: " + e.getMessage());
            return "";
        }
    }

    private String performOcr(File pdfFile) {
        File tempImage = null;
        try {
            BufferedImage bim = renderFirstPage(pdfFile);
            if (bim == null) return null;

            tempImage = Files.createTempFile("ocr_img_", ".png").toFile();
            ImageIO.write(bim, "PNG", tempImage);

            String tessDataPath = findTessdataPath();
            if (tessDataPath == null) {
                System.err.println("[Stage1-OCR] Tesseract tessdata not found.");
                return null;
            }

            Tesseract tesseract = new Tesseract();
            tesseract.setDatapath(tessDataPath);
            tesseract.setPageSegMode(1);   // Auto OSD
            tesseract.setOcrEngineMode(1); // LSTM
            return tesseract.doOCR(tempImage);

        } catch (Exception e) {
            System.err.println("[Stage1-OCR] OCR failed: " + e.getMessage());
            return null;
        } finally {
            deleteQuietly(tempImage);
        }
    }

    private BufferedImage renderFirstPage(File pdfFile) {
        try (PDDocument document = org.apache.pdfbox.Loader.loadPDF(pdfFile)) {
            PDFRenderer renderer = new PDFRenderer(document);
            return renderer.renderImageWithDPI(0, 200);
        } catch (Exception e) {
            System.err.println("[Stage1-Render] PDF render failed: " + e.getMessage());
            return null;
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 2 — FIELD MATCHING + OCR SCORE
    // ═══════════════════════════════════════════════════════════════════════════

    private boolean matchField(String text, String expected) {
        if (expected == null || expected.trim().isEmpty() || text == null) return false;
        
        // Split on whitespace or common delimiters for more robust matching if the value has multiple words
        String normalText     = text.toLowerCase().replaceAll("[^a-z0-9]", "");
        String normalExpected = expected.toLowerCase().replaceAll("[^a-z0-9]", "");
        
        return normalText.contains(normalExpected);
    }

    private double computeOcrScore(String text, int totalFields, int matchedFields) {
        double score = 0;
        if (totalFields > 0) {
            score += ((double) matchedFields / totalFields) * 70.0;
        }
        double textDensity = text == null ? 0 : Math.min(text.trim().length() / 200.0, 1.0);
        score += textDensity * 30.0;
        return round2(Math.min(score, 100.0));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 3 — SEAL DETECTION
    // ═══════════════════════════════════════════════════════════════════════════

    private boolean detectSeal(BufferedImage image) {
        try {
            int w = image.getWidth();
            int h = image.getHeight();
            int scanStartY = (int)(h * 0.60);
            int windowSize = Math.min(w / 6, 200); 

            for (int y = scanStartY; y < h - windowSize; y += windowSize / 2) {
                for (int x = 0; x < w - windowSize; x += windowSize / 2) {
                    if (isCircularDarkRegion(image, x, y, windowSize)) {
                        return true;
                    }
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean isCircularDarkRegion(BufferedImage image, int startX, int startY, int size) {
        int cx = startX + size / 2;
        int cy = startY + size / 2;
        int radius = size / 2;
        int darkCount = 0;
        int totalInCircle = 0;

        for (int y = startY; y < startY + size; y++) {
            for (int x = startX; x < startX + size; x++) {
                double dist = Math.sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy));
                if (dist <= radius) {
                    totalInCircle++;
                    int rgb = image.getRGB(x, y);
                    int gray = toGray(rgb);
                    if (gray < 120) darkCount++;
                }
            }
        }
        if (totalInCircle == 0) return false;
        double density = (double) darkCount / totalInCircle;
        return density >= 0.15 && density <= 0.65;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 4 — SIGNATURE DETECTION
    // ═══════════════════════════════════════════════════════════════════════════

    private boolean detectSignature(BufferedImage image) {
        try {
            int w = image.getWidth();
            int h = image.getHeight();
            int startY = (int)(h * 0.70);
            int stripHeight = 60; 
            int minDarkStreak = 80;

            for (int y = startY; y < h - stripHeight; y += 30) {
                int darkPixelsInRow = 0;
                for (int x = 0; x < w; x++) {
                    int gray = toGray(image.getRGB(x, y));
                    if (gray < 100) darkPixelsInRow++;
                }
                if (darkPixelsInRow > minDarkStreak && darkPixelsInRow < w * 0.7) {
                    if (hasSignatureVariance(image, y, stripHeight, w)) {
                        return true;
                    }
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    private boolean hasSignatureVariance(BufferedImage image, int startY, int height, int w) {
        int transitions = 0;
        boolean wasDark = false;
        for (int x = 1; x < w; x++) {
            int gray = toGray(image.getRGB(x, startY));
            boolean isDark = gray < 100;
            if (isDark != wasDark) transitions++;
            wasDark = isDark;
        }
        return transitions >= 20 && transitions <= 400;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 5 — LOGO / LETTERHEAD DETECTION
    // ═══════════════════════════════════════════════════════════════════════════

    private boolean detectLogo(BufferedImage image) {
        try {
            int w = image.getWidth();
            int h = image.getHeight();
            int scanHeight = (int)(h * 0.15);
            int windowW = w / 6;
            int windowH = scanHeight;
            int minDark = (windowW * windowH) / 10; 

            for (int x = 0; x < w - windowW; x += windowW / 2) {
                int darkCount = 0;
                for (int py = 0; py < scanHeight; py++) {
                    for (int px = x; px < x + windowW; px++) {
                        if (toGray(image.getRGB(px, py)) < 80) darkCount++;
                    }
                }
                if (darkCount >= minDark) {
                    double contrast = measureContrast(image, x, 0, windowW, scanHeight);
                    if (contrast > 60.0) return true;
                }
            }
            return false;
        } catch (Exception e) {
            return false;
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 6 — DOCUMENT QUALITY
    // ═══════════════════════════════════════════════════════════════════════════

    private double assessQuality(BufferedImage image) {
        try {
            double sharpness  = measureSharpness(image);   
            double contrast   = measureContrast(image, 0, 0, image.getWidth(), image.getHeight());

            double sharpScore = Math.min(sharpness / 10.0, 100.0);
            double contScore  = Math.min(contrast / 2.55, 100.0);

            return round2((sharpScore * 0.6) + (contScore * 0.4));
        } catch (Exception e) {
            return 50.0; 
        }
    }

    private double measureSharpness(BufferedImage img) {
        int w = img.getWidth();
        int h = img.getHeight();
        double sum = 0;
        int count = 0;
        int step = Math.max(1, Math.min(w, h) / 100);

        for (int y = step; y < h - step; y += step) {
            for (int x = step; x < w - step; x += step) {
                int center = toGray(img.getRGB(x, y));
                int up     = toGray(img.getRGB(x, y - step));
                int down   = toGray(img.getRGB(x, y + step));
                int left   = toGray(img.getRGB(x - step, y));
                int right  = toGray(img.getRGB(x + step, y));
                double lap = Math.abs(4 * center - up - down - left - right);
                sum += lap;
                count++;
            }
        }
        return count > 0 ? sum / count : 0;
    }

    private double measureContrast(BufferedImage img, int x0, int y0, int w, int h) {
        int count = 0;
        double mean = 0;
        int step = Math.max(1, Math.min(w, h) / 80);

        for (int y = y0; y < y0 + h; y += step) {
            for (int x = x0; x < x0 + w; x += step) {
                if (x < img.getWidth() && y < img.getHeight()) {
                    mean += toGray(img.getRGB(x, y));
                    count++;
                }
            }
        }
        if (count == 0) return 0;
        mean /= count;

        double variance = 0;
        for (int y = y0; y < y0 + h; y += step) {
            for (int x = x0; x < x0 + w; x += step) {
                if (x < img.getWidth() && y < img.getHeight()) {
                    double diff = toGray(img.getRGB(x, y)) - mean;
                    variance += diff * diff;
                }
            }
        }
        return Math.sqrt(variance / count);
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 7 — WEIGHTED SCORE + STRICT CLASSIFICATION
    // ═══════════════════════════════════════════════════════════════════════════

    private double computeOverallScore(double ocrScore, double sealScore,
                                       double sigScore, double logoScore,
                                       double qualityScore) {
        return (ocrScore     * W_OCR       / 100.0)
             + (sealScore    * W_SEAL      / 100.0)
             + (sigScore     * W_SIGNATURE / 100.0)
             + (logoScore    * W_LOGO      / 100.0)
             + (qualityScore * W_QUALITY   / 100.0);
    }

    /**
     * Strict Status Gating:
     * - All mandatory fields match -> VERIFIED
     * - One mandatory mismatch -> REVIEW_REQUIRED
     * - Two or more mandatory mismatches or critical ID mismatch -> REJECTED
     */
    private String classify(List<String> missingFields) {
        if (missingFields == null || missingFields.isEmpty()) {
            return "VERIFIED";
        }
        if (missingFields.size() == 1) {
            String missed = missingFields.get(0);
            if (missed.equalsIgnoreCase("Registration Number") || 
                missed.equalsIgnoreCase("Employee ID") || 
                missed.equalsIgnoreCase("License Number")) {
                return "REJECTED"; // Critical ID mismatch
            }
            return "REVIEW_REQUIRED";
        }
        return "REJECTED"; // 2+ missing mandatory fields
    }

    private String buildRemarks(String status, List<String> missingFields, List<String> mismatchedFields, boolean sealDetected,
                                 boolean signatureDetected, boolean logoDetected,
                                 double qualityScore, double ocrScore) {
        StringBuilder sb = new StringBuilder();
        sb.append("Status: ").append(status).append(". ");

        if (!missingFields.isEmpty()) {
            sb.append("Missing mandatory fields: ").append(missingFields).append(". ");
        }
        if (!mismatchedFields.isEmpty() && mismatchedFields.size() > missingFields.size()) {
            List<String> optionalMisses = new ArrayList<>(mismatchedFields);
            optionalMisses.removeAll(missingFields);
            if (!optionalMisses.isEmpty()) {
                sb.append("Missing optional fields: ").append(optionalMisses).append(". ");
            }
        }

        if (!sealDetected)      sb.append("Official seal not detected. ");
        if (!signatureDetected) sb.append("Authorized signature not detected. ");
        if (!logoDetected)      sb.append("Institutional logo/letterhead not detected. ");
        if (qualityScore < 40)  sb.append("Document image quality is low — consider re-uploading. ");
        if (ocrScore >= 70)     sb.append("Text extraction confidence is good. ");

        if ("VERIFIED".equals(status)) {
            sb.append("All critical checks passed. Registration approved.");
        } else if ("REVIEW_REQUIRED".equals(status)) {
            sb.append("Flagged for manual admin review before approval.");
        } else {
            sb.append("Document did not meet minimum verification standards.");
        }
        return sb.toString().trim();
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // UTILITIES
    // ═══════════════════════════════════════════════════════════════════════════

    private int toGray(int rgb) {
        int r = (rgb >> 16) & 0xFF;
        int g = (rgb >> 8) & 0xFF;
        int b = rgb & 0xFF;
        return (int)(0.299 * r + 0.587 * g + 0.114 * b);
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private String findTessdataPath() {
        for (String path : TESSERACT_PATHS) {
            File dir = new File(path);
            if (dir.exists() && dir.isDirectory()) return path;
        }
        return null;
    }

    private void deleteQuietly(File file) {
        if (file != null && file.exists()) {
            try { file.delete(); } catch (Exception ignored) {}
        }
    }
}
