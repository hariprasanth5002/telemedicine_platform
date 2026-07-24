package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PharmacyInventoryRepository extends MongoRepository<PharmacyInventory, String> {
    List<PharmacyInventory> findByPharmacyId(String pharmacyId);
    Optional<PharmacyInventory> findByPharmacyIdAndMedicineId(String pharmacyId, String medicineId);
}
