import db from './db';
import { enqueueOperation } from './outboxService';
import { getStoredUser, getRole } from '../utils/auth';
import { normalizePatient } from '../utils/patientNormalizer';
import { generatePermanentPatientId, generateLocalId } from '../utils/patientIdGenerator';

export { generatePermanentPatientId, generateLocalId };

/**
 * Registers a patient offline.
 *
 * 1. Generates permanent patientId (e.g. PAT-7K4M9X2Q).
 * 2. Generates internal localId (e.g. LOCAL-PAT-20260818-A7F3).
 * 3. Saves complete patient record into IndexedDB.
 * 4. Queues exactly one CREATE operation in the outbox.
 * 5. Returns the complete patient with permanent patientId ready for user display.
 */
export const registerPatientOffline = async (formData) => {
  const patientId = generatePermanentPatientId();
  const localId = generateLocalId();
  const user = getStoredUser() || {};
  const role = getRole() || 'HEALTH_WORKER';

  const patientRecord = {
    // Primary key for IndexedDB
    localId,
    localPatientId: localId,

    // Permanent public patient identity
    patientId,
    displayId: patientId,

    // Server IDs (attached after sync)
    serverId: null,
    serverPatientId: null,
    mongoId: null,

    // Demographic and contact information
    fullName: formData.fullName || '',
    firstName: formData.firstName || (formData.fullName ? formData.fullName.split(' ')[0] : ''),
    lastName: formData.lastName || (formData.fullName ? formData.fullName.split(' ').slice(1).join(' ') : ''),
    email: formData.email || '',
    mobile: formData.mobile || formData.phone || '',
    phone: formData.phone || formData.mobile || '',
    gender: formData.gender || 'Male',
    address: formData.address || '',
    dateOfBirth: formData.dateOfBirth || null,
    bloodGroup: formData.bloodGroup || '',
    roleSpecificDetails: {
      gender: formData.gender || 'Male',
      address: formData.address || '',
      bloodGroup: formData.bloodGroup || '',
      dateOfBirth: formData.dateOfBirth || null,
    },

    // Synchronization state
    syncStatus: 'PENDING',
    syncError: null,
    registeredOffline: true,
    createdBy: user.id || user.userId || 'offline_hw',
    createdByRole: role,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  // 1. Save patient to IndexedDB
  await db.offlinePatients.put(patientRecord);

  // 2. Initialize baseline health record locally
  const initialHealthRecord = {
    id: `LOCAL-HR-${Date.now()}`,
    patientId,
    localId,
    localPatientId: localId,
    serverPatientId: null,
    type: 'GENERAL_CHECKUP',
    vitals: {
      height: formData.height ? parseFloat(formData.height) : null,
      weight: formData.weight ? parseFloat(formData.weight) : null,
      bloodGroup: formData.bloodGroup || null,
      bloodPressure: formData.bloodPressure || null,
      pulse: formData.pulse ? parseInt(formData.pulse, 10) : null,
      temperature: formData.temperature ? parseFloat(formData.temperature) : null,
      oxygenSaturation: formData.oxygenSaturation ? parseFloat(formData.oxygenSaturation) : null,
      sugar: formData.sugar ? parseFloat(formData.sugar) : null,
    },
    allergies: formData.allergies
      ? (Array.isArray(formData.allergies) ? formData.allergies : [formData.allergies])
      : [],
    medicalConditions: formData.medicalConditions
      ? (Array.isArray(formData.medicalConditions) ? formData.medicalConditions : [formData.medicalConditions])
      : [],
    syncStatus: 'PENDING',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await db.offlineHealthRecords.put(initialHealthRecord);

  // 3. Queue single CREATE operation in Outbox
  const outboxItem = await enqueueOperation({
    entityType: 'PATIENT',
    entityId: localId,
    patientId,
    localId,
    operation: 'CREATE',
    payload: {
      ...formData,
      patientId,
      localId,
      initialVitals: initialHealthRecord.vitals,
    },
  });

  patientRecord.operationId = outboxItem.operationId;
  await db.offlinePatients.update(localId, { operationId: outboxItem.operationId });

  console.log(`[PATIENT] Registered offline: ${patientRecord.fullName} with permanent ID ${patientId}`);

  return {
    patient: patientRecord,
    patientId,
    localId,
    outboxItem,
  };
};

/**
 * Get all offline/cached patients from IndexedDB.
 */
export const getOfflinePatients = async () => {
  return await db.offlinePatients.orderBy('createdAt').reverse().toArray();
};

/**
 * Lookup patient by permanent patientId, internal localId, or MongoDB _id.
 */
export const getPatientById = async (id) => {
  if (!id) return null;

  // 1. Permanent patientId (PAT-XXXXXXXX)
  let patient = await db.offlinePatients.where('patientId').equals(id).first();
  if (patient) return patient;

  // 2. Primary key lookup (localId / localPatientId)
  patient = await db.offlinePatients.get(id);
  if (patient) return patient;

  // 3. Server MongoDB ID
  patient = await db.offlinePatients.where('serverPatientId').equals(id).first();
  if (patient) return patient;

  patient = await db.offlinePatients.where('serverId').equals(id).first();
  return patient || null;
};

/**
 * Cache server patients into IndexedDB.
 * Matches existing local records by permanent patientId or serverId,
 * preserving local records without dropping or duplicating them.
 */
export const cacheServerPatients = async (serverPatients = []) => {
  if (!serverPatients || serverPatients.length === 0) return;

  for (const p of serverPatients) {
    const norm = normalizePatient(p);
    const patientId = norm.patientId;
    const serverId = norm.mongoId || norm.serverId;

    if (!patientId && !serverId) continue;

    // Check if patient already exists in local IndexedDB
    const existing = await db.offlinePatients
      .filter(l => 
        (patientId && l.patientId === patientId) ||
        (serverId && (l.serverId === serverId || l.serverPatientId === serverId)) ||
        (norm.mobile && l.mobile && l.mobile === norm.mobile)
      )
      .first();

    const record = {
      localId: existing ? existing.localId : (patientId || serverId),
      localPatientId: existing ? existing.localPatientId : (patientId || serverId),
      patientId: patientId || (existing ? existing.patientId : null),
      displayId: patientId || (existing ? existing.patientId : null),
      serverId: serverId || (existing ? existing.serverId : null),
      serverPatientId: serverId || (existing ? existing.serverPatientId : null),
      mongoId: serverId || (existing ? existing.mongoId : null),
      fullName: norm.fullName,
      email: norm.email,
      mobile: norm.mobile,
      gender: norm.gender,
      address: norm.address,
      bloodGroup: norm.bloodGroup,
      dateOfBirth: norm.dateOfBirth,
      age: p.age || norm.age,
      roleSpecificDetails: norm.roleSpecificDetails,
      syncStatus: 'SYNCED',
      syncError: null,
      registeredOffline: existing ? existing.registeredOffline : false,
      updatedAt: new Date().toISOString(),
      createdAt: existing ? existing.createdAt : (norm.createdAt || new Date().toISOString()),
    };

    await db.offlinePatients.put(record);
  }
};
