export const getStoredUser = () => {
  try { return JSON.parse(localStorage.getItem('user') || 'null'); }
  catch { return null; }
};

export const getRole = () => localStorage.getItem('userRole');

export const isAuthenticated = () => !!localStorage.getItem('token');

export const logout = () => {
  localStorage.removeItem('token');
  localStorage.removeItem('userRole');
  localStorage.removeItem('user');
};

// Maps each role to its home dashboard path
export const ROLE_HOME = {
  PATIENT:       '/patient/dashboard',
  DOCTOR:        '/doctor/dashboard',
  HEALTH_WORKER: '/health-worker/dashboard',
  PHARMACY:      '/pharmacy/dashboard',
  ADMIN:         '/admin/dashboard',
};
