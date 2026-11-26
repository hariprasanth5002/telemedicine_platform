package com.telemedicine.appointment;

import com.telemedicine.common.entity.Appointment;
import com.telemedicine.common.entity.AppointmentRepository;
import com.telemedicine.dashboard.NotificationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * AppointmentScheduler
 *
 * Runs background jobs for appointments:
 * 1. Reminders (runs every minute)
 *    - 60-minute reminder (sent 55–65 mins before)
 *    - 10-minute reminder (sent 8–12 mins before)
 * 2. Auto-Cleanup (runs every hour)
 *    - Marks appointments as COMPLETED if they are 8 hours past their scheduled time.
 */
@Component
public class AppointmentScheduler {

    @Autowired private AppointmentRepository appointmentRepository;
    @Autowired private NotificationService notificationService;

    private final Set<String> sent60MinReminders = new HashSet<>();
    private final Set<String> sent10MinReminders = new HashSet<>();

    private static final DateTimeFormatter TIME_FORMATTER = new DateTimeFormatterBuilder()
            .parseCaseInsensitive()
            .appendPattern("h:mm a")
            .toFormatter(Locale.ENGLISH);

    /**
     * Reminders (every minute)
     */
    @Scheduled(cron = "0 * * * * *")
    public void sendAppointmentReminders() {
        LocalDate today = LocalDate.now();
        LocalTime now = LocalTime.now();

        List<Appointment> todayAppts = appointmentRepository
                .findByStatusInAndScheduledDate(List.of("CONFIRMED", "ONGOING"), today);

        for (Appointment appt : todayAppts) {
            if (appt.getScheduledTime() == null || appt.getScheduledTime().isBlank()) continue;

            LocalTime scheduledTime;
            try {
                scheduledTime = LocalTime.parse(appt.getScheduledTime(), TIME_FORMATTER);
            } catch (Exception e) {
                continue;
            }

            long minutesUntil = java.time.Duration.between(now, scheduledTime).toMinutes();

            // ── 60-minute reminder ───────────────
            if (minutesUntil >= 55 && minutesUntil <= 65 && !sent60MinReminders.contains(appt.getId())) {
                notificationService.notifyAppointmentReminder60Min(
                        appt.getDoctorId(), appt.getPatientId(), appt.getHealthWorkerId(),
                        appt.getId(), appt.getConsultationType(), appt.getScheduledTime()
                );
                sent60MinReminders.add(appt.getId());
            }

            // ── 10-minute reminder ───────────────
            if (minutesUntil >= 8 && minutesUntil <= 12 && !sent10MinReminders.contains(appt.getId())) {
                notificationService.notifyAppointmentReminder10Min(
                        appt.getDoctorId(), appt.getPatientId(), appt.getHealthWorkerId(),
                        appt.getId(), appt.getConsultationType(), appt.getScheduledTime()
                );
                sent10MinReminders.add(appt.getId());
            }
        }
    }

    /**
     * Cleanup (every minute)
     * Marks CONFIRMED appointments as EXPIRED if they are 30 mins past scheduled time.
     * Marks ONGOING appointments as COMPLETED if they are 8 hours past scheduled time.
     */
    @Scheduled(cron = "0 * * * * *")
    public void cleanupOldAppointments() {
        LocalDate today = LocalDate.now();
        LocalDateTime now = LocalDateTime.now();

        List<Appointment> pastAppts = appointmentRepository
                .findByStatusInAndScheduledDateLessThanEqual(List.of("CONFIRMED", "ONGOING"), today);

        for (Appointment appt : pastAppts) {
            if (appt.getScheduledTime() == null || appt.getScheduledTime().isBlank()) continue;

            LocalTime scheduledTime;
            try {
                scheduledTime = LocalTime.parse(appt.getScheduledTime(), TIME_FORMATTER);
            } catch (Exception e) {
                continue;
            }

            LocalDateTime scheduledDateTime = LocalDateTime.of(appt.getScheduledDate(), scheduledTime);

            if ("CONFIRMED".equals(appt.getStatus())) {
                LocalDateTime expireThreshold = scheduledDateTime.plusMinutes(30);
                if (now.isAfter(expireThreshold)) {
                    appt.setStatus("EXPIRED");
                    appt.setCancellationReason("Automatically expired: Not started within 30 minutes of scheduled time.");
                    appt.setCancelledBy("SYSTEM");
                    appointmentRepository.save(appt);
                    System.out.println("[AppointmentScheduler] Auto-expired unstarted appointment: " + appt.getId());
                }
            } else if ("ONGOING".equals(appt.getStatus())) {
                LocalDateTime completeThreshold = scheduledDateTime.plusHours(8);
                if (now.isAfter(completeThreshold)) {
                    appt.setStatus("COMPLETED");
                    appointmentRepository.save(appt);
                    System.out.println("[AppointmentScheduler] Auto-completed stale ongoing appointment: " + appt.getId());
                }
            }
        }
    }
}
