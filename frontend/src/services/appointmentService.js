import api from './api';

// ── Patient ───────────────────────────────────────────────────────────────────

/** Submit a new appointment request to a doctor */
export const requestAppointment = (data) =>
  api.post('/appointments', data).then(r => r.data);

/** Get all of the logged-in patient's appointments */
export const getPatientAppointments = () =>
  api.get('/appointments/patient/my').then(r => r.data);

/** Patient confirms (accepted=true) or declines (accepted=false) a scheduled slot */
export const respondToAppointment = (id, accepted, reason = '') =>
  api.post(`/appointments/${id}/respond`, { accepted, reason }).then(r => r.data);

/** Patient cancels — only allowed until day before */
export const patientCancelAppointment = (id, reason = '') =>
  api.post(`/appointments/${id}/patient-cancel`, { reason }).then(r => r.data);

// ── Doctor ────────────────────────────────────────────────────────────────────

/** Get all of the logged-in doctor's appointments; optionally filter by status */
export const getDoctorAppointments = (status = '') => {
  const params = status ? `?status=${status}` : '';
  return api.get(`/appointments/doctor/my${params}`).then(r => r.data);
};

/** Doctor assigns a date, time and optional instructions to a REQUESTED appointment */
export const scheduleAppointment = (id, scheduledDate, scheduledTime, doctorInstructions = '') =>
  api.post(`/appointments/${id}/schedule`, {
    scheduledDate, scheduledTime, doctorInstructions,
  }).then(r => r.data);

/** Doctor reschedules a CONFIRMED or PENDING_PATIENT_CONFIRMATION appointment */
export const rescheduleAppointment = (id, scheduledDate, scheduledTime, doctorInstructions = '') =>
  api.post(`/appointments/${id}/reschedule`, {
    scheduledDate, scheduledTime, doctorInstructions,
  }).then(r => r.data);

/** Doctor marks CONFIRMED → ONGOING */
export const startAppointment = (id) =>
  api.post(`/appointments/${id}/start`).then(r => r.data);

/** Doctor marks ONGOING → COMPLETED */
export const completeAppointment = (id) =>
  api.post(`/appointments/${id}/complete`).then(r => r.data);

/** Doctor cancels at any time */
export const doctorCancelAppointment = (id, reason = '') =>
  api.post(`/appointments/${id}/doctor-cancel`, { reason }).then(r => r.data);

/** Doctor: today's appointments */
export const getDoctorTodayAppointments = () =>
  api.get('/appointments/doctor/today').then(r => r.data);

/** Doctor: upcoming confirmed/ongoing appointments */
export const getDoctorUpcomingAppointments = () =>
  api.get('/appointments/doctor/upcoming').then(r => r.data);

/** Doctor: appointments for a specific date (ISO string YYYY-MM-DD) */
export const getDoctorDaySchedule = (date) =>
  api.get(`/appointments/doctor/schedule/day?date=${date}`).then(r => r.data);

/** Doctor: weekly schedule — provide Monday of the week (ISO string) */
export const getDoctorWeekSchedule = (weekStart) =>
  api.get(`/appointments/doctor/schedule/week?weekStart=${weekStart}`).then(r => r.data);

/**
 * Doctor: existing active appointments on a given date.
 * Used when opening the schedule modal to show existing commitments.
 */
export const getDoctorDateAppointments = (date) =>
  api.get(`/appointments/doctor/date-appointments?date=${date}`).then(r => r.data);

// ── Shared ────────────────────────────────────────────────────────────────────

export const getAppointmentById = (id) =>
  api.get(`/appointments/${id}`).then(r => r.data);

/** Get secure video room name (enforces time constraints & auth) */
export const getVideoRoomName = (id) =>
  api.get(`/appointments/${id}/video-room`).then(r => r.data);
