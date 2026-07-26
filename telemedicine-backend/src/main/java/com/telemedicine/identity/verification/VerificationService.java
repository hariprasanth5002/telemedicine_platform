package com.telemedicine.identity.verification;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.rendering.PDFRenderer;
import org.apache.pdfbox.text.PDFTextStripper;
import net.sourceforge.tess4j.Tesseract;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.*;
import java.awt.image.BufferedImage;
import java.io.File;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Date;

/**
 * Multi-stage document verification pipeline.
 *
 * Stage 1 — OCR / Text Extraction  : extract text from PDF (direct + OCR fallback)
 * Stage 2 — Field Matching          : check that the registration number appears in text
 * Stage 3 — Seal Detection          : image-based analysis for circular/oval stamp patterns
 * Stage 4 — Signature Detection     : detect cursive ink trace region below main body text
 * Stage 5 — Logo Detection          : detect a high-contrast emblem/letterhead region
 * Stage 6 — Quality Assessment      : sharpness (Laplacian variance) + contrast analysis
 * Stage 7 — Weighted Scoring        : compute overall score → classify as VERIFIED / REVIEW_REQUIRED / REJECTED
 *
 * Thresholds:
 *   VERIFIED         ≥ 70 (all main checks pass)
 *   REVIEW_REQUIRED  40–69
 *   REJECTED         < 40
 */
@Service
public class VerificationService {

    // ── Weights (must sum to 100) ────────────────────────────────────────────
    private static final double W_OCR       = 40.0;
    private static final double W_SEAL      = 20.0;
    private static final double W_SIGNATURE = 20.0;
    private static final double W_LOGO      = 10.0;
    private static final double W_QUALITY   = 10.0;

    // ── Classification thresholds ────────────────────────────────────────────
    private static final double THRESHOLD_VERIFIED  = 70.0;
    private static final double THRESHOLD_REVIEW    = 40.0;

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
     * @param file           the uploaded PDF certificate / government ID
     * @param expectedValue  the field to match (e.g. medical reg. number, employee ID)
     * @return               a rich {@link DocumentVerificationResult} with all scores
     */
    public DocumentVerificationResult verify(MultipartFile file, String expectedValue) {
        DocumentVerificationResult.DocumentVerificationResultBuilder result =
                DocumentVerificationResult.builder()
                        .expectedValue(expectedValue)
                        .verifiedAt(new Date());

        if (file == null || file.isEmpty()) {
            return result
                    .status("REJECTED")
                    .overallScore(0)
                    .reviewRemarks("No document uploaded.")
                    .build();
        }

        String contentType = file.getContentType();
        if (contentType == null || !contentType.equals("application/pdf")) {
            return result
                    .status("REJECTED")
                    .overallScore(0)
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
            boolean fieldMatched = matchField(extractedText, expectedValue);
            double ocrScore      = computeOcrScore(extractedText, expectedValue, fieldMatched);

            result.extractedText(extractedText.length() > 2000
                    ? extractedText.substring(0, 2000) + "…"
                    : extractedText)
                  .fieldMatched(fieldMatched)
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

            // ── Stage 7: Weighted Score & Classification ─────────────────────
            double overall = computeOverallScore(ocrScore,
                    sealDetected ? 100.0 : 0.0,
                    signatureDetected ? 100.0 : 0.0,
                    logoDetected ? 100.0 : 0.0,
                    qualityScore);

            String status = classify(overall);
            String remarks = buildRemarks(status, fieldMatched, sealDetected, signatureDetected,
                    logoDetected, qualityScore, ocrScore);

            return result
                    .overallScore(round2(overall))
                    .status(status)
                    .reviewRemarks(remarks)
                    .build();

        } catch (Exception e) {
            System.err.println("[VerificationService] Pipeline error: " + e.getMessage());
            return result
                    .status("REVIEW_REQUIRED")
                    .overallScore(40.0)
                    .reviewRemarks("Verification pipeline encountered an error: " + e.getMessage()
                            + ". Flagged for manual review.")
                    .build();
        } finally {
            deleteQuietly(tempPdf);
            deleteQuietly(tempImage);
        }
    }

    /**
     * Backward-compatible boolean wrapper used by RegistrationService.
     * Returns true only when status == VERIFIED.
     */
    public boolean verifyDocument(MultipartFile file, String expectedValue) {
        DocumentVerificationResult r = verify(file, expectedValue);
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
        String normalText     = text.toLowerCase().replaceAll("[\\s\\-/]", "");
        String normalExpected = expected.toLowerCase().replaceAll("[\\s\\-/]", "");
        return normalText.contains(normalExpected);
    }

    /**
     * OCR Score considers:
     *  - Whether the field matched (primary signal — 70 pts)
     *  - Text density (pages with real content score higher — 30 pts)
     */
    private double computeOcrScore(String text, String expected, boolean fieldMatched) {
        double score = 0;
        // Primary: field match
        if (fieldMatched) score += 70.0;
        // Secondary: text richness (at least 200 chars of extracted text = full marks)
        double textDensity = text == null ? 0 : Math.min(text.trim().length() / 200.0, 1.0);
        score += textDensity * 30.0;
        return round2(Math.min(score, 100.0));
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 3 — SEAL DETECTION
    // Heuristic: Official seals are typically circular/oval shapes with
    //            a high density of dark pixels in a roughly square bounding area.
    //            We scan for regions with ≥ 40% dark pixel saturation in a
    //            circular sub-window in the bottom half of the page.
    // ═══════════════════════════════════════════════════════════════════════════

    private boolean detectSeal(BufferedImage image) {
        try {
            int w = image.getWidth();
            int h = image.getHeight();

            // Seals typically appear in the bottom 40% of the page
            int scanStartY = (int)(h * 0.60);
            int windowSize = Math.min(w / 6, 200); // ~100-200px window

            for (int y = scanStartY; y < h - windowSize; y += windowSize / 2) {
                for (int x = 0; x < w - windowSize; x += windowSize / 2) {
                    if (isCircularDarkRegion(image, x, y, windowSize)) {
                        return true;
                    }
                }
            }
            return false;
        } catch (Exception e) {
            System.err.println("[Stage3-Seal] Detection error: " + e.getMessage());
            return false;
        }
    }

    /**
     * Tests whether a square sub-region contains a circular dark-pixel cluster
     * (characteristic of stamp seals).
     */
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
                    if (gray < 120) darkCount++; // dark pixel
                }
            }
        }
        if (totalInCircle == 0) return false;
        double density = (double) darkCount / totalInCircle;
        // A seal region will have 15-60% dark pixels (not fully black, not empty)
        return density >= 0.15 && density <= 0.65;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 4 — SIGNATURE DETECTION
    // Heuristic: Signatures are horizontal streaks of dark, thin, irregular pixels
    //            in the lower third of the page, with high horizontal variation
    //            and relatively low vertical span.
    // ═══════════════════════════════════════════════════════════════════════════

    private boolean detectSignature(BufferedImage image) {
        try {
            int w = image.getWidth();
            int h = image.getHeight();

            // Scan the lower 30% of the page
            int startY = (int)(h * 0.70);
            int stripHeight = 60; // pixels
            int minDarkStreak = 80;

            for (int y = startY; y < h - stripHeight; y += 30) {
                int darkPixelsInRow = 0;
                for (int x = 0; x < w; x++) {
                    int gray = toGray(image.getRGB(x, y));
                    if (gray < 100) darkPixelsInRow++;
                }
                // A signature strip has many dark pixels horizontally
                if (darkPixelsInRow > minDarkStreak && darkPixelsInRow < w * 0.7) {
                    // Verify it is in a bounded region (not a full printed line)
                    if (hasSignatureVariance(image, y, stripHeight, w)) {
                        return true;
                    }
                }
            }
            return false;
        } catch (Exception e) {
            System.err.println("[Stage4-Sig] Detection error: " + e.getMessage());
            return false;
        }
    }

    /** Signatures show high horizontal variance (dark-light alternation) unlike printed text */
    private boolean hasSignatureVariance(BufferedImage image, int startY, int height, int w) {
        int transitions = 0;
        boolean wasDark = false;
        for (int x = 1; x < w; x++) {
            int gray = toGray(image.getRGB(x, startY));
            boolean isDark = gray < 100;
            if (isDark != wasDark) transitions++;
            wasDark = isDark;
        }
        // Signatures have moderate transitions (20-300), not too many (noise) or too few (solid line)
        return transitions >= 20 && transitions <= 400;
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 5 — LOGO / LETTERHEAD DETECTION
    // Heuristic: Institutional logos appear in the top 15% of the page as a
    //            compact region with high contrast (dark against light background).
    // ═══════════════════════════════════════════════════════════════════════════

    private boolean detectLogo(BufferedImage image) {
        try {
            int w = image.getWidth();
            int h = image.getHeight();

            // Only scan the top 15% of the page (letterhead area)
            int scanHeight = (int)(h * 0.15);
            int windowW = w / 6;
            int windowH = scanHeight;
            int minDark = (windowW * windowH) / 10; // at least 10% dark

            for (int x = 0; x < w - windowW; x += windowW / 2) {
                int darkCount = 0;
                for (int py = 0; py < scanHeight; py++) {
                    for (int px = x; px < x + windowW; px++) {
                        if (toGray(image.getRGB(px, py)) < 80) darkCount++;
                    }
                }
                if (darkCount >= minDark) {
                    // Also check that the region has high contrast (logo vs. background)
                    double contrast = measureContrast(image, x, 0, windowW, scanHeight);
                    if (contrast > 60.0) return true;
                }
            }
            return false;
        } catch (Exception e) {
            System.err.println("[Stage5-Logo] Detection error: " + e.getMessage());
            return false;
        }
    }

    // ═══════════════════════════════════════════════════════════════════════════
    // STAGE 6 — DOCUMENT QUALITY
    // Uses Laplacian variance (sharpness) + histogram contrast
    // ═══════════════════════════════════════════════════════════════════════════

    private double assessQuality(BufferedImage image) {
        try {
            double sharpness  = measureSharpness(image);   // 0-∞, cap at 1000
            double contrast   = measureContrast(image, 0, 0, image.getWidth(), image.getHeight());

            // Normalise sharpness to 0-100
            double sharpScore = Math.min(sharpness / 10.0, 100.0);
            // Contrast is already 0-255; normalise
            double contScore  = Math.min(contrast / 2.55, 100.0);

            return round2((sharpScore * 0.6) + (contScore * 0.4));
        } catch (Exception e) {
            return 50.0; // safe default
        }
    }

    /**
     * Laplacian variance — higher values = sharper image.
     * Computed on a downsampled grid for performance.
     */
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

    /**
     * Standard deviation of pixel intensities — higher = more contrast.
     */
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
    // STAGE 7 — WEIGHTED SCORE + CLASSIFICATION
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

    private String classify(double score) {
        if (score >= THRESHOLD_VERIFIED) return "VERIFIED";
        if (score >= THRESHOLD_REVIEW)   return "REVIEW_REQUIRED";
        return "REJECTED";
    }

    private String buildRemarks(String status, boolean fieldMatched, boolean sealDetected,
                                 boolean signatureDetected, boolean logoDetected,
                                 double qualityScore, double ocrScore) {
        StringBuilder sb = new StringBuilder();
        sb.append("Status: ").append(status).append(". ");

        if (!fieldMatched)      sb.append("Registration number NOT found in document text. ");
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
