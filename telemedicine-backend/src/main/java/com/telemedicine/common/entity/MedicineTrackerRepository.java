package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface MedicineTrackerRepository extends MongoRepository<MedicineTracker, String> {
    List<MedicineTracker> findByPatientIdAndLogDate(String patientId, LocalDate logDate);
    List<MedicineTracker> findByPatientIdOrderByLoggedAtDesc(String patientId);
}
