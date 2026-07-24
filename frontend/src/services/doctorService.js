import api from './api';

/**
 * Discover approved doctors (accessible to any logged-in user: patient, health worker, etc.)
 */
export const discoverDoctors = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.query) params.append('query', filters.query);
  if (filters.specialization) params.append('specialization', filters.specialization);
  if (filters.hospital) params.append('hospital', filters.hospital);
  if (filters.district) params.append('district', filters.district);
  const res = await api.get(`/doctor/discover?${params.toString()}`);
  return res.data;
};

export const getDoctorProfile = async (doctorId) => {
  const res = await api.get(`/doctor/${doctorId}/profile`);
  return res.data;
};

/**
 * Doctor-side: search ALL patients in the system.
 * Requires DOCTOR role.
 */
export const searchPatients = async (query = '') => {
  const params = query ? `?query=${encodeURIComponent(query)}` : '';
  const res = await api.get(`/doctor/patients${params}`);
  return res.data;
};

export const getPatientOverview = async (patientId) => {
  const res = await api.get(`/doctor/patients/${patientId}`);
  return res.data;
};
