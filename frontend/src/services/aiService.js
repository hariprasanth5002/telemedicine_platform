import api from './api';

/**
 * Sends a message to the AI Medical Assistant endpoint.
 *
 * @param {string} message User question or health query
 * @param {string} [targetModel] The disease model context
 * @param {object} [collectedData] Form data collected from the user
 * @returns {Promise<{reply: string, provider: string, timestamp: string, missingFeatures: Array, targetModel: string, isEmergency: boolean}>}
 */
export const sendChatMessage = async (message, targetModel = null, collectedData = null, selectedPatientId = null) => {
  const payload = { message };
  if (targetModel) payload.targetModel = targetModel;
  if (collectedData) payload.collectedData = collectedData;
  if (selectedPatientId) payload.selectedPatientId = selectedPatientId;
  const response = await api.post('/ai/chat', payload);
  return response.data;
};
