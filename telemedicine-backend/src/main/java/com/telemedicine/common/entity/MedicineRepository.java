package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MedicineRepository extends MongoRepository<Medicine, String> {
    List<Medicine> findByBrandNameContainingIgnoreCaseOrGenericNameContainingIgnoreCase(String brand, String generic);
    List<Medicine> findByDosageForm(String dosageForm);
}
