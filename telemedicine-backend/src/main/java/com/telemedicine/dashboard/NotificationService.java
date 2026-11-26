package com.telemedicine.dashboard;

import com.telemedicine.common.entity.Notification;
import com.telemedicine.common.entity.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.util.Date;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private com.telemedicine.common.entity.UserRepository userRepository;

    // ─────────────────────────────────────────────────────────────────────────
    // Core builder
    // ─────────────────────────────────────────────────────────────────────────

    public void createNotification(String userId, String title, String message,
                                   String type, String relatedEntityId) {
        Notification notification = Notification.builder()
                .userId(userId)
                .title(title)
                .message(message)
                .type(type)
                .read(false)
                .relatedEntityId(relatedEntityId)
                .createdAt(new Date())
                .build();
        notificationRepository.save(notification);
    }

    public void notifyAllHealthWorkersNewVisitRequest(String patientId, String visitId) {
        try {
            userRepository.findByRole(com.telemedicine.common.entity.Role.HEALTH_WORKER).forEach(hw -> {
                notifyNewVisitRequest(hw.getId(), patientId, visitId);
            });
        } catch (Exception e) {
            // ignore if notification fails
        }
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Appointment lifecycle notifications
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Step 1 — Patient submits request → notify doctor.
     */
    public void notifyNewAppointmentRequest(String doctorId, String patientId, String appointmentId) {
        createNotification(
                doctorId,
                "New Appointment Request",
                "A patient has submitted a new appointment request. Review and schedule a time.",
                "APPOINTMENT_REQUEST",
                appointmentId
        );
    }

    /**
     * Step 2 — Doctor schedules → notify patient to confirm.
     */
    public void notifyAppointmentScheduled(String patientId, String doctorId, String appointmentId,
                                           LocalDate date, String time) {
        createNotification(
                patientId,
                "Appointment Scheduled — Action Required",
                "Your doctor has scheduled your appointment for "
                        + formatDate(date) + " at " + time
                        + ". Please confirm or decline.",
                "APPOINTMENT_SCHEDULED",
                appointmentId
        );
    }

    /**
     * Step 3a — Patient confirms → notify doctor.
     */
    public void notifyPatientConfirmed(String doctorId, String patientId, String appointmentId,
                                       LocalDate date, String time) {
        createNotification(
                doctorId,
                "Appointment Confirmed by Patient",
                "The patient has confirmed the appointment on "
                        + formatDate(date) + " at " + time + ".",
                "APPOINTMENT_CONFIRMED",
                appointmentId
        );
    }

    /**
     * Step 3b — Patient declines → notify doctor.
     */
    public void notifyPatientDeclined(String doctorId, String patientId, String appointmentId) {
        createNotification(
                doctorId,
                "Appointment Declined by Patient",
                "The patient has declined the scheduled appointment. The time slot is now free.",
                "APPOINTMENT_DECLINED",
                appointmentId
        );
    }

    /**
     * Step 4 — Doctor starts appointment → notify patient.
     */
    public void notifyAppointmentOngoing(String patientId, String appointmentId) {
        createNotification(
                patientId,
                "Your Appointment Has Started",
                "The doctor has started your appointment session.",
                "APPOINTMENT_ONGOING",
                appointmentId
        );
    }

    /**
     * Step 5 — Appointment completed → notify patient.
     */
    public void notifyAppointmentCompleted(String patientId, String appointmentId) {
        createNotification(
                patientId,
                "Appointment Completed",
                "Your consultation has been completed. You can now view your prescription and reports.",
                "APPOINTMENT_COMPLETED",
                appointmentId
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Video Consultation specific notifications
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Video consultation confirmed — sent to BOTH doctor and patient.
     * Informs them the video room is ready and how to join.
     */
    public void notifyVideoConsultationConfirmed(String doctorId, String patientId,
                                                  String appointmentId, LocalDate date, String time) {
        // Notify patient
        createNotification(
                patientId,
                "Video Consultation Confirmed ✓",
                "Your video consultation has been confirmed for " + formatDate(date) + " at " + time
                        + ". You will be able to join 10 minutes before the scheduled time.",
                "VIDEO_CONSULTATION_CONFIRMED",
                appointmentId
        );
        // Notify doctor
        createNotification(
                doctorId,
                "Video Consultation Confirmed ✓",
                "A patient has confirmed a video consultation on " + formatDate(date) + " at " + time
                        + ". The secure room will be available 15 minutes before the scheduled time.",
                "VIDEO_CONSULTATION_CONFIRMED",
                appointmentId
        );
    }

    /**
     * Reminder — 60 minutes before an appointment (all types).
     */
    public void notifyAppointmentReminder60Min(String doctorId, String patientId, String hwId,
                                                String appointmentId, String consultationType, String time) {
        
        String typeLabel = formatConsultationType(consultationType);
        
        createNotification(
                patientId,
                "Upcoming " + typeLabel + " — 1 Hour Reminder",
                "Your " + typeLabel.toLowerCase() + " is scheduled at " + time + ". Please be prepared.",
                "APPOINTMENT_REMINDER_60MIN",
                appointmentId
        );

        if (doctorId != null && !doctorId.isBlank()) {
            createNotification(
                    doctorId,
                    "Upcoming " + typeLabel + " — 1 Hour Reminder",
                    "You have a " + typeLabel.toLowerCase() + " at " + time + ".",
                    "APPOINTMENT_REMINDER_60MIN",
                    appointmentId
            );
        }

        if (hwId != null && !hwId.isBlank()) {
            createNotification(
                    hwId,
                    "Upcoming " + typeLabel + " — 1 Hour Reminder",
                    "You are assigned to a " + typeLabel.toLowerCase() + " at " + time + ".",
                    "APPOINTMENT_REMINDER_60MIN",
                    appointmentId
            );
        }
    }

    /**
     * Reminder — 10 minutes before an appointment (all types).
     */
    public void notifyAppointmentReminder10Min(String doctorId, String patientId, String hwId,
                                                String appointmentId, String consultationType, String time) {
        
        String typeLabel = formatConsultationType(consultationType);
        
        createNotification(
                patientId,
                "Your " + typeLabel + " Starts in 10 Minutes!",
                "Your " + typeLabel.toLowerCase() + " at " + time + " is starting soon.",
                "APPOINTMENT_REMINDER_10MIN",
                appointmentId
        );

        if (doctorId != null && !doctorId.isBlank()) {
            createNotification(
                    doctorId,
                    "Your " + typeLabel + " Starts in 10 Minutes!",
                    "Your " + typeLabel.toLowerCase() + " at " + time + " is starting soon.",
                    "APPOINTMENT_REMINDER_10MIN",
                    appointmentId
            );
        }

        if (hwId != null && !hwId.isBlank()) {
            createNotification(
                    hwId,
                    "Your " + typeLabel + " Starts in 10 Minutes!",
                    "Your assigned " + typeLabel.toLowerCase() + " at " + time + " is starting soon.",
                    "APPOINTMENT_REMINDER_10MIN",
                    appointmentId
            );
        }
    }
    
    private String formatConsultationType(String type) {
        if (type == null) return "Appointment";
        switch (type) {
            case "VIDEO_CONSULTATION": return "Video Consultation";
            case "CLINIC_VISIT": return "Clinic Visit";
            case "HOME_VISIT": return "Home Visit";
            default: return "Appointment";
        }
    }

    /**
     * Video consultation has begun — notify both participants.
     */
    public void notifyVideoConsultationStarted(String doctorId, String patientId, String appointmentId) {
        createNotification(
                patientId,
                "Video Consultation Has Started",
                "Your doctor has joined the video consultation room. Please join now.",
                "VIDEO_CONSULTATION_STARTED",
                appointmentId
        );
        // Also notify doctor themselves (visible in notification panel as confirmation)
        createNotification(
                doctorId,
                "Video Session Active",
                "You have started the video consultation. The patient has been notified to join.",
                "VIDEO_CONSULTATION_STARTED",
                appointmentId
        );
    }

    /**
     * Video consultation completed — notify both doctor and patient.
     */
    public void notifyVideoConsultationCompleted(String doctorId, String patientId, String appointmentId) {
        createNotification(
                patientId,
                "Video Consultation Completed",
                "Your video consultation has ended. The diagnosis, prescription, and consultation notes are now available in your health records.",
                "VIDEO_CONSULTATION_COMPLETED",
                appointmentId
        );
        createNotification(
                doctorId,
                "Video Consultation Completed",
                "The video consultation has been closed and the consultation record has been saved and locked.",
                "VIDEO_CONSULTATION_COMPLETED",
                appointmentId
        );
    }

    /**
     * Doctor reschedules → notify patient to confirm new slot.
     */
    public void notifyAppointmentRescheduled(String patientId, String doctorId, String appointmentId,
                                             LocalDate date, String time) {
        createNotification(
                patientId,
                "Appointment Rescheduled — Action Required",
                "Your doctor has rescheduled your appointment to "
                        + formatDate(date) + " at " + time
                        + ". Please confirm or decline the new time.",
                "APPOINTMENT_RESCHEDULED",
                appointmentId
        );
    }

    /**
     * Patient cancels → notify doctor.
     */
    public void notifyAppointmentCancelledByPatient(String doctorId, String patientId,
                                                     String appointmentId, String reason) {
        String msg = "A patient has cancelled their appointment.";
        if (reason != null && !reason.isBlank()) msg += " Reason: " + reason;
        createNotification(
                doctorId,
                "Appointment Cancelled by Patient",
                msg,
                "APPOINTMENT_CANCELLED",
                appointmentId
        );
    }

    /**
     * Doctor cancels → notify patient.
     */
    public void notifyAppointmentCancelledByDoctor(String patientId, String doctorId,
                                                    String appointmentId, String reason) {
        String msg = "Your appointment has been cancelled by the doctor.";
        if (reason != null && !reason.isBlank()) msg += " Reason: " + reason;
        msg += " You may submit a new appointment request.";
        createNotification(
                patientId,
                "Appointment Cancelled by Doctor",
                msg,
                "APPOINTMENT_CANCELLED",
                appointmentId
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Other platform notifications (unchanged)
    // ─────────────────────────────────────────────────────────────────────────

    public void notifyPrescriptionCreated(String patientId, String prescriptionId) {
        createNotification(patientId, "New Prescription Issued",
                "Your doctor issued a new prescription.", "PRESCRIPTION_ISSUED", prescriptionId);
    }

    public void notifyMedicineDispensed(String patientId, String invoiceId) {
        createNotification(patientId, "Medicines Dispensed",
                "Pharmacy has dispensed your medicines. Bill is ready.", "MEDICINE_DISPENSED", invoiceId);
    }

    public void notifyVitalsLogged(String doctorId, String patientName, String visitId) {
        createNotification(doctorId, "Field Vitals Recorded",
                "Health Worker recorded new vitals for " + patientName + ".", "FIELD_VITALS", visitId);
    }

    public void notifyConsultationCreated(String patientId, String consultationId) {
        createNotification(patientId, "Consultation Started",
                "Your doctor has started a consultation session.", "CONSULTATION_CREATED", consultationId);
    }

    public void notifyReportUploaded(String patientId, String uploaderName, String recordId) {
        createNotification(patientId, "Medical Report Uploaded",
                uploaderName + " uploaded a new medical document to your health records.",
                "REPORT_UPLOADED", recordId);
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Legacy helpers kept for backward compat
    // ─────────────────────────────────────────────────────────────────────────

    /** @deprecated Use notifyNewAppointmentRequest instead */
    public void notifyAppointmentBooked(String patientId, String doctorId, String appointmentId) {
        notifyNewAppointmentRequest(doctorId, patientId, appointmentId);
    }

    /** @deprecated Use specific notification methods instead */
    public void notifyAppointmentStatus(String patientId, String status, String appointmentId) {
        createNotification(patientId, "Appointment " + status,
                "Your appointment status has been updated to " + status.toLowerCase() + ".",
                "APPOINTMENT_STATUS", appointmentId);
    }

    /** @deprecated Use notifyPatientConfirmed instead */
    public void notifyAppointmentAccepted(String patientId, String appointmentId) {
        createNotification(patientId, "Appointment Confirmed",
                "Your appointment has been confirmed. Please prepare for your visit.",
                "APPOINTMENT_CONFIRMED", appointmentId);
    }


    // ─────────────────────────────────────────────────────────────────────────
    // Health Worker Visit lifecycle notifications
    // ─────────────────────────────────────────────────────────────────────────

    /**
     * Step 1 — Patient submits visit request → notify health worker.
     */
    public void notifyNewVisitRequest(String hwId, String patientId, String visitId) {
        createNotification(
                hwId,
                "New Visit Request",
                "A patient has submitted a new visit request. Review and schedule a time.",
                "VISIT_REQUEST",
                visitId
        );
    }

    /**
     * Step 2 — Health Worker schedules visit → notify patient to confirm.
     */
    public void notifyVisitScheduled(String patientId, String hwId, String visitId,
                                     LocalDate date, String time) {
        createNotification(
                patientId,
                "Visit Scheduled — Action Required",
                "Your health worker has scheduled a visit for "
                        + formatDate(date) + " at " + time
                        + ". Please confirm or decline.",
                "VISIT_SCHEDULED",
                visitId
        );
    }

    /**
     * Step 3a — Patient confirms → notify health worker.
     */
    public void notifyPatientVisitConfirmed(String hwId, String patientId, String visitId,
                                            LocalDate date, String time) {
        createNotification(
                hwId,
                "Visit Confirmed by Patient",
                "The patient has confirmed the visit on "
                        + formatDate(date) + " at " + time + ".",
                "VISIT_CONFIRMED",
                visitId
        );
    }

    public void notifyVisitConfirmedByPatient(String hwId, String patientId, String visitId,
                                               LocalDate date, String time) {
        notifyPatientVisitConfirmed(hwId, patientId, visitId, date, time);
    }

    /**
     * Step 3b — Patient declines → notify health worker.
     */
    public void notifyPatientVisitDeclined(String hwId, String patientId, String visitId) {
        createNotification(
                hwId,
                "Visit Declined by Patient",
                "The patient has declined the scheduled visit. The time slot is now free.",
                "VISIT_DECLINED",
                visitId
        );
    }

    public void notifyVisitDeclinedByPatient(String hwId, String patientId, String visitId) {
        notifyPatientVisitDeclined(hwId, patientId, visitId);
    }

    public void notifyVisitEnRoute(String patientId, String visitId) {
        createNotification(patientId,
                "Health Worker On the Way",
                "Your health worker is now en route to your location.",
                "HW_VISIT_EN_ROUTE", visitId);
    }

    public void notifyVisitArrived(String patientId, String visitId) {
        createNotification(patientId,
                "Health Worker Has Arrived",
                "Your health worker has arrived at your location.",
                "HW_VISIT_ARRIVED", visitId);
    }

    public void notifyVisitCompleted(String patientId, String visitId) {
        createNotification(patientId,
                "Visit Completed",
                "Your health worker visit has been completed.",
                "HW_VISIT_COMPLETED", visitId);
    }

    public void notifyPatientNotAvailable(String patientId, String hwId, String visitId) {
        createNotification(patientId,
                "Visit Attempt — Patient Not Available",
                "The health worker attempted to visit but you were not available. Please reschedule.",
                "HW_VISIT_NOT_AVAILABLE", visitId);
    }


    /**
     * Patient cancels → notify health worker.
     */
    public void notifyVisitCancelledByPatient(String hwId, String patientId,
                                               String visitId, String reason) {
        String msg = "A patient has cancelled their visit request.";
        if (reason != null && !reason.isBlank()) msg += " Reason: " + reason;
        createNotification(
                hwId,
                "Visit Cancelled by Patient",
                msg,
                "VISIT_CANCELLED",
                visitId
        );
    }

    /**
     * Health Worker cancels → notify patient.
     */
    public void notifyVisitCancelledByHW(String patientId, String hwId,
                                          String visitId, String reason) {
        String msg = "Your scheduled visit has been cancelled by the health worker.";
        if (reason != null && !reason.isBlank()) msg += " Reason: " + reason;
        msg += " You may submit a new visit request.";
        createNotification(
                patientId,
                "Visit Cancelled by Health Worker",
                msg,
                "VISIT_CANCELLED",
                visitId
        );
    }

    /**
     * Health Worker reschedules → notify patient to confirm new slot.
     */
    public void notifyVisitRescheduled(String patientId, String hwId, String visitId,
                                       LocalDate date, String time) {
        createNotification(
                patientId,
                "Visit Rescheduled — Action Required",
                "Your health worker has rescheduled the visit to "
                        + formatDate(date) + " at " + time
                        + ". Please confirm or decline the new time.",
                "VISIT_RESCHEDULED",
                visitId
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // Utility
    // ─────────────────────────────────────────────────────────────────────────

    private String formatDate(LocalDate date) {
        if (date == null) return "TBD";
        return date.getDayOfMonth() + " "
                + date.getMonth().getDisplayName(java.time.format.TextStyle.SHORT,
                        java.util.Locale.ENGLISH)
                + " " + date.getYear();
    }
}

