package com.telemedicine.pharmacy;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Invoice;
import com.telemedicine.common.entity.PharmacyInventory;
import com.telemedicine.common.entity.Prescription;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/pharmacy")
public class PharmacyController {

    @Autowired
    private PharmacyService pharmacyService;

    @GetMapping("/inventory")
    @PreAuthorize("hasRole('PHARMACY')")
    public ResponseEntity<ApiResponse<List<PharmacyInventory>>> getInventory(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(pharmacyService.getInventory(userDetails.getId()));
    }

    @PostMapping("/inventory")
    @PreAuthorize("hasRole('PHARMACY')")
    public ResponseEntity<ApiResponse<PharmacyInventory>> addInventory(
            @RequestBody PharmacyInventory item,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(pharmacyService.saveInventoryItem(item, userDetails.getId()));
    }

    @GetMapping("/prescriptions/pending")
    @PreAuthorize("hasRole('PHARMACY')")
    public ResponseEntity<ApiResponse<List<Prescription>>> getPendingPrescriptions() {
        return ResponseEntity.ok(pharmacyService.getPendingPrescriptions());
    }

    @PostMapping("/prescriptions/{id}/dispense")
    @PreAuthorize("hasRole('PHARMACY')")
    public ResponseEntity<ApiResponse<Invoice>> dispensePrescription(
            @PathVariable String id,
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        return ResponseEntity.ok(pharmacyService.dispensePrescription(id, userDetails.getId()));
    }
}
