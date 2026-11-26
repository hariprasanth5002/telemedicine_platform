package com.telemedicine.config;

import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.identity.registration.PatientIdGenerator;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Runs on every startup AFTER TestDataSeeder and AgeMigration (Order 3).
 *
 * Safely backfills a unique patientId (PAT-XXXXXXXX) for every PATIENT user
 * that does not yet have one. Idempotent — never replaces an existing ID.
 *
 * After migration every patient in the database has exactly one patientId.
 */
@Slf4j
@Component
@Order(3)
public class PatientIdMigration implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PatientIdGenerator patientIdGenerator;

    @Override
    public void run(String... args) {
        List<User> patients = userRepository.findByRole(Role.PATIENT);
        int backfilled = 0;
        int preserved = 0;

        for (User patient : patients) {
            if (patient.getPatientId() != null && !patient.getPatientId().isBlank()) {
                // Already has a valid patientId — preserve it, never regenerate
                preserved++;
            } else {
                // Generate a new unique ID and persist it
                String newId = patientIdGenerator.generateUnique();
                patient.setPatientId(newId);
                userRepository.save(patient);
                backfilled++;
            }
        }

        System.out.println("✅ PatientIdMigration: " + backfilled + " patient(s) backfilled, "
                + preserved + " preserved. Total: " + (backfilled + preserved) + " patient(s).");
    }
}
