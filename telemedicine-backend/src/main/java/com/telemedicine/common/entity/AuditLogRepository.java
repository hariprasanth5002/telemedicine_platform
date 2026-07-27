package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface AuditLogRepository extends MongoRepository<AuditLog, String> {
    List<AuditLog> findByPatientIdOrderByTimestampDesc(String patientId);
    List<AuditLog> findByDoctorIdOrderByTimestampDesc(String doctorId);
    List<AuditLog> findByAppointmentIdOrderByTimestampDesc(String appointmentId);
    List<AuditLog> findByActionOrderByTimestampDesc(String action);
}