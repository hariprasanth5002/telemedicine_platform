package com.telemedicine.common.entity;

import com.telemedicine.common.entity.ConsultationRequest;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ConsultationRequestRepository extends MongoRepository<ConsultationRequest, String> {
    List<ConsultationRequest> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<ConsultationRequest> findByDoctorIdOrderByCreatedAtDesc(String doctorId);
    List<ConsultationRequest> findByDoctorIdAndStatusOrderByCreatedAtDesc(String doctorId, String status);
    List<ConsultationRequest> findByStatusOrderByCreatedAtDesc(String status);
}
