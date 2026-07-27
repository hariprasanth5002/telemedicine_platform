package com.telemedicine.config;

import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.RoleSpecificDetails;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Runs on every startup AFTER TestDataSeeder (Order 2).
 * Scans all PATIENT users, recomputes their age from DOB, and saves.
 * Safe to run multiple times (idempotent).
 */
@Slf4j
@Component
@Order(2)
public class AgeMigration implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Override
    public void run(String... args) throws Exception {
        List<User> patients = userRepository.findByRole(Role.PATIENT);
        int updated = 0;
        for (User patient : patients) {
            RoleSpecificDetails details = patient.getRoleSpecificDetails();
            if (details != null && details.getDateOfBirth() != null) {
                details.computeAge();
                userRepository.save(patient);
                updated++;
            }
        }
        if (updated > 0) {
            System.out.println("✅ AgeMigration: computed age for " + updated + " patient(s).");
        }
    }
}
