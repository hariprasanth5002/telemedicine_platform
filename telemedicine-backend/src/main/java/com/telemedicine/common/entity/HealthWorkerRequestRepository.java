package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HealthWorkerRequestRepository extends MongoRepository<HealthWorkerRequest, String> {
    List<HealthWorkerRequest> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<HealthWorkerRequest> findByHealthWorkerIdOrderByCreatedAtDesc(String healthWorkerId);
    List<HealthWorkerRequest> findByStatusOrderByCreatedAtDesc(String status);
}
