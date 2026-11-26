package com.telemedicine.pharmacy;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.*;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
public class PharmacyService {

    @Autowired
    private PharmacyInventoryRepository inventoryRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    @Autowired
    private InvoiceRepository invoiceRepository;

    @Autowired
    private NotificationService notificationService;

    @Autowired
    private UserRepository userRepository;

    public ApiResponse<List<PharmacyInventory>> getInventory(String pharmacyId) {
        return ApiResponse.<List<PharmacyInventory>>builder()
                .success(true)
                .data(inventoryRepository.findByPharmacyId(pharmacyId))
                .build();
    }

    public ApiResponse<PharmacyInventory> saveInventoryItem(PharmacyInventory item, String pharmacyId) {
        item.setPharmacyId(pharmacyId);
        PharmacyInventory saved = inventoryRepository.save(item);
        return ApiResponse.<PharmacyInventory>builder().success(true).data(saved).build();
    }

    public ApiResponse<List<Prescription>> getPendingPrescriptions() {
        List<Prescription> list = prescriptionRepository.findByStatus("ISSUED");
        for (Prescription p : list) {
            populatePatientDetails(p);
        }
        return ApiResponse.<List<Prescription>>builder()
                .success(true)
                .data(list)
                .build();
    }

    private void populatePatientDetails(Prescription p) {
        if (p == null || p.getPatientId() == null) return;
        User user = userRepository.findById(p.getPatientId())
                .orElseGet(() -> userRepository.findByPatientId(p.getPatientId()).orElse(null));
        if (user != null) {
            p.setPatientName(user.getFullName());
            p.setDisplayPatientId(user.getPatientId() != null && !user.getPatientId().isBlank() ? user.getPatientId() : user.getId());
        } else {
            p.setDisplayPatientId(p.getPatientId());
        }
    }

    public ApiResponse<Invoice> dispensePrescription(String prescriptionId, String pharmacyId) {
        Prescription prescription = prescriptionRepository.findById(prescriptionId).orElseThrow();

        List<InvoiceItem> invoiceItems = new ArrayList<>();
        double grandTotal = 0.0;

        if (prescription.getMedicines() != null) {
            for (PrescribedItem item : prescription.getMedicines()) {
                item.setDispensed(true);

                // Auto-decrement inventory stock if match found
                Optional<PharmacyInventory> invOpt = inventoryRepository.findByPharmacyIdAndMedicineId(pharmacyId, item.getMedicineId());
                double unitPrice = 50.0; // Default price if unpriced
                if (invOpt.isPresent()) {
                    PharmacyInventory inv = invOpt.get();
                    unitPrice = inv.getSellingPrice() != null ? inv.getSellingPrice() : unitPrice;
                    int newQty = Math.max(0, inv.getStockQuantity() - (item.getDurationDays() != null ? item.getDurationDays() : 1));
                    inv.setStockQuantity(newQty);
                    inventoryRepository.save(inv);
                }

                int qty = item.getDurationDays() != null ? item.getDurationDays() : 1;
                double lineTotal = unitPrice * qty;
                grandTotal += lineTotal;

                invoiceItems.add(InvoiceItem.builder()
                        .medicineId(item.getMedicineId())
                        .medicineName(item.getBrandName() != null ? item.getBrandName() : item.getGenericName())
                        .quantity(qty)
                        .unitPrice(unitPrice)
                        .totalPrice(lineTotal)
                        .build());
            }
        }

        prescription.setStatus("DISPENSED");
        prescriptionRepository.save(prescription);

        Invoice invoice = Invoice.builder()
                .prescriptionId(prescriptionId)
                .patientId(prescription.getPatientId())
                .pharmacyId(pharmacyId)
                .items(invoiceItems)
                .subTotal(grandTotal)
                .tax(grandTotal * 0.05)
                .discount(0.0)
                .grandTotal(grandTotal * 1.05)
                .status("PAID")
                .paymentMethod("ONLINE")
                .issuedDate(LocalDateTime.now())
                .build();

        Invoice savedInvoice = invoiceRepository.save(invoice);

        notificationService.notifyMedicineDispensed(prescription.getPatientId(), savedInvoice.getId());

        return ApiResponse.<Invoice>builder().success(true).data(savedInvoice).build();
    }
}
