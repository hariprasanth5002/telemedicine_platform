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

import java.time.LocalDate;
import java.util.List;

/**
 * Enforces backend authorization rules for doctor access to patient records.
 *
 * Write-access window:
 *   A doctor may modify a patient's records ONLY on the scheduledDate of a
 *   CONFIRMED or ONGOING appointment (00:00–23:59 on that date).
 *
 * Read-access:
 *   A doctor may VIEW a patient's records if any appointment (any status)
 *   or past consultation exists between them.
 */
@Service("appointmentSecurity")
public class AppointmentSecurityService {

    /** Statuses that grant same-day write access */
    private static final List<String> WRITE_STATUSES = List.of("CONFIRMED", "ONGOING");

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private ConsultationRepository consultationRepository;
    @Autowired private HealthRecordRepository healthRecordRepository;
    @Autowired private PrescriptionRepository prescriptionRepository;

    // ─────────────────────────────────────────────────────────────────────────
    // Core access-control checks
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Write access: doctor has a CONFIRMED or ONGOING appointment with this
     * patient whose scheduledDate equals today.
     */
    public boolean canModifyPatientRecord(String doctorId, String patientId) {
        if (doctorId == null || patientId == null) return false;
        return appointmentRepository.existsByDoctorIdAndPatientIdAndScheduledDateAndStatusIn(
                doctorId, patientId, LocalDate.now(), WRITE_STATUSES);
    }

    /**
     * Read access: doctor may view the patient if any appointment exists
     * between them, or any past consultation.
     */
    public boolean canViewPatient(String doctorId, String patientId) {
        if (doctorId == null || patientId == null) return false;
        if (appointmentRepository.existsByDoctorIdAndPatientId(doctorId, patientId)) return true;
        return consultationRepository.existsByDoctorIdAndPatientId(doctorId, patientId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Entity-level checks (delegated from controller @PreAuthorize)
    // ─────────────────────────────────────────────────────────────────────────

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

    // ─────────────────────────────────────────────────────────────────────────
    // Appointment-level checks (used in appointment management)
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Returns true if this doctor has an active (CONFIRMED or ONGOING)
     * appointment with this patient today — convenience check for UI gating.
     */
    public boolean hasActiveTodayAppointment(String doctorId, String patientId) {
        return canModifyPatientRecord(doctorId, patientId);
    }
}
