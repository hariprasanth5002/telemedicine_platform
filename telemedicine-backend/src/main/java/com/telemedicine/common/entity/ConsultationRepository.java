package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ConsultationRepository extends MongoRepository<Consultation, String> {
    List<Consultation> findByPatientIdOrderByConsultationDateDesc(String patientId);
    List<Consultation> findByDoctorIdOrderByConsultationDateDesc(String doctorId);
    Consultation findFirstByPatientIdOrderByConsultationDateDesc(String patientId);
    List<Consultation> findByDoctorIdAndStatusOrderByConsultationDateDesc(String doctorId, String status);
    List<Consultation> findByStatusOrderByConsultationDateDesc(String status);
    boolean existsByDoctorIdAndPatientId(String doctorId, String patientId);
}
