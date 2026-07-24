package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface HealthWorkerVisitRepository extends MongoRepository<HealthWorkerVisit, String> {
    List<HealthWorkerVisit> findByPatientIdOrderByVisitDateDesc(String patientId);
    List<HealthWorkerVisit> findByHealthWorkerIdOrderByVisitDateDesc(String healthWorkerId);
    List<HealthWorkerVisit> findByVisitStatus(String visitStatus);
}
