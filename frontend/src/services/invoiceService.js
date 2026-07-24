import api from './api';

export const getPatientInvoices = async () => {
  const res = await api.get('/invoices/patient/my');
  return res.data;
};

export const getPharmacyInvoices = async () => {
  const res = await api.get('/invoices/pharmacy/my');
  return res.data;
};

export const getInvoiceDetails = async (id) => {
  const res = await api.get(`/invoices/${id}`);
  return res.data;
};
