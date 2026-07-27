package com.telemedicine.common.entity;

import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface AppointmentRepository extends MongoRepository<Appointment, String> {
    List<Appointment> findByPatientIdOrderByAppointmentDateDesc(String patientId);
    List<Appointment> findByDoctorIdOrderByAppointmentDateDesc(String doctorId);
    List<Appointment> findByDoctorIdAndAppointmentDate(String doctorId, LocalDate date);
    List<Appointment> findByDoctorIdAndStatusOrderByAppointmentDateDesc(String doctorId, String status);
    List<Appointment> findByHealthWorkerIdOrderByAppointmentDateDesc(String healthWorkerId);
    boolean existsByDoctorIdAndPatientIdAndStatus(String doctorId, String patientId, String status);
    boolean existsByDoctorIdAndPatientId(String doctorId, String patientId);
}
