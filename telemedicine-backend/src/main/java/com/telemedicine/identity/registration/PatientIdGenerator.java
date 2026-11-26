package com.telemedicine.identity.registration;

import com.telemedicine.common.entity.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * Generates unique, stable patient IDs in the format PAT-XXXXXXXX.
 * Characters are from a safe alphanumeric alphabet (no I, O, 0 to avoid confusion).
 * Guarantees uniqueness by checking against the database before returning.
 */
@Component
public class PatientIdGenerator {

    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    private static final int ID_LENGTH = 8;
    private static final SecureRandom RANDOM = new SecureRandom();

    @Autowired
    private UserRepository userRepository;

    /**
     * Generates a unique patient ID that does not already exist in the database.
     * Format: PAT-XXXXXXXX (8 alphanumeric characters)
     */
    public String generateUnique() {
        String id;
        int attempts = 0;
        do {
            id = "PAT-" + randomSegment();
            attempts++;
            if (attempts > 1000) {
                throw new IllegalStateException("Could not generate a unique patient ID after 1000 attempts.");
            }
        } while (userRepository.existsByPatientId(id));
        return id;
    }

    private String randomSegment() {
        StringBuilder sb = new StringBuilder(ID_LENGTH);
        for (int i = 0; i < ID_LENGTH; i++) {
            sb.append(ALPHABET.charAt(RANDOM.nextInt(ALPHABET.length())));
        }
        return sb.toString();
    }
}
