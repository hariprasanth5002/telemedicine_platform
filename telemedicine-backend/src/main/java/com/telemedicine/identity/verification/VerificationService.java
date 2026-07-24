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

@Service
public class VerificationService {

    private static final String[] TESSERACT_PATHS = {
        "C:\\Program Files\\Tesseract-OCR\\tessdata",
        "C:\\Program Files (x86)\\Tesseract-OCR\\tessdata",
        "/usr/share/tesseract-ocr/4.00/tessdata",
        "/usr/share/tessdata"
    };

    /**
     * Verifies that a PDF document contains the expectedValue.
     * Strategy 1: Try direct PDF text extraction (no OCR needed, faster & reliable)
     * Strategy 2: If text extraction fails/empty, fall back to Tesseract OCR
     * Returns true if expectedValue is found in extracted text.
     */
    public boolean verifyDocument(MultipartFile file, String expectedValue) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("Document file is required for verification.");
        }
        String contentType = file.getContentType();
        if (contentType == null || !contentType.equals("application/pdf")) {
            throw new IllegalArgumentException("Only PDF documents are accepted for verification.");
        }

        File tempPdf = null;
        File tempImage = null;
        try {
            // Save to temp file
            Path tempPath = Files.createTempFile("verify_", ".pdf");
            tempPdf = tempPath.toFile();
            file.transferTo(tempPdf);

            // Strategy 1: Direct text extraction from PDF (fast path)
            String extractedText = extractTextFromPdf(tempPdf);

            // Strategy 2: OCR fallback if text extraction returned nothing
            if (extractedText == null || extractedText.trim().isEmpty()) {
                extractedText = performOcr(tempPdf);
                if (extractedText == null) {
                    // OCR also not available — log and allow registration with PENDING status
                    System.err.println("[VerificationService] WARNING: Could not extract text from PDF. " +
                            "OCR unavailable. Marking as PENDING for manual review.");
                    return false;
                }
            }

            // Case-insensitive match
            if (expectedValue != null && !expectedValue.trim().isEmpty()) {
                String normalizedText = extractedText.toLowerCase().replaceAll("\\s+", "");
                String normalizedExpected = expectedValue.toLowerCase().replaceAll("\\s+", "");
                boolean matched = normalizedText.contains(normalizedExpected);
                if (!matched) {
                    System.err.println("[VerificationService] Match failed. Expected: '" + expectedValue
                            + "' not found in extracted text (length=" + extractedText.length() + ")");
                    System.err.println("[VerificationService] Extracted Text:\n" + extractedText);
                }
                return matched;
            }
            return false;

        } catch (IllegalArgumentException e) {
            throw e;
        } catch (Exception e) {
            System.err.println("[VerificationService] Verification error: " + e.getMessage());
            return false;
        } finally {
            deleteQuietly(tempPdf);
            deleteQuietly(tempImage);
        }
    }

    private String extractTextFromPdf(File pdfFile) {
        try (PDDocument document = org.apache.pdfbox.Loader.loadPDF(pdfFile)) {
            PDFTextStripper stripper = new PDFTextStripper();
            return stripper.getText(document);
        } catch (Exception e) {
            System.err.println("[VerificationService] PDF text extraction failed: " + e.getMessage());
            return "";
        }
    }

    private String performOcr(File pdfFile) {
        File tempImage = null;
        try {
            // Render first page to image
            try (PDDocument document = org.apache.pdfbox.Loader.loadPDF(pdfFile)) {
                PDFRenderer pdfRenderer = new PDFRenderer(document);
                BufferedImage bim = pdfRenderer.renderImageWithDPI(0, 200);
                tempImage = Files.createTempFile("verify_img_", ".png").toFile();
                ImageIO.write(bim, "PNG", tempImage);
            }

            Tesseract tesseract = new Tesseract();

            // Try to find tessdata in common locations
            String tessDataPath = findTessdataPath();
            if (tessDataPath == null) {
                System.err.println("[VerificationService] Tesseract tessdata not found on this system.");
                return null;
            }

            tesseract.setDatapath(tessDataPath);
            return tesseract.doOCR(tempImage);

        } catch (Exception e) {
            System.err.println("[VerificationService] OCR failed: " + e.getMessage());
            return null;
        } finally {
            deleteQuietly(tempImage);
        }
    }

    private String findTessdataPath() {
        for (String path : TESSERACT_PATHS) {
            File dir = new File(path);
            if (dir.exists() && dir.isDirectory()) {
                return path;
            }
        }
        return null;
    }

    private void deleteQuietly(File file) {
        if (file != null && file.exists()) {
            try { file.delete(); } catch (Exception ignored) {}
        }
    }
}
