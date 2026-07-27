package com.telemedicine.dashboard;

import com.telemedicine.common.entity.Notification;
import com.telemedicine.common.entity.NotificationRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.Date;

@Service
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    public void createNotification(String userId, String title, String message, String type, String relatedEntityId) {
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

    public void notifyAppointmentBooked(String patientId, String doctorId, String appointmentId) {
        createNotification(doctorId, "New Appointment Request", "A patient requested an appointment.", "APPOINTMENT_REQUEST", appointmentId);
    }

    public void notifyAppointmentStatus(String patientId, String status, String appointmentId) {
        createNotification(patientId, "Appointment " + status, "Your appointment has been " + status.toLowerCase() + ".", "APPOINTMENT_STATUS", appointmentId);
    }

    public void notifyPrescriptionCreated(String patientId, String prescriptionId) {
        createNotification(patientId, "New Prescription Issued", "Your doctor issued a new prescription.", "PRESCRIPTION_ISSUED", prescriptionId);
    }

    public void notifyMedicineDispensed(String patientId, String invoiceId) {
        createNotification(patientId, "Medicines Dispensed", "Pharmacy has dispensed your medicines. Bill is ready.", "MEDICINE_DISPENSED", invoiceId);
    }

    public void notifyVitalsLogged(String doctorId, String patientName, String visitId) {
        createNotification(doctorId, "Field Vitals Recorded", "Health Worker recorded new vitals for " + patientName + ".", "FIELD_VITALS", visitId);
    }

    public void notifyConsultationCreated(String patientId, String consultationId) {
        createNotification(patientId, "Consultation Started", "Your doctor has started a consultation session.", "CONSULTATION_CREATED", consultationId);
    }

    public void notifyReportUploaded(String patientId, String uploaderName, String recordId) {
        createNotification(patientId, "Medical Report Uploaded", uploaderName + " uploaded a new medical document to your health records.", "REPORT_UPLOADED", recordId);
    }

    public void notifyAppointmentAccepted(String patientId, String appointmentId) {
        createNotification(patientId, "Appointment Accepted", "Your appointment has been accepted by the doctor. Please prepare for your visit.", "APPOINTMENT_ACCEPTED", appointmentId);
    }

    public void notifyAppointmentCompleted(String patientId, String appointmentId) {
        createNotification(patientId, "Appointment Completed", "Your consultation has been completed. You can now view your prescription and reports.", "APPOINTMENT_COMPLETED", appointmentId);
    }
}
