import api from './api';

export const getPharmacyInventory = async () => {
  const res = await api.get('/pharmacy/inventory');
  return res.data;
};

export const addPharmacyInventory = async (item) => {
  const res = await api.post('/pharmacy/inventory', item);
  return res.data;
};

export const getPendingPrescriptions = async () => {
  const res = await api.get('/pharmacy/prescriptions/pending');
  return res.data;
};

export const dispensePrescription = async (prescriptionId) => {
  const res = await api.post(`/pharmacy/prescriptions/${prescriptionId}/dispense`);
  return res.data;
};
