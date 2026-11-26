import api from './api';

/**
 * Fetch LiveKit access token, server URL, and room name for an appointment.
 * @param {string} appointmentId 
 * @returns {Promise<{token: string, serverUrl: string, roomName: string}>}
 */
export const getVideoToken = async (appointmentId) => {
  const response = await api.get(`/video/token?appointmentId=${appointmentId}`);
  return response.data?.data;
};
