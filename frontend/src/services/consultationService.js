/**
 * consultationService.js
 * Domain-based service for consultations and consultation requests.
 * Used by both patient and doctor pages; roles are enforced by the backend.
 */
import api from './api';

// ── Patient: book a consultation ────────────────────────────────────────────
export const bookConsultationRequest = async (data) => {
  const res = await api.post('/consultation-requests', data);
  return res.data;
};

// ── Patient: view history ───────────────────────────────────────────────────
export const getMyConsultationRequests = async () => {
  const res = await api.get('/consultation-requests/my');
  return res.data;
};

// ── Doctor: view a specific patient's consultations ─────────────────────────
export const getPatientConsultations = async (patientId) => {
  const res = await api.get(`/consultations/patient/${patientId}`);
  return res.data;
};

// ── Doctor: manage consultations ────────────────────────────────────────────
export const getDoctorConsultations = async () => {
  const res = await api.get('/consultations/doctor/my');
  return res.data;
};

export const getDoctorQueue = async () => {
  const res = await api.get('/consultations/doctor/queue');
  return res.data;
};

export const getDoctorPendingRequests = async () => {
  const res = await api.get('/consultation-requests/doctor/pending');
  return res.data;
};

export const updateConsultationRequestStatus = async (requestId, status) => {
  const res = await api.patch(`/consultation-requests/${requestId}/status`, { status });
  return res.data;
};

// Patient: view own consultations (uses JWT identity, no patientId in URL)
export const getMyConsultations = async () => {
  const res = await api.get('/consultations/my');
  return res.data;
};

// Doctor: create consultation for a specific patient
export const createConsultation = async (patientId, data) => {
  const res = await api.post(`/consultations/patient/${patientId}`, data);
  // Return the inner data object so callers can do newConsultation.id directly
  return res.data?.data || res.data;
};

// Doctor: update an existing consultation
export const updateConsultation = async (consultationId, data) => {
  const res = await api.put(`/consultations/${consultationId}`, data);
  return res.data;
};
