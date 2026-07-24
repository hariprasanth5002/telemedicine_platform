import api from './api';

export const orderInvestigation = async (data) => {
  const res = await api.post('/investigations', data);
  return res.data;
};

export const getPatientInvestigations = async (patientId) => {
  const res = await api.get(`/investigations/patient/${patientId}`);
  return res.data;
};

export const attachResultFile = async (id, fileId) => {
  const res = await api.patch(`/investigations/${id}/upload-result`, { fileId });
  return res.data;
};

export const updateInvestigationStatus = async (id, status) => {
  const res = await api.patch(`/investigations/${id}/status`, { status });
  return res.data;
};
