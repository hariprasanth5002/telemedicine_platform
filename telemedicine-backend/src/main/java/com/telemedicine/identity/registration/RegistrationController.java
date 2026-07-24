package com.telemedicine.identity.registration;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.identity.registration.dto.DoctorRegistrationRequest;
import com.telemedicine.identity.registration.dto.HealthWorkerRegistrationRequest;
import com.telemedicine.identity.registration.dto.PatientRegistrationRequest;
import com.telemedicine.identity.registration.dto.PharmacyRegistrationRequest;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/auth/register")
public class RegistrationController {

    @Autowired
    private RegistrationService registrationService;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @PostMapping("/patient")
    public ResponseEntity<ApiResponse<String>> registerPatient(@Valid @RequestBody PatientRegistrationRequest request) {
        return ResponseEntity.ok(registrationService.registerPatient(request));
    }

    @PostMapping(value = "/doctor", consumes = {"application/json"})
    public ResponseEntity<ApiResponse<String>> registerDoctorJson(@Valid @RequestBody DoctorRegistrationRequest request) throws Exception {
        return ResponseEntity.ok(registrationService.registerDoctor(request, null));
    }

    @PostMapping(value = "/doctor", consumes = {"multipart/form-data"})
    public ResponseEntity<ApiResponse<String>> registerDoctor(
            @RequestPart("data") String data,
            @RequestPart(value = "file", required = false) MultipartFile file) throws Exception {
        DoctorRegistrationRequest request = objectMapper.readValue(data, DoctorRegistrationRequest.class);
        return ResponseEntity.ok(registrationService.registerDoctor(request, file));
    }

    @PostMapping(value = "/healthworker", consumes = {"application/json"})
    public ResponseEntity<ApiResponse<String>> registerHealthWorkerJson(@Valid @RequestBody HealthWorkerRegistrationRequest request) throws Exception {
        return ResponseEntity.ok(registrationService.registerHealthWorker(request, null));
    }

    @PostMapping(value = "/healthworker", consumes = {"multipart/form-data"})
    public ResponseEntity<ApiResponse<String>> registerHealthWorker(
            @RequestPart("data") String data,
            @RequestPart(value = "file", required = false) MultipartFile file) throws Exception {
        HealthWorkerRegistrationRequest request = objectMapper.readValue(data, HealthWorkerRegistrationRequest.class);
        return ResponseEntity.ok(registrationService.registerHealthWorker(request, file));
    }

    @PostMapping(value = "/pharmacy", consumes = {"application/json"})
    public ResponseEntity<ApiResponse<String>> registerPharmacyJson(@Valid @RequestBody PharmacyRegistrationRequest request) throws Exception {
        return ResponseEntity.ok(registrationService.registerPharmacy(request, null));
    }

    @PostMapping(value = "/pharmacy", consumes = {"multipart/form-data"})
    public ResponseEntity<ApiResponse<String>> registerPharmacy(
            @RequestPart("data") String data,
            @RequestPart(value = "file", required = false) MultipartFile file) throws Exception {
        PharmacyRegistrationRequest request = objectMapper.readValue(data, PharmacyRegistrationRequest.class);
        return ResponseEntity.ok(registrationService.registerPharmacy(request, file));
    }
}
