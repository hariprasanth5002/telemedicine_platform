import api from './api';

export const uploadFile = async (file, entityType = 'MEDICAL_DOC', entityId = '') => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('entityType', entityType);
  formData.append('entityId', entityId);

  const res = await api.post('/files/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data;
};

export const getEntityFiles = async (entityId, entityType = 'MEDICAL_DOC') => {
  const res = await api.get(`/files/entity/${entityId}?entityType=${entityType}`);
  return res.data;
};
