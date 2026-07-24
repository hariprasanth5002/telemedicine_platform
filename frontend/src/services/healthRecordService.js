/**
 * healthRecordService.js
 * Domain-based service for structured health records.
 */
import api from './api';

export const getPatientHealthRecords = async (patientId) => {
  const res = await api.get(`/health-records/patient/${patientId}`);
  return res.data;
};

export const createHealthRecord = async (data) => {
  const res = await api.post('/health-records', data);
  return res.data;
};

export const updateHealthRecord = async (id, data) => {
  const res = await api.put(`/health-records/${id}`, data);
  return res.data;
};
