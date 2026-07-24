import axios from 'axios';

const api = axios.create({
    baseURL: 'http://localhost:8080/api/v1',
    headers: {
        'Content-Type': 'application/json',
    },
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

export const loginUser = async (credentials) => {
    const response = await api.post('/auth/login', credentials);
    return response.data;
};

export const registerPatient = async (data) => {
    const response = await api.post('/auth/register/patient', data);
    return response.data;
};

export const registerDoctor = async (data, file) => {
    const formData = new FormData();
    formData.append('data', JSON.stringify(data));
    formData.append('file', file);
    
    const response = await api.post('/auth/register/doctor', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

export const registerHealthWorker = async (data, file) => {
    const formData = new FormData();
    formData.append('data', JSON.stringify(data));
    formData.append('file', file);
    
    const response = await api.post('/auth/register/healthworker', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

export const registerPharmacy = async (data, file) => {
    const formData = new FormData();
    formData.append('data', JSON.stringify(data));
    formData.append('file', file);
    
    const response = await api.post('/auth/register/pharmacy', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

export default api;
