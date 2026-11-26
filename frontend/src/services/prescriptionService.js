/**
 * prescriptionService.js
 * Domain-based service for prescriptions.
 */
import api from './api';

export const getPatientPrescriptions = async (patientId) => {
  const res = await api.get(`/prescriptions/patient/${patientId}`);
  return res.data;
};

export const getPrescriptionById = async (id) => {
  const res = await api.get(`/prescriptions/${id}`);
  return res.data;
};

export const createPrescription = async (data) => {
  const res = await api.post('/prescriptions', data);
  return res.data;
};

export const updatePrescription = async (id, data) => {
  const res = await api.put(`/prescriptions/${id}`, data);
  return res.data;
};

export const deletePrescription = async (id) => {
  const res = await api.delete(`/prescriptions/${id}`);
  return res.data;
};
