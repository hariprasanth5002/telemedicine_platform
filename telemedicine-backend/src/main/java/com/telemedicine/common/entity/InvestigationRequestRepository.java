package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InvestigationRequestRepository extends MongoRepository<InvestigationRequest, String> {
    List<InvestigationRequest> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<InvestigationRequest> findByConsultationId(String consultationId);
    List<InvestigationRequest> findByDoctorIdOrderByCreatedAtDesc(String doctorId);
}
