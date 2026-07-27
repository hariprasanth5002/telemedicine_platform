package com.telemedicine.security;

import com.telemedicine.common.entity.AppointmentRepository;
import com.telemedicine.common.entity.Consultation;
import com.telemedicine.common.entity.ConsultationRepository;
import com.telemedicine.common.entity.HealthRecord;
import com.telemedicine.common.entity.HealthRecordRepository;
import com.telemedicine.common.entity.Prescription;
import com.telemedicine.common.entity.PrescriptionRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

@Service("appointmentSecurity")
public class AppointmentSecurityService {

    @Autowired
    private AppointmentRepository appointmentRepository;

    @Autowired
    private ConsultationRepository consultationRepository;

    @Autowired
    private HealthRecordRepository healthRecordRepository;

    @Autowired
    private PrescriptionRepository prescriptionRepository;

    /**
     * Doctors can modify patient records ONLY when they have an ACTIVE appointment.
     */
    public boolean canModifyPatientRecord(String doctorId, String patientId) {
        if (patientId == null || doctorId == null) return false;
        return appointmentRepository.existsByDoctorIdAndPatientIdAndStatus(doctorId, patientId, "ACTIVE");
    }

    /**
     * Doctors can view a patient if they have ANY appointment (past/present/future)
     * OR a past consultation with them.
     */
    public boolean canViewPatient(String doctorId, String patientId) {
        if (patientId == null || doctorId == null) return false;
        if (appointmentRepository.existsByDoctorIdAndPatientId(doctorId, patientId)) {
            return true;
        }
        return consultationRepository.existsByDoctorIdAndPatientId(doctorId, patientId);
    }

    public boolean canModifyConsultation(String doctorId, String consultationId) {
        Consultation consultation = consultationRepository.findById(consultationId).orElse(null);
        if (consultation == null) return false;
        return canModifyPatientRecord(doctorId, consultation.getPatientId());
    }

    public boolean canModifyHealthRecord(String doctorId, String recordId) {
        HealthRecord record = healthRecordRepository.findById(recordId).orElse(null);
        if (record == null) return false;
        return canModifyPatientRecord(doctorId, record.getPatientId());
    }

    public boolean canModifyPrescription(String doctorId, String prescriptionId) {
        Prescription prescription = prescriptionRepository.findById(prescriptionId).orElse(null);
        if (prescription == null) return false;
        return canModifyPatientRecord(doctorId, prescription.getPatientId());
    }
}
