package com.telemedicine.identity.registration;

/**
 * Thrown when OCR/document verification fails during registration.
 * Signals that the user account must NOT be created and the user
 * should be shown a clear, non-technical error message.
 */
public class OcrVerificationException extends RuntimeException {

    public OcrVerificationException(String message) {
        super(message);
    }
}
