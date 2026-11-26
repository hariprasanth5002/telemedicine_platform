import db from './db';
import { getDeviceId } from './deviceId';
import { getStoredUser, getRole } from '../utils/auth';

/**
 * Generates a unique operation ID.
 */
export const generateOperationId = (entityType, operation) => {
  const timestamp = Date.now();
  const randomPart = Math.random().toString(36).substring(2, 9).toUpperCase();
  return `OP-${entityType}-${operation}-${timestamp}-${randomPart}`;
};

/**
 * Enqueue an operation into offlineOutbox.
 */
export const enqueueOperation = async ({
  entityType,     // 'PATIENT' | 'HEALTH_RECORD' | 'CONSULTATION'
  entityId,       // localId or health record ID
  patientId,      // permanent patientId
  localId,        // internal localId
  operation,      // 'CREATE' | 'UPDATE'
  payload,        // Operation data
}) => {
  const user = getStoredUser() || {};
  const role = getRole() || user.role || 'HEALTH_WORKER';
  const deviceId = getDeviceId();
  const operationId = generateOperationId(entityType, operation);

  const resolvedPatientId = patientId || payload?.patientId || null;
  const resolvedLocalId = localId || entityId || payload?.localId || null;

  const outboxItem = {
    operationId,
    entityType,
    entityId: entityId || resolvedLocalId || resolvedPatientId,
    patientId: resolvedPatientId,
    localId: resolvedLocalId,
    operation,
    payload: {
      ...payload,
      patientId: resolvedPatientId,
      localId: resolvedLocalId,
    },
    createdAt: new Date().toISOString(),
    createdBy: user.id || user.userId || 'offline_user',
    createdByRole: role,
    deviceId,
    status: 'PENDING', // PENDING, SYNCING, SYNCED, FAILED
    error: null,
    retryCount: 0,
  };

  await db.offlineOutbox.put(outboxItem);
  console.log(`[OUTBOX] Enqueued operation ${operationId} for ${entityType} (patientId: ${resolvedPatientId})`);
  return outboxItem;
};

/**
 * Get all pending operations waiting to be synchronized.
 */
export const getPendingOperations = async () => {
  return await db.offlineOutbox
    .where('status')
    .equals('PENDING')
    .toArray();
};

/**
 * Get all failed operations.
 */
export const getFailedOperations = async () => {
  return await db.offlineOutbox
    .where('status')
    .equals('FAILED')
    .toArray();
};

/**
 * Get count of pending operations.
 */
export const getPendingCount = async () => {
  return await db.offlineOutbox
    .where('status')
    .anyOf('PENDING', 'FAILED', 'SYNCING')
    .count();
};

/**
 * Mark operations as SYNCING.
 */
export const markOperationsSyncing = async (operationIds) => {
  await db.offlineOutbox
    .where('operationId')
    .anyOf(operationIds)
    .modify({ status: 'SYNCING' });
};

/**
 * Mark operation as SYNCED.
 */
export const markOperationSynced = async (operationId, serverResponse = null) => {
  await db.offlineOutbox
    .where('operationId')
    .equals(operationId)
    .modify({
      status: 'SYNCED',
      syncedAt: new Date().toISOString(),
      serverResponse,
    });
};

/**
 * Mark operation as FAILED.
 */
export const markOperationFailed = async (operationId, errorMessage) => {
  const item = await db.offlineOutbox.get(operationId);
  if (item) {
    await db.offlineOutbox.update(operationId, {
      status: 'FAILED',
      error: errorMessage,
      retryCount: (item.retryCount || 0) + 1,
      failedAt: new Date().toISOString(),
    });
  }
};

/**
 * Reset failed or stale syncing operations back to PENDING for manual retry.
 */
export const retryFailedOperations = async () => {
  await db.offlineOutbox
    .where('status')
    .anyOf('FAILED', 'SYNCING')
    .modify({ status: 'PENDING' });
};

/**
 * Get all outbox entries for debugging/history.
 */
export const getAllOutboxOperations = async () => {
  return await db.offlineOutbox.orderBy('createdAt').reverse().toArray();
};
