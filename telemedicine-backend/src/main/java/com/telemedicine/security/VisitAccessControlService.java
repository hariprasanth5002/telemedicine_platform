package com.telemedicine.security;

import com.telemedicine.common.entity.HealthWorkerRequestRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.List;

/**
 * Enforces backend authorization for health worker access to patient records.
 *
 * Write-access window:
 *   A health worker may modify a patient's records ONLY on the scheduledDate
 *   of a CONFIRMED/EN_ROUTE/ARRIVED/IN_PROGRESS visit (00:00–23:59 that day).
 *
 * Read-access:
 *   A health worker may VIEW a patient's records if any visit (any status)
 *   exists between them.
 */
@Service("visitAccessControl")
public class VisitAccessControlService {

    private static final List<String> WRITE_STATUSES =
            List.of("CONFIRMED", "EN_ROUTE", "ARRIVED", "IN_PROGRESS");

    @Autowired
    private HealthWorkerRequestRepository visitRepo;

    /**
     * Write access: HW has an active visit with this patient today.
     */
    public boolean canModifyPatientRecord(String hwId, String patientId) {
        if (hwId == null || patientId == null) return false;
        return visitRepo.existsByHealthWorkerIdAndPatientIdAndScheduledDateAndStatusIn(
                hwId, patientId, LocalDate.now(), WRITE_STATUSES);
    }

    /**
     * Read access: any visit relationship exists.
     */
    public boolean canViewPatient(String hwId, String patientId) {
        if (hwId == null || patientId == null) return false;
        return visitRepo.existsByHealthWorkerIdAndPatientId(hwId, patientId);
    }

    /**
     * Convenience method — same as canModifyPatientRecord, explicit name for clarity.
     */
    public boolean hasActiveTodayVisit(String hwId, String patientId) {
        return canModifyPatientRecord(hwId, patientId);
    }
}
