package com.telemedicine.billing;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Invoice;
import com.telemedicine.common.entity.InvoiceRepository;
import com.telemedicine.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/invoices")
public class InvoiceController {

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private com.telemedicine.common.entity.UserRepository userRepository;

    @GetMapping("/patient/my")
    @PreAuthorize("hasRole('PATIENT')")
    public ResponseEntity<ApiResponse<List<Invoice>>> getPatientInvoices(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<Invoice> list = invoiceRepository.findByPatientIdOrderByIssuedDateDesc(userDetails.getId());
        list.forEach(this::populatePatientDetails);
        return ResponseEntity.ok(ApiResponse.<List<Invoice>>builder()
                .success(true)
                .data(list)
                .build());
    }

    @GetMapping("/pharmacy/my")
    @PreAuthorize("hasRole('PHARMACY')")
    public ResponseEntity<ApiResponse<List<Invoice>>> getPharmacyInvoices(
            @AuthenticationPrincipal UserDetailsImpl userDetails) {
        List<Invoice> list = invoiceRepository.findByPharmacyIdOrderByIssuedDateDesc(userDetails.getId());
        list.forEach(this::populatePatientDetails);
        return ResponseEntity.ok(ApiResponse.<List<Invoice>>builder()
                .success(true)
                .data(list)
                .build());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<Invoice>> getInvoiceById(@PathVariable String id) {
        Invoice invoice = invoiceRepository.findById(id).orElse(null);
        if (invoice != null) {
            populatePatientDetails(invoice);
        }
        return ResponseEntity.ok(ApiResponse.<Invoice>builder().success(invoice != null).data(invoice).build());
    }

    private void populatePatientDetails(Invoice inv) {
        if (inv == null || inv.getPatientId() == null) return;
        com.telemedicine.common.entity.User user = userRepository.findById(inv.getPatientId())
                .orElseGet(() -> userRepository.findByPatientId(inv.getPatientId()).orElse(null));
        if (user != null) {
            inv.setPatientName(user.getFullName());
            inv.setDisplayPatientId(user.getPatientId() != null && !user.getPatientId().isBlank() ? user.getPatientId() : user.getId());
        } else {
            inv.setDisplayPatientId(inv.getPatientId());
        }
    }
}
