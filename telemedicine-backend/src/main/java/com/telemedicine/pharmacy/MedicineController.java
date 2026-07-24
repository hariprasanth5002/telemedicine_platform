package com.telemedicine.pharmacy;

import com.telemedicine.common.dto.ApiResponse;
import com.telemedicine.common.entity.Medicine;
import com.telemedicine.common.entity.MedicineRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/medicines")
public class MedicineController {

    @Autowired
    private MedicineRepository medicineRepository;

    @GetMapping
    public ResponseEntity<ApiResponse<List<Medicine>>> searchMedicines(@RequestParam(required = false) String query) {
        if (query != null && !query.trim().isEmpty()) {
            return ResponseEntity.ok(ApiResponse.<List<Medicine>>builder()
                    .success(true)
                    .data(medicineRepository.findByBrandNameContainingIgnoreCaseOrGenericNameContainingIgnoreCase(query, query))
                    .build());
        }
        return ResponseEntity.ok(ApiResponse.<List<Medicine>>builder()
                .success(true)
                .data(medicineRepository.findAll())
                .build());
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Medicine>> createMedicine(@RequestBody Medicine medicine) {
        Medicine saved = medicineRepository.save(medicine);
        return ResponseEntity.ok(ApiResponse.<Medicine>builder().success(true).data(saved).build());
    }
}
