/**
 * prescriptionService.js
 * Domain-based service for prescriptions.
 */
import api from './api';

export const getPatientPrescriptions = async (patientId) => {
  const res = await api.get(`/prescriptions/patient/${patientId}`);
  return res.data;
};

export const createPrescription = async (data) => {
  const res = await api.post('/prescriptions', data);
  return res.data;
};
