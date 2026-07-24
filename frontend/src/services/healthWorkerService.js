import api from './api';

export const registerPatientByHealthWorker = async (data) => {
  const res = await api.post('/health-worker/register-patient', data);
  return res.data;
};

export const logHealthWorkerVisit = async (data) => {
  const res = await api.post('/health-worker/visits', data);
  return res.data;
};

export const getMyHealthWorkerVisits = async () => {
  const res = await api.get('/health-worker/visits/my');
  return res.data;
};

export const getPatientHealthWorkerVisits = async (patientId) => {
  const res = await api.get(`/health-worker/visits/patient/${patientId}`);
  return res.data;
};

// Legacy support
export const requestHealthWorkerVisit = async (data) => {
  const res = await api.post('/health-worker-requests', data);
  return res.data;
};

export const getMyHealthWorkerRequests = async () => {
  const res = await api.get('/health-worker-requests/my');
  return res.data;
};
