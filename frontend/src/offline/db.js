import Dexie from 'dexie';

/**
 * Dexie.js Offline Database for Telemedicine Application.
 * MongoDB is the server source of truth.
 * IndexedDB is the local replica + outbox queue.
 *
 * ONE shared instance — never instantiate Dexie elsewhere.
 *
 * ─── IDENTIFIER SEPARATION ─────────────────────────────────────────────
 * localPatientId:            Internal IndexedDB primary key (LOCAL-PAT-YYYYMMDD-XXXX or serverId). NEVER display.
 * patientId:                 Permanent public patient identity (PAT-XXXXXXXX). ALWAYS display.
 * serverPatientId / serverId: MongoDB document _id (24-hex). Internal API key only.
 * ────────────────────────────────────────────────────────────────────────
 */
const db = new Dexie('TelemedicineOfflineDB');

db.version(1).stores({
  // Primary key: localPatientId (preserved as PK across all versions for IndexedDB compatibility)
  offlinePatients: 'localPatientId, serverPatientId, patientId, fullName, email, mobile, syncStatus, createdAt',

  // Primary key: id (LOCAL-HR-... or server health record id)
  offlineHealthRecords: 'id, localPatientId, serverPatientId, type, syncStatus, createdAt',

  // Consultations
  offlineConsultations: 'id, localPatientId, serverPatientId, status, syncStatus, createdAt',

  // Outbox: indexed by operationId
  offlineOutbox: 'operationId, entityType, entityId, operation, status, createdAt, createdBy, createdByRole, deviceId',

  // Metadata
  syncMetadata: 'key, value, updatedAt',
});

/**
 * dbReady resolves when the DB has been successfully opened.
 * Components can await this before any read/write if needed.
 */
export const dbReady = db.open().catch((err) => {
  console.error('[OfflineDB] Failed to open IndexedDB:', err);
  return null;
});

export { db };
export default db;
