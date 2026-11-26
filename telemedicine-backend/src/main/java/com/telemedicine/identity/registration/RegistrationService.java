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
import com.telemedicine.identity.registration.OcrVerificationException;
import com.telemedicine.identity.verification.DocumentVerificationResult;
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

    @Autowired
    private PatientIdGenerator patientIdGenerator;

    // ── Patient registration (no document required) ───────────────────────────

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
        details.computeAge();   // calculate age from DOB
        details.setGender(request.getGender());
        details.setAddress(request.getAddress());
        user.setRoleSpecificDetails(details);

        // Assign a stable unique patient ID before first save
        user.setPatientId(patientIdGenerator.generateUnique());

        userRepository.save(user);

        return ApiResponse.<String>builder()
                .success(true)
                .message("Patient registered successfully")
                .data("User ID: " + user.getId())
                .build();
    }

    // ── Doctor registration (multi-stage document verification) ───────────────

    public ApiResponse<String> registerDoctor(DoctorRegistrationRequest request, MultipartFile certificate) {
        checkUserExists(request.getEmail(), request.getMobile());

        java.util.Map<String, String> mandatoryFields = new java.util.HashMap<>();
        mandatoryFields.put("Full Name", request.getFullName());
        mandatoryFields.put("Registration Number", request.getMedicalRegistrationNumber());
        mandatoryFields.put("Medical Council", request.getMedicalCouncil());

        java.util.Map<String, String> optionalFields = new java.util.HashMap<>();
        if (request.getQualification() != null) optionalFields.put("Qualification", request.getQualification());
        if (request.getRegistrationDate() != null) optionalFields.put("Registration Date", request.getRegistrationDate());

        // Run full pipeline
        DocumentVerificationResult verification = certificate != null
                ? verificationService.verify(certificate, mandatoryFields, optionalFields)
                : buildSkippedResult("No certificate uploaded — pending manual review.");

        // Block registration if document OCR/verification explicitly failed
        if ("REJECTED".equals(verification.getStatus())) {
            throw new OcrVerificationException(
                "Registration failed. We could not verify the uploaded document. " +
                "Please upload a clear and valid document and try again."
            );
        }

        // Map verification status to UserStatus
        UserStatus userStatus = mapVerificationStatus(verification.getStatus());

        User user = new User();
        user.setRole(Role.DOCTOR);
        user.setStatus(userStatus);
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setMobile(request.getMobile());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setVerificationMetadata(verification);   // ← persist full pipeline result

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setMedicalRegistrationNumber(request.getMedicalRegistrationNumber());
        details.setMedicalCouncil(request.getMedicalCouncil());
        details.setSpecialization(request.getSpecialization());
        details.setHospital(request.getHospital());
        details.setExperience(request.getExperience());
        details.setQualification(request.getQualification());
        details.setRegistrationDate(request.getRegistrationDate());
        details.setConsultationFee(request.getConsultationFee());
        user.setRoleSpecificDetails(details);

        userRepository.save(user);

        String registrationMessage = buildRegistrationMessage("Doctor", verification, userStatus);
        return ApiResponse.<String>builder()
                .success(true)
                .message(registrationMessage)
                .data("User ID: " + user.getId()
                        + " | Verification Score: " + verification.getOverallScore()
                        + " | Status: " + verification.getStatus())
                .build();
    }

    // ── Health Worker registration (multi-stage document verification) ────────

    public ApiResponse<String> registerHealthWorker(HealthWorkerRegistrationRequest request, MultipartFile governmentId) {
        checkUserExists(request.getEmail(), request.getMobile());

        java.util.Map<String, String> mandatoryFields = new java.util.HashMap<>();
        mandatoryFields.put("Full Name", request.getFullName());
        mandatoryFields.put("Employee ID", request.getEmployeeId());
        mandatoryFields.put("Issuing Authority", request.getIssuingAuthority());

        java.util.Map<String, String> optionalFields = new java.util.HashMap<>();
        if (request.getDesignation() != null) optionalFields.put("Designation", request.getDesignation());
        if (request.getDistrict() != null) optionalFields.put("District", request.getDistrict());

        DocumentVerificationResult verification = governmentId != null
                ? verificationService.verify(governmentId, mandatoryFields, optionalFields)
                : buildSkippedResult("No government ID uploaded — pending manual review.");

        // Block registration if document OCR/verification explicitly failed
        if ("REJECTED".equals(verification.getStatus())) {
            throw new OcrVerificationException(
                "Registration failed. We could not verify the uploaded document. " +
                "Please upload a clear and valid document and try again."
            );
        }

        UserStatus userStatus = mapVerificationStatus(verification.getStatus());

        User user = new User();
        user.setRole(Role.HEALTH_WORKER);
        user.setStatus(userStatus);
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setMobile(request.getMobile());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setVerificationMetadata(verification);   // ← persist full pipeline result

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setEmployeeId(request.getEmployeeId());
        details.setPhc(request.getPhc());
        details.setDistrict(request.getDistrict());
        details.setDesignation(request.getDesignation());
        details.setIssuingAuthority(request.getIssuingAuthority());
        user.setRoleSpecificDetails(details);

        userRepository.save(user);

        String registrationMessage = buildRegistrationMessage("Health Worker", verification, userStatus);
        return ApiResponse.<String>builder()
                .success(true)
                .message(registrationMessage)
                .data("User ID: " + user.getId()
                        + " | Verification Score: " + verification.getOverallScore()
                        + " | Status: " + verification.getStatus())
                .build();
    }

    // ── Pharmacy registration (simple license check) ──────────────────────────

    public ApiResponse<String> registerPharmacy(PharmacyRegistrationRequest request, MultipartFile license) {
        checkUserExists(request.getEmail(), request.getMobile());

        java.util.Map<String, String> mandatoryFields = new java.util.HashMap<>();
        mandatoryFields.put("Pharmacy Name", request.getPharmacyName());
        mandatoryFields.put("License Number", request.getLicenseNumber());

        java.util.Map<String, String> optionalFields = new java.util.HashMap<>();
        if (request.getAddress() != null) optionalFields.put("Address", request.getAddress());
        if (request.getExpiryDate() != null) optionalFields.put("Expiry Date", request.getExpiryDate());

        DocumentVerificationResult verification = license != null
                ? verificationService.verify(license, mandatoryFields, optionalFields)
                : buildSkippedResult("No license uploaded — pending manual review.");

        // Block registration if document OCR/verification explicitly failed
        if ("REJECTED".equals(verification.getStatus())) {
            throw new OcrVerificationException(
                "Registration failed. We could not verify the uploaded document. " +
                "Please upload a clear and valid document and try again."
            );
        }

        UserStatus userStatus = mapVerificationStatus(verification.getStatus());

        User user = new User();
        user.setRole(Role.PHARMACY);
        user.setStatus(userStatus);
        user.setFullName(request.getFullName());
        user.setEmail(request.getEmail());
        user.setMobile(request.getMobile());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setVerificationMetadata(verification);   // ← persist full pipeline result

        RoleSpecificDetails details = new RoleSpecificDetails();
        details.setLicenseNumber(request.getLicenseNumber());
        details.setPharmacyName(request.getPharmacyName());
        details.setAddress(request.getAddress());
        details.setExpiryDate(request.getExpiryDate());
        user.setRoleSpecificDetails(details);

        userRepository.save(user);

        String registrationMessage = buildRegistrationMessage("Pharmacy", verification, userStatus);
        return ApiResponse.<String>builder()
                .success(true)
                .message(registrationMessage)
                .data("User ID: " + user.getId()
                        + " | Verification Score: " + verification.getOverallScore()
                        + " | Status: " + verification.getStatus())
                .build();
    }

    // ── Helpers ───────────────────────────────────────────────────────────────

    /**
     * Maps the pipeline's string status to the UserStatus enum.
     * VERIFIED          → APPROVED (can log in immediately)
     * REVIEW_REQUIRED   → PENDING_VERIFICATION (admin must approve)
     * REJECTED          → PENDING_VERIFICATION (admin can reject/override)
     */
    private UserStatus mapVerificationStatus(String pipelineStatus) {
        return "VERIFIED".equals(pipelineStatus) ? UserStatus.APPROVED : UserStatus.PENDING_VERIFICATION;
    }

    /** Builds a user-friendly registration completion message. */
    private String buildRegistrationMessage(String role, DocumentVerificationResult result, UserStatus status) {
        if (status == UserStatus.APPROVED) {
            return role + " registered and verified successfully. You may log in now.";
        } else {
            return role + " registered. Your document is under review (score: "
                    + result.getOverallScore() + "/100). "
                    + "You will be notified once an admin approves your account.";
        }
    }

    /** Builds a placeholder result when no file was uploaded. */
    private DocumentVerificationResult buildSkippedResult(String remarks) {
        return DocumentVerificationResult.builder()
                .status("REVIEW_REQUIRED")
                .overallScore(0.0)
                .ocrScore(0.0)
                .sealDetected(false)
                .signatureDetected(false)
                .logoDetected(false)
                .documentQualityScore(0.0)
                .fieldMatchResults(new java.util.HashMap<>())
                .missingFields(new java.util.ArrayList<>())
                .mismatchedFields(new java.util.ArrayList<>())
                .reviewRemarks(remarks)
                .verifiedAt(new java.util.Date())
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
