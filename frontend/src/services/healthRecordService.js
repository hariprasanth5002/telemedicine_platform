/**
 * healthRecordService.js
 * Domain-based service for structured health records with offline IndexedDB support.
 */
import api from './api';
import {
  saveHealthRecordOffline,
  getOfflineHealthRecord,
  cacheServerHealthRecords,
  mergeHealthRecord,
} from '../offline/healthRecordOfflineService';

export const getPatientHealthRecords = async (patientId) => {
  if (!patientId) return { success: true, data: [] };

  const isLocalId = patientId.startsWith('LOCAL-PAT-');

  if (isLocalId || !navigator.onLine) {
    const offlineRec = await getOfflineHealthRecord(patientId);
    return {
      success: true,
      data: offlineRec ? [offlineRec] : [],
      offline: true,
    };
  }

  try {
    const res = await api.get(`/health-records/patient/${patientId}`);
    const records = res.data?.data || res.data || [];
    // Cache for offline use
    await cacheServerHealthRecords(patientId, Array.isArray(records) ? records : [records]);
    return res.data;
  } catch (err) {
    console.warn('Network error fetching health records, falling back to local cache:', err);
    const offlineRec = await getOfflineHealthRecord(patientId);
    return {
      success: true,
      data: offlineRec ? [offlineRec] : [],
      offline: true,
    };
  }
};

export const createHealthRecord = async (data) => {
  const patientId = data.patientId;
  const isLocalId = patientId && patientId.startsWith('LOCAL-PAT-');

  if (isLocalId || !navigator.onLine) {
    const saved = await saveHealthRecordOffline(patientId, data);
    return {
      success: true,
      data: saved,
      message: 'Health record saved locally (offline)',
      offline: true,
    };
  }

  try {
    const res = await api.post('/health-records', data);
    return res.data;
  } catch (err) {
    console.warn('Online createHealthRecord failed, saving to offline outbox:', err);
    const saved = await saveHealthRecordOffline(patientId, data);
    return {
      success: true,
      data: saved,
      message: 'Saved locally — will sync when connection returns',
      offline: true,
    };
  }
};

export const updateHealthRecord = async (id, data) => {
  const patientId = data.patientId;
  const isLocalId = (patientId && patientId.startsWith('LOCAL-PAT-')) || (id && id.startsWith('LOCAL-HR-'));

  if (isLocalId || !navigator.onLine) {
    const saved = await saveHealthRecordOffline(patientId, data, id);
    return {
      success: true,
      data: saved,
      message: 'Health record updated locally (offline)',
      offline: true,
    };
  }

  try {
    const res = await api.put(`/health-records/${id}`, data);
    return res.data;
  } catch (err) {
    console.warn('Online updateHealthRecord failed, saving to offline outbox:', err);
    const saved = await saveHealthRecordOffline(patientId, data, id);
    return {
      success: true,
      data: saved,
      message: 'Saved locally — will sync when connection returns',
      offline: true,
    };
  }
};
