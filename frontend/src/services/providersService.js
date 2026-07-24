/**
 * providersService.js
 * Patient-facing service to discover health workers and pharmacies.
 * Uses the /api/v1/users/providers/* endpoints which are accessible
 * to any authenticated user.
 */
import api from './api';

/**
 * Get current user's own profile (any role).
 */
export const getMyProfile = async () => {
  const res = await api.get('/users/me');
  return res.data;
};

/**
 * Discover approved health workers.
 * @param {object} filters - { query, district }
 */
export const discoverHealthWorkers = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.query) params.append('query', filters.query);
  if (filters.district) params.append('district', filters.district);
  const res = await api.get(`/users/providers/health-workers?${params.toString()}`);
  return res.data;
};

/**
 * Discover approved pharmacies.
 * @param {object} filters - { query, district }
 */
export const discoverPharmacies = async (filters = {}) => {
  const params = new URLSearchParams();
  if (filters.query) params.append('query', filters.query);
  if (filters.district) params.append('district', filters.district);
  const res = await api.get(`/users/providers/pharmacies?${params.toString()}`);
  return res.data;
};

/**
 * Get a specific provider's public profile.
 */
export const getProviderProfile = async (providerId) => {
  const res = await api.get(`/users/providers/${providerId}`);
  return res.data;
};
