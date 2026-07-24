package com.telemedicine.identity.registration;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Role;
import com.telemedicine.common.entity.RoleSpecificDetails;
import com.telemedicine.common.entity.User;
import com.telemedicine.common.entity.UserRepository;
import com.telemedicine.common.entity.UserStatus;
import com.telemedicine.identity.registration.dto.DoctorRegistrationRequest;
import com.telemedicine.identity.registration.dto.HealthWorkerRegistrationRequest;
import com.telemedicine.identity.registration.dto.PatientRegistrationRequest;
import com.telemedicine.identity.registration.dto.PharmacyRegistrationRequest;
import com.telemedicine.identity.verification.VerificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class RegistrationService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private VerificationService verificationService;

    public ApiResponse<String> registerPatient(PatientRegistrationRequest request) {
        checkUserExists(request.getEmail(), request.getMobile());

        User user = new User();
        user.setRole(Role.PATIENT);
        user.setStatus(UserStatus.APPROVED);
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setMobile(request.getMobile());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setDateOfBirth(request.getDateOfBirth());
        details.setGender(request.getGender());
        details.setAddress(request.getAddress());
        user.setRoleSpecificDetails(details);

        userRepository.save(user);

        return ApiResponse.<String>builder()
                .success(true)
                .message("Patient registered successfully")
                .data("User ID: " + user.getId())
                .build();
    }

    public ApiResponse<String> registerDoctor(DoctorRegistrationRequest request, MultipartFile certificate) {
        checkUserExists(request.getEmail(), request.getMobile());

        boolean isVerified = certificate != null ? verificationService.verifyDocument(certificate, request.getMedicalRegistrationNumber()) : true;

        User user = new User();
        user.setRole(Role.DOCTOR);
        user.setStatus(isVerified ? UserStatus.APPROVED : UserStatus.PENDING_VERIFICATION);
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setMobile(request.getMobile());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setMedicalRegistrationNumber(request.getMedicalRegistrationNumber());
        details.setMedicalCouncil(request.getMedicalCouncil());
        details.setSpecialization(request.getSpecialization());
        details.setHospital(request.getHospital());
        details.setExperience(request.getExperience());
        user.setRoleSpecificDetails(details);

        userRepository.save(user);

        return ApiResponse.<String>builder()
                .success(true)
                .message("Doctor registered successfully")
                .data("User ID: " + user.getId())
                .build();
    }

    public ApiResponse<String> registerHealthWorker(HealthWorkerRegistrationRequest request, MultipartFile governmentId) {
        checkUserExists(request.getEmail(), request.getMobile());

        boolean isVerified = governmentId != null ? verificationService.verifyDocument(governmentId, request.getEmployeeId()) : true;

        User user = new User();
        user.setRole(Role.HEALTH_WORKER);
        user.setStatus(isVerified ? UserStatus.APPROVED : UserStatus.PENDING_VERIFICATION);
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setMobile(request.getMobile());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setEmployeeId(request.getEmployeeId());
        details.setPhc(request.getPhc());
        details.setDistrict(request.getDistrict());
        details.setDesignation(request.getDesignation());
        user.setRoleSpecificDetails(details);

        userRepository.save(user);

        return ApiResponse.<String>builder()
                .success(true)
                .message("Health Worker registered successfully")
                .data("User ID: " + user.getId())
                .build();
    }

    public ApiResponse<String> registerPharmacy(PharmacyRegistrationRequest request, MultipartFile license) {
        checkUserExists(request.getEmail(), request.getMobile());

        boolean isVerified = license != null ? verificationService.verifyDocument(license, request.getLicenseNumber()) : true;

        User user = new User();
        user.setRole(Role.PHARMACY);
        user.setStatus(isVerified ? UserStatus.APPROVED : UserStatus.PENDING_VERIFICATION);
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setMobile(request.getMobile());
        user.setPassword(passwordEncoder.encode(request.getPassword()));

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setLicenseNumber(request.getLicenseNumber());
        details.setPharmacyName(request.getPharmacyName());
        user.setRoleSpecificDetails(details);

        userRepository.save(user);

        return ApiResponse.<String>builder()
                .success(true)
                .message("Pharmacy registered successfully")
                .data("User ID: " + user.getId())
                .build();
    }

    private void checkUserExists(String email, String mobile) {
        if (userRepository.existsByEmail(email)) {
            throw new IllegalArgumentException("Email is already in use.");
        }
        if (userRepository.existsByMobile(mobile)) {
            throw new IllegalArgumentException("Mobile number is already in use.");
        }
    }
}
