import api from './api';

// ── Health Worker field operations (legacy — HW-initiated visits) ─────────────

export const registerPatientByHealthWorker = (data) =>
  api.post('/health-worker/register-patient', data).then(r => r.data);

export const logHealthWorkerVisit = (data) =>
  api.post('/health-worker/visits', data).then(r => r.data);

export const getMyHealthWorkerVisits = () =>
  api.get('/health-worker/visits/my').then(r => r.data);

export const getPatientHealthWorkerVisits = (patientId) =>
  api.get(`/health-worker/visits/patient/${patientId}`).then(r => r.data);

// ── Patient: visit request submission & tracking ──────────────────────────────

/** Patient submits a new visit request */
export const requestHealthWorkerVisit = (data) =>
  api.post('/health-worker-requests', data).then(r => r.data);

/** Patient gets all their own visit requests */
export const getMyHealthWorkerRequests = () =>
  api.get('/health-worker-requests/my').then(r => r.data);

/** Patient confirms (accepted=true) or declines (accepted=false) a scheduled slot */
export const respondToVisit = (id, accepted, reason = '') =>
  api.post(`/health-worker-requests/${id}/respond`, { accepted, reason }).then(r => r.data);

/** Patient cancels — only allowed until day before */
export const patientCancelVisit = (id, reason = '') =>
  api.post(`/health-worker-requests/${id}/patient-cancel`, { reason }).then(r => r.data);

// ── Health Worker: request management ────────────────────────────────────────

/** HW: all their assigned requests, optionally filtered by status */
export const getHwVisitRequests = (status = '') =>
  api.get(`/health-worker-requests/hw/my${status ? `?status=${status}` : ''}`).then(r => r.data);

/** HW: unassigned REQUESTED visits available to claim */
export const getUnassignedVisitRequests = () =>
  api.get('/health-worker-requests/hw/unassigned').then(r => r.data);

/** HW schedules a visit */
export const scheduleVisit = (id, scheduledDate, scheduledTime, hwInstructions = '') =>
  api.post(`/health-worker-requests/${id}/schedule`, {
    scheduledDate, scheduledTime, hwInstructions,
  }).then(r => r.data);

/** HW reschedules */
export const rescheduleVisit = (id, scheduledDate, scheduledTime, hwInstructions = '') =>
  api.post(`/health-worker-requests/${id}/reschedule`, {
    scheduledDate, scheduledTime, hwInstructions,
  }).then(r => r.data);

/** HW marks en route */
export const markEnRoute = (id) =>
  api.post(`/health-worker-requests/${id}/en-route`).then(r => r.data);

/** HW marks arrived */
export const markArrived = (id) =>
  api.post(`/health-worker-requests/${id}/arrived`).then(r => r.data);

/** HW starts the visit */
export const startVisit = (id) =>
  api.post(`/health-worker-requests/${id}/start`).then(r => r.data);

/** HW completes the visit */
export const completeVisit = (id, visitNotes = '') =>
  api.post(`/health-worker-requests/${id}/complete`, { visitNotes }).then(r => r.data);

/** HW marks patient not available */
export const markPatientNotAvailable = (id) =>
  api.post(`/health-worker-requests/${id}/not-available`).then(r => r.data);

/** HW cancels a visit */
export const hwCancelVisit = (id, reason = '') =>
  api.post(`/health-worker-requests/${id}/hw-cancel`, { reason }).then(r => r.data);

// ── Health Worker: schedule / planner queries ─────────────────────────────────

/** HW: daily schedule (ISO date string YYYY-MM-DD) */
export const getHwDaySchedule = (date) =>
  api.get(`/health-worker-requests/hw/schedule/day?date=${date}`).then(r => r.data);

/** HW: weekly schedule (ISO Monday date) */
export const getHwWeekSchedule = (weekStart) =>
  api.get(`/health-worker-requests/hw/schedule/week?weekStart=${weekStart}`).then(r => r.data);

/** HW: upcoming confirmed/active visits */
export const getHwUpcomingVisits = () =>
  api.get('/health-worker-requests/hw/upcoming').then(r => r.data);

/** HW: existing active visits on a date — for conflict display in scheduling modal */
export const getHwDateVisits = (date) =>
  api.get(`/health-worker-requests/hw/date-visits?date=${date}`).then(r => r.data);

// ── Shared ────────────────────────────────────────────────────────────────────

export const getVisitById = (id) =>
  api.get(`/health-worker-requests/${id}`).then(r => r.data);
