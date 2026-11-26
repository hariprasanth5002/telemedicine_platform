package com.telemedicine.ml.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MLPredictionRepository extends MongoRepository<MLPrediction, String> {
    List<MLPrediction> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<MLPrediction> findByPatientIdAndDiseaseOrderByCreatedAtDesc(String patientId, String disease);
}
