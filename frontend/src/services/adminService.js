import api from './api';

export const getAdminStats = async () => {
  const res = await api.get('/admin/stats');
  return res.data;
};

export const getPendingVerifications = async () => {
  const res = await api.get('/admin/pending-verifications');
  return res.data;
};

export const updateVerificationStatus = async (userId, status) => {
  const res = await api.patch(`/admin/verify/${userId}`, { status });
  return res.data;
};
