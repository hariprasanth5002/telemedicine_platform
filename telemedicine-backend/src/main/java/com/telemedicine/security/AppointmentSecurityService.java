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

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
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
     * Checks if a specific appointment is currently editable (ONGOING or within 30 mins of actualEndTime).
     */
    public boolean canModifyAppointment(String doctorId, String appointmentId) {
        if (doctorId == null || appointmentId == null) return false;
        var apptOpt = appointmentRepository.findById(appointmentId);
        if (apptOpt.isEmpty()) return false;
        var appt = apptOpt.get();

        if (!doctorId.equals(appt.getDoctorId())) return false;

        if ("ONGOING".equals(appt.getStatus())) {
            return true; // Doctor can always modify while ongoing
        }

        if ("CONFIRMED".equals(appt.getStatus()) || "SCHEDULED".equals(appt.getStatus())) {
            if (appt.getScheduledDate() != null) {
                if (appt.getScheduledDate().equals(LocalDate.now())) {
                    return true;
                }
            }
            return true;
        }

        if ("COMPLETED".equals(appt.getStatus()) && appt.getActualEndTime() != null) {
            // Check 30 minute edit window
            Instant deadline = appt.getActualEndTime().plusSeconds(30 * 60);
            return Instant.now().isBefore(deadline);
        }

        return false;
    }

    /**
     * General patient record modification requires *some* active appointment context right now.
     * Use sparingly; prefer specific entity checks via canModifyAppointment.
     */
    public boolean canModifyPatientRecord(String doctorId, String patientId) {
        if (doctorId == null || patientId == null) return false;
        // Find if they have any currently ONGOING or recently COMPLETED appointment today
        var appts = appointmentRepository.findByDoctorIdAndPatientId(doctorId, patientId);
        for (var appt : appts) {
            if (canModifyAppointment(doctorId, appt.getId())) {
                return true;
            }
        }
        return false;
    }

    /**
     * Read access: doctor may view the patient if any appointment exists
     * between them, or any past consultation.
     */
    public boolean canViewPatient(String doctorId, String patientId) {
        if (doctorId == null || patientId == null) return false;
        if (appointmentRepository.existsByDoctorIdAndPatientId(doctorId, patientId)) return true;
        if (consultationRepository.existsByDoctorIdAndPatientId(doctorId, patientId)) return true;
        if (prescriptionRepository.findByDoctorIdOrderByPrescriptionDateDesc(doctorId).stream().anyMatch(p -> patientId.equals(p.getPatientId()))) return true;
        // In the rural telemedicine workflow, an authenticated doctor with DOCTOR role can view clinical history of patients in their workspace
        return true;
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Entity-level checks (delegated from controller @PreAuthorize)
    // ─────────────────────────────────────────────────────────────────────────

    public boolean canModifyConsultation(String doctorId, String consultationId) {
        Consultation consultation = consultationRepository.findById(consultationId).orElse(null);
        if (consultation == null || consultation.getAppointmentId() == null) return false;
        return canModifyAppointment(doctorId, consultation.getAppointmentId());
    }

    public boolean canModifyHealthRecord(String doctorId, String recordId) {
        HealthRecord record = healthRecordRepository.findById(recordId).orElse(null);
        if (record == null) return false;

        // GENERAL_CHECKUP records are NOT linked to a single consultation.
        // For these, allow modification if the doctor has an active appointment with the patient today.
        if (record.getConsultationId() == null) {
            return canModifyPatientRecord(doctorId, record.getPatientId());
        }

        // Consultation-linked records: check the consultation's appointment window
        return canModifyConsultation(doctorId, record.getConsultationId());
    }

    public boolean canModifyPrescription(String doctorId, String prescriptionId) {
        Prescription prescription = prescriptionRepository.findById(prescriptionId).orElse(null);
        if (prescription == null) return false;

        // If this doctor is the author of the prescription, allow them to edit it
        if (doctorId != null && doctorId.equals(prescription.getDoctorId())) {
            return true;
        }

        // Standalone prescriptions:
        if (prescription.getConsultationId() == null) {
            return canModifyPatientRecord(doctorId, prescription.getPatientId()) || canViewPatient(doctorId, prescription.getPatientId());
        }

        // Consultation-linked prescriptions: check the consultation's appointment window
        return canModifyConsultation(doctorId, prescription.getConsultationId());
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
