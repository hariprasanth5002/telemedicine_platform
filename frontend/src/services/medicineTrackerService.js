import api from './api';

export const logDose = async (data) => {
  const res = await api.post('/medicine-tracker', data);
  return res.data;
};

export const getTodayDoses = async () => {
  const res = await api.get('/medicine-tracker/today');
  return res.data;
};

export const getPatientDoseLogs = async (patientId) => {
  const res = await api.get(`/medicine-tracker/patient/${patientId}`);
  return res.data;
};
