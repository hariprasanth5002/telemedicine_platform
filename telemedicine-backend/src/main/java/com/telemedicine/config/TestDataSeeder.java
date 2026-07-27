package com.telemedicine.config;

import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.RoleSpecificDetails;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.common.entity.UserStatus;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@Order(1)
public class TestDataSeeder implements CommandLineRunner {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) throws Exception {
        seedPatient();
        seedDoctor();
        seedHealthWorker();
        seedPharmacy();
    }

    private void seedPatient() {
        if (!userRepository.existsByEmail("patient@test.com")) {
            User user = new User();
            user.setEmail("patient@test.com");
            user.setMobile("1111111111");
            user.setPassword(passwordEncoder.encode("Test@123"));
            user.setRole(Role.PATIENT);
            user.setStatus(UserStatus.APPROVED);
            user.setFullName("Test Patient");

            RoleSpecificDetails details = new RoleSpecificDetails();
            // DOB: 1995-06-15 → age will be auto-computed by AgeMigration
            java.util.Calendar cal = java.util.Calendar.getInstance();
            cal.set(1995, java.util.Calendar.JUNE, 15);
            details.setDateOfBirth(cal.getTime());
            details.setGender("Male");
            details.setAddress("123 Test Street");
            details.setBloodGroup("O+");
            user.setRoleSpecificDetails(details);

            userRepository.save(user);
            System.out.println("✅ Seeded: patient@test.com | Test@123");
        }
    }

    private void seedDoctor() {
        if (!userRepository.existsByEmail("doctor@test.com")) {
            User user = new User();
            user.setEmail("doctor@test.com");
            user.setMobile("2222222222");
            user.setPassword(passwordEncoder.encode("Test@123"));
            user.setRole(Role.DOCTOR);
            user.setStatus(UserStatus.APPROVED);
            user.setFullName("Dr. Test Doctor");

            RoleSpecificDetails details = new RoleSpecificDetails();
            details.setMedicalRegistrationNumber("MED-12345");
            details.setMedicalCouncil("Test Medical Council");
            details.setSpecialization("Cardiology");
            details.setHospital("Test Hospital");
            details.setExperience(10);
            details.setQualification("MBBS, MD");
            user.setRoleSpecificDetails(details);

            userRepository.save(user);
            System.out.println("✅ Seeded: doctor@test.com | Test@123");
        }
    }

    private void seedHealthWorker() {
        if (!userRepository.existsByEmail("hw@test.com")) {
            User user = new User();
            user.setEmail("hw@test.com");
            user.setMobile("3333333333");
            user.setPassword(passwordEncoder.encode("Test@123"));
            user.setRole(Role.HEALTH_WORKER);
            user.setStatus(UserStatus.APPROVED);
            user.setFullName("Test Health Worker");

            RoleSpecificDetails details = new RoleSpecificDetails();
            details.setEmployeeId("HW-98765");
            details.setPhc("Primary Health Center 1");
            details.setDesignation("Community Health Officer");
            details.setDistrict("Test District");
            details.setIssuingAuthority("District Health Authority");
            user.setRoleSpecificDetails(details);

            userRepository.save(user);
            System.out.println("✅ Seeded: hw@test.com | Test@123");
        }
    }

    private void seedPharmacy() {
        if (!userRepository.existsByEmail("pharmacy@test.com")) {
            User user = new User();
            user.setEmail("pharmacy@test.com");
            user.setMobile("4444444444");
            user.setPassword(passwordEncoder.encode("Test@123"));
            user.setRole(Role.PHARMACY);
            user.setStatus(UserStatus.APPROVED);
            user.setFullName("Test Pharmacy");

            RoleSpecificDetails details = new RoleSpecificDetails();
            details.setLicenseNumber("PHARM-001");
            details.setPharmacyName("Test Pharmacy Rx");
            details.setAddress("456 Pharmacy Road");
            user.setRoleSpecificDetails(details);

            userRepository.save(user);
            System.out.println("✅ Seeded: pharmacy@test.com | Test@123");
        }
    }
}
