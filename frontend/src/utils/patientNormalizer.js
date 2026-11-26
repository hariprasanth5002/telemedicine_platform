/**
 * patientNormalizer.js
 * ─────────────────────────────────────────────────────────────────
 * Centralizes patient object normalization across server responses
 * and IndexedDB storage.
 *
 * Three distinct identifiers:
 *
 * 1. patientId:
 *    Permanent public patient identity (e.g. "PAT-7K4M9X2Q").
 *    Assigned at registration (both online and offline).
 *    Used by Patient, Doctor, Health Worker, Login, and Search.
 *
 * 2. localId / localPatientId:
 *    Internal IndexedDB synchronization key (e.g. "LOCAL-PAT-20260818-A7F3").
 *    NEVER displayed to users.
 *
 * 3. serverId / mongoId:
 *    MongoDB document ObjectId (e.g. "65a1b2c3d4e5f60718293a4b").
 *    Internal backend identity only.
 */

/**
 * Normalize a patient object from any source (server or IndexedDB).
 */
export const normalizePatient = (raw) => {
  if (!raw) return null;

  // MongoDB ObjectId (24 hex characters)
  const mongoId = raw._id || (
    (raw.id && /^[a-f\d]{24}$/i.test(raw.id)) ? raw.id : null
  );

  // Permanent application ID (PAT-XXXXXXXX)
  const patientId = raw.patientId || (
    (raw.id && /^PAT-[A-Z0-9]{8}$/i.test(raw.id)) ? raw.id : null
  );

  // Internal local synchronization key
  const localId = raw.localId || raw.localPatientId || (
    (raw.id && raw.id.startsWith('LOCAL-PAT-')) ? raw.id : (patientId || mongoId)
  );

  // Server document ID
  const serverId = raw.serverId || raw.serverPatientId || mongoId;

  // Visible display ID is ALWAYS the permanent patientId (or fallback if pending legacy migration)
  const displayId = patientId || 'N/A';

  // Sync status
  const syncStatus = raw.syncStatus || (serverId ? 'SYNCED' : 'PENDING');

  return {
    ...raw,
    // Canonical identifiers
    patientId,
    localId,
    localPatientId: localId,
    serverId,
    serverPatientId: serverId,
    mongoId,
    displayId,
    id: mongoId || patientId, // For API client routing

    // Core fields
    fullName: raw.fullName || [raw.firstName, raw.lastName].filter(Boolean).join(' ') || '',
    firstName: raw.firstName || '',
    lastName: raw.lastName || '',
    email: raw.email || '',
    mobile: raw.mobile || raw.phone || '',
    phone: raw.phone || raw.mobile || '',
    gender: raw.gender || raw.roleSpecificDetails?.gender || '',
    address: raw.address || raw.roleSpecificDetails?.address || '',
    bloodGroup: raw.bloodGroup || raw.roleSpecificDetails?.bloodGroup || '',
    dateOfBirth: raw.dateOfBirth || raw.roleSpecificDetails?.dateOfBirth || null,
    age: raw.age || raw.roleSpecificDetails?.age || null,
    roleSpecificDetails: raw.roleSpecificDetails || {
      gender: raw.gender || '',
      address: raw.address || '',
      bloodGroup: raw.bloodGroup || '',
      dateOfBirth: raw.dateOfBirth || null,
      age: raw.age || null,
    },
    syncStatus,
    syncError: raw.syncError || null,
    operationId: raw.operationId || null,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || new Date().toISOString(),
  };
};

/**
 * Get the visible, user-facing patient ID (always PAT-XXXXXXXX).
 */
export const getDisplayPatientId = (patient) => {
  if (!patient) return 'N/A';
  if (patient.patientId) return patient.patientId;
  if (patient.displayId && patient.displayId !== 'N/A') return patient.displayId;
  return 'N/A';
};

/**
 * Returns true if the ID is a valid permanent patient identity.
 */
export const isPermanentPatientId = (id) => {
  if (!id || typeof id !== 'string') return false;
  return /^PAT-[A-Z0-9]{8}$/i.test(id);
};

/**
 * Returns true if the ID is an internal local synchronization identifier.
 */
export const isLocalId = (id) => {
  if (!id || typeof id !== 'string') return false;
  return id.startsWith('LOCAL-PAT-');
};
