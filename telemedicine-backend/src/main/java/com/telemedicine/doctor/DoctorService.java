package com.telemedicine.doctor;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Locale;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class DoctorService {

    @Autowired private UserRepository userRepository;
    @Autowired private PatientDoctorRelationshipRepository relationshipRepository;

    // ── Doctor workspace: search ALL patients in the system ──────────────────

    /**
     * Returns all APPROVED patients in the system.
     * Doctors can search by name, email, or mobile to find any patient.
     */
    public ApiResponse<List<User>> searchAllPatients(String query) {
        List<User> patients = userRepository.findByRole(Role.PATIENT)
                .stream()
                .peek(u -> u.setPassword(null))
                .collect(Collectors.toList());

        if (query != null && !query.isBlank()) {
            String lq = query.toLowerCase(Locale.ROOT);
            patients = patients.stream()
                    .filter(u -> (u.getFullName() != null && u.getFullName().toLowerCase(Locale.ROOT).contains(lq))
                            || (u.getEmail() != null && u.getEmail().toLowerCase(Locale.ROOT).contains(lq))
                            || (u.getMobile() != null && u.getMobile().contains(lq))
                            || (u.getPatientId() != null && u.getPatientId().toLowerCase(Locale.ROOT).contains(lq)))
                    .collect(Collectors.toList());
        }

        return ApiResponse.<List<User>>builder().success(true).data(patients).build();
    }

    public ApiResponse<User> getPatientOverview(String patientId) {
        Optional<User> userOpt = userRepository.findById(patientId);
        if (userOpt.isEmpty()) {
            userOpt = userRepository.findByPatientId(patientId);
        }
        if (userOpt.isPresent() && userOpt.get().getRole() == Role.PATIENT) {
            User patient = userOpt.get();
            patient.setPassword(null);
            return ApiResponse.<User>builder().success(true).data(patient).build();
        }
        return ApiResponse.<User>builder().success(false).message("Patient not found").build();
    }

    // ── Patient-facing: discover approved doctors ────────────────────────────

    public ApiResponse<List<User>> discoverDoctors(String query, String specialization, String hospital, String district) {
        List<User> doctors = userRepository.findByRoleAndStatus(Role.DOCTOR, UserStatus.APPROVED)
                .stream()
                .peek(u -> u.setPassword(null))
                .collect(Collectors.toList());

        if (query != null && !query.isBlank()) {
            String lq = query.toLowerCase(Locale.ROOT);
            doctors = doctors.stream()
                    .filter(u -> (u.getFullName() != null && u.getFullName().toLowerCase(Locale.ROOT).contains(lq))
                            || (u.getRoleSpecificDetails() != null
                                && u.getRoleSpecificDetails().getSpecialization() != null
                                && u.getRoleSpecificDetails().getSpecialization().toLowerCase(Locale.ROOT).contains(lq)))
                    .collect(Collectors.toList());
        }

        if (specialization != null && !specialization.isBlank()) {
            doctors = doctors.stream()
                    .filter(u -> u.getRoleSpecificDetails() != null
                            && specialization.equalsIgnoreCase(u.getRoleSpecificDetails().getSpecialization()))
                    .collect(Collectors.toList());
        }

        if (hospital != null && !hospital.isBlank()) {
            doctors = doctors.stream()
                    .filter(u -> u.getRoleSpecificDetails() != null
                            && hospital.equalsIgnoreCase(u.getRoleSpecificDetails().getHospital()))
                    .collect(Collectors.toList());
        }

        if (district != null && !district.isBlank()) {
            doctors = doctors.stream()
                    .filter(u -> u.getRoleSpecificDetails() != null
                            && district.equalsIgnoreCase(u.getRoleSpecificDetails().getDistrict()))
                    .collect(Collectors.toList());
        }

        return ApiResponse.<List<User>>builder().success(true).data(doctors).build();
    }

    public ApiResponse<User> getDoctorProfile(String doctorId) {
        Optional<User> userOpt = userRepository.findById(doctorId);
        if (userOpt.isPresent() && userOpt.get().getRole() == Role.DOCTOR) {
            User doctor = userOpt.get();
            doctor.setPassword(null);
            return ApiResponse.<User>builder().success(true).data(doctor).build();
        }
        return ApiResponse.<User>builder().success(false).message("Doctor not found").build();
    }
}
