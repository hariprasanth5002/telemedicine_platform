package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PatientDoctorRelationshipRepository extends MongoRepository<PatientDoctorRelationship, String> {

    List<PatientDoctorRelationship> findByDoctorId(String doctorId);

    List<PatientDoctorRelationship> findByPatientId(String patientId);

    Optional<PatientDoctorRelationship> findByDoctorIdAndPatientId(String doctorId, String patientId);

    boolean existsByDoctorIdAndPatientId(String doctorId, String patientId);
}
