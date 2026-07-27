import api from './api';

// ── Patient Visit Endpoints ───────────────────────────────────────────────────

/** Patient requests a health worker visit */
export const requestHwVisit = (data) =>
  api.post('/hw-visits', data).then(r => r.data);

/** Patient gets all their visits (optionally filter by status) */
export const getPatientHwVisits = (status = '') => {
  const q = status ? '?status=' + status : '';
  return api.get('/hw-visits/patient/my' + q).then(r => r.data);
};

/** Patient accepts or declines a scheduled visit */
export const respondToHwVisit = (id, accepted, reason = '') =>
  api.post('/hw-visits/' + id + '/respond', { accepted, reason }).then(r => r.data);

/** Patient cancels a visit (only until day before) */
export const patientCancelHwVisit = (id, reason = '') =>
  api.post('/hw-visits/' + id + '/patient-cancel', { reason }).then(r => r.data);


// ── Health Worker Visit Endpoints ─────────────────────────────────────────────

/** Health Worker gets assigned requests / visits (optionally filter by status) */
export const getHwRequests = (status = '') => {
  const q = status ? '?status=' + status : '';
  return api.get('/hw-visits/hw/requests' + q).then(r => r.data);
};

/** Health Worker schedules a visit (assigns date + time) */
export const scheduleHwVisit = (id, scheduledDate, scheduledTime, hwInstructions = '') =>
  api.post('/hw-visits/' + id + '/schedule', {
    scheduledDate, scheduledTime, hwInstructions,
  }).then(r => r.data);

/** Health Worker reschedules a visit */
export const rescheduleHwVisit = (id, scheduledDate, scheduledTime, hwInstructions = '') =>
  api.post('/hw-visits/' + id + '/reschedule', {
    scheduledDate, scheduledTime, hwInstructions,
  }).then(r => r.data);

/** Health Worker cancels a visit */
export const hwCancelVisit = (id, reason = '') =>
  api.post('/hw-visits/' + id + '/hw-cancel', { reason }).then(r => r.data);

/** Health Worker updates status (EN_ROUTE, ARRIVED, IN_PROGRESS, COMPLETED, PATIENT_NOT_AVAILABLE) */
export const updateHwVisitStatus = (id, status) =>
  api.post('/hw-visits/' + id + '/status', { status }).then(r => r.data);

/** Health Worker gets daily planner visits for a specific date (YYYY-MM-DD) */
export const getHwDayPlan = (date) =>
  api.get('/hw-visits/hw/day-plan?date=' + date).then(r => r.data);

/** Health Worker gets existing visits on a date (to check conflicts when scheduling) */
export const getHwDateVisits = (date) =>
  api.get('/hw-visits/hw/date-visits?date=' + date).then(r => r.data);

/** Shared: get single visit details */
export const getHwVisitById = (id) =>
  api.get('/hw-visits/' + id).then(r => r.data);