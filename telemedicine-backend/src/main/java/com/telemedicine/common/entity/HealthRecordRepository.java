package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface HealthRecordRepository extends MongoRepository<HealthRecord, String> {
    Optional<HealthRecord> findByPatientId(String patientId);
    List<HealthRecord> findByPatientIdOrderByRecordDateDesc(String patientId);
    List<HealthRecord> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<HealthRecord> findByDoctorIdOrderByRecordDateDesc(String doctorId);
    List<HealthRecord> findByPatientIdAndDoctorIdOrderByRecordDateDesc(String patientId, String doctorId);
    List<HealthRecord> findByIdIn(List<String> ids);
    Optional<HealthRecord> findByConsultationId(String consultationId);
}
