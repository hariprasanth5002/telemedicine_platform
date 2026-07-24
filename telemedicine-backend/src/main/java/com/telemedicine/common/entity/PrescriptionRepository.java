package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PrescriptionRepository extends MongoRepository<Prescription, String> {
    List<Prescription> findByPatientIdOrderByPrescriptionDateDesc(String patientId);
    List<Prescription> findByDoctorIdOrderByPrescriptionDateDesc(String doctorId);
    List<Prescription> findByConsultationId(String consultationId);
    List<Prescription> findByStatus(String status);
}
