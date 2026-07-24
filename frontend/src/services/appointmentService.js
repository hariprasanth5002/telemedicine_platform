import api from './api';

export const createAppointment = async (data) => {
  const res = await api.post('/appointments', data);
  return res.data;
};

export const getPatientAppointments = async () => {
  const res = await api.get('/appointments/patient/my');
  return res.data;
};

export const getDoctorAppointments = async (status = '', date = '') => {
  const params = new URLSearchParams();
  if (status) params.append('status', status);
  if (date) params.append('date', date);
  const res = await api.get(`/appointments/doctor/my?${params.toString()}`);
  return res.data;
};

export const updateAppointmentStatus = async (id, status, cancellationReason = '') => {
  const res = await api.patch(`/appointments/${id}/status`, { status, cancellationReason });
  return res.data;
};
