import db from './db';
import { enqueueOperation } from './outboxService';

/**
 * Perform a deterministic partial merge on health record vitals and details.
 * Changing one field (e.g. pulse) leaves all other existing values untouched.
 */
export const mergeHealthRecord = (existingRecord, updates) => {
  const existingVitals = existingRecord?.vitals || {};
  const newVitals = updates?.vitals || {};

  // Merge vitals field by field
  const mergedVitals = {
    ...existingVitals,
    ...(newVitals.height !== undefined && newVitals.height !== null && { height: parseFloat(newVitals.height) }),
    ...(newVitals.weight !== undefined && newVitals.weight !== null && { weight: parseFloat(newVitals.weight) }),
    ...(newVitals.bloodGroup !== undefined && newVitals.bloodGroup !== null && { bloodGroup: newVitals.bloodGroup }),
    ...(newVitals.bloodPressure !== undefined && newVitals.bloodPressure !== null && { bloodPressure: newVitals.bloodPressure }),
    ...(newVitals.pulse !== undefined && newVitals.pulse !== null && { pulse: parseInt(newVitals.pulse, 10) }),
    ...(newVitals.temperature !== undefined && newVitals.temperature !== null && { temperature: parseFloat(newVitals.temperature) }),
    ...(newVitals.oxygenSaturation !== undefined && newVitals.oxygenSaturation !== null && { oxygenSaturation: parseFloat(newVitals.oxygenSaturation) }),
    ...(newVitals.sugar !== undefined && newVitals.sugar !== null && { sugar: parseFloat(newVitals.sugar) }),
  };

  // Re-derive BMI if height and weight exist
  if (mergedVitals.height && mergedVitals.weight && mergedVitals.height > 0) {
    const heightM = mergedVitals.height / 100.0;
    mergedVitals.bmi = Math.round((mergedVitals.weight / (heightM * heightM)) * 10) / 10;
  }

  return {
    ...existingRecord,
    ...updates,
    vitals: mergedVitals,
    medicalConditions: updates.medicalConditions || existingRecord?.medicalConditions || [],
    allergies: updates.allergies || existingRecord?.allergies || [],
    symptoms: updates.symptoms || existingRecord?.symptoms || [],
    smoking: updates.smoking !== undefined ? updates.smoking : existingRecord?.smoking,
    alcohol: updates.alcohol !== undefined ? updates.alcohol : existingRecord?.alcohol,
    exercise: updates.exercise !== undefined ? updates.exercise : existingRecord?.exercise,
    diet: updates.diet !== undefined ? updates.diet : existingRecord?.diet,
    sleep: updates.sleep !== undefined ? updates.sleep : existingRecord?.sleep,
    primaryDiagnosis: updates.primaryDiagnosis || existingRecord?.primaryDiagnosis,
    secondaryDiagnosis: updates.secondaryDiagnosis || existingRecord?.secondaryDiagnosis,
    severity: updates.severity || existingRecord?.severity,
    clinicalNotes: updates.clinicalNotes !== undefined ? updates.clinicalNotes : existingRecord?.clinicalNotes,
    doctorInstructions: updates.doctorInstructions !== undefined ? updates.doctorInstructions : existingRecord?.doctorInstructions,
    followUpRemarks: updates.followUpRemarks !== undefined ? updates.followUpRemarks : existingRecord?.followUpRemarks,
    updatedAt: new Date().toISOString(),
  };
};

/**
 * Saves or updates a health record offline.
 */
export const saveHealthRecordOffline = async (patientId, updates, recordId = null) => {
  // 1. Find existing record in IndexedDB
  let existing = null;
  if (recordId) {
    existing = await db.offlineHealthRecords.get(recordId);
  }
  if (!existing) {
    existing = await db.offlineHealthRecords
      .where('localPatientId')
      .equals(patientId)
      .first();
  }
  if (!existing) {
    existing = await db.offlineHealthRecords
      .where('serverPatientId')
      .equals(patientId)
      .first();
  }

  const isLocalId = patientId.startsWith('LOCAL-PAT-');
  const targetId = existing?.id || recordId || `LOCAL-HR-${Date.now()}`;

  const merged = mergeHealthRecord(
    existing || {
      id: targetId,
      localPatientId: isLocalId ? patientId : null,
      serverPatientId: !isLocalId ? patientId : null,
      type: 'GENERAL_CHECKUP',
      vitals: {},
      createdAt: new Date().toISOString(),
    },
    updates
  );

  merged.syncStatus = 'SYNC_PENDING';
  merged.id = targetId;
  if (isLocalId) merged.localPatientId = patientId;
  else merged.serverPatientId = patientId;

  // 2. Put into IndexedDB
  await db.offlineHealthRecords.put(merged);

  // 3. Queue into offlineOutbox
  const operation = existing && !existing.id.startsWith('LOCAL-HR-') ? 'UPDATE' : 'CREATE';
  await enqueueOperation({
    entityType: 'HEALTH_RECORD',
    entityId: targetId,
    operation,
    payload: {
      ...merged,
      patientId,
    },
  });

  return merged;
};

/**
 * Get offline health record for a patient.
 */
export const getOfflineHealthRecord = async (patientId) => {
  if (!patientId) return null;
  let record = await db.offlineHealthRecords
    .where('localPatientId')
    .equals(patientId)
    .first();

  if (!record) {
    record = await db.offlineHealthRecords
      .where('serverPatientId')
      .equals(patientId)
      .first();
  }
  return record || null;
};

/**
 * Cache server health records into IndexedDB.
 */
export const cacheServerHealthRecords = async (patientId, records = []) => {
  if (!records || records.length === 0) return;
  const items = records.map(r => ({
    ...r,
    id: r.id,
    serverPatientId: patientId,
    syncStatus: 'SYNCED',
    updatedAt: new Date().toISOString(),
  }));
  await db.offlineHealthRecords.bulkPut(items);
};
