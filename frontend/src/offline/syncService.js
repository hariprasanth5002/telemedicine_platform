import api from '../services/api';
import db from './db';
import {
  getPendingOperations,
  markOperationsSyncing,
  markOperationSynced,
  markOperationFailed,
  getFailedOperations,
} from './outboxService';
import { getDeviceId } from './deviceId';

/**
 * Sync mutex lock — guarantees only ONE synchronization process can run at a time.
 */
let _syncInProgress = false;

/**
 * Check backend reachability via the lightweight /sync/health endpoint.
 */
export const checkBackendReachability = async () => {
  try {
    const res = await api.get('/sync/health', { timeout: 5000 });
    return res.status === 200 && res.data?.status === 'UP';
  } catch {
    return false;
  }
};

/**
 * Synchronize all PENDING outbox operations with the backend.
 *
 * Guaranteed Properties:
 * 1. Mutex protected (single concurrent runner).
 * 2. Does NOT delete or drop local records on failure.
 * 3. Preserves permanent patientId (never replaces PAT-XXXXXXXX with another ID).
 * 4. Reconciles localId -> serverId while keeping patientId intact.
 */
export const synchronizeOutbox = async () => {
  if (_syncInProgress) {
    return {
      success: true,
      reason: 'ALREADY_SYNCING',
      message: 'Sync already in progress.',
      syncedCount: 0,
      failedCount: 0,
    };
  }

  _syncInProgress = true;

  try {
    // 1. Backend reachability check
    const reachable = await checkBackendReachability();
    if (!reachable) {
      console.warn('[SYNC] Backend is unreachable.');
      return {
        success: false,
        reason: 'BACKEND_UNREACHABLE',
        message: 'Backend server is not reachable.',
        syncedCount: 0,
        failedCount: 0,
      };
    }

    // 2. Fetch pending operations
    const pendingOps = await getPendingOperations();
    if (!pendingOps || pendingOps.length === 0) {
      return {
        success: true,
        reason: 'NOTHING_TO_SYNC',
        message: 'No pending offline operations.',
        syncedCount: 0,
        failedCount: 0,
      };
    }

    const opIds = pendingOps.map(o => o.operationId);
    await markOperationsSyncing(opIds);

    const deviceId = getDeviceId();
    const payload = { deviceId, operations: pendingOps };

    console.log(`[SYNC] Pushing ${pendingOps.length} offline operation(s) to server...`);

    try {
      const response = await api.post('/sync/push', payload);
      const syncData = response.data?.data || response.data;

      const successful = syncData.successful || [];
      const failed = syncData.failed || [];
      const conflicts = syncData.conflicts || [];

      // 3. Process successful operations
      for (const item of successful) {
        await markOperationSynced(item.operationId, item);

        const returnedPatientId = item.patientId || item.serverPatientId;
        const returnedServerId = item.serverId;
        const localId = item.localId;

        if (item.entityType === 'PATIENT' && localId) {
          // Look up existing local patient record
          const localPat = await db.offlinePatients.get(localId) ||
                           await db.offlinePatients.where('patientId').equals(returnedPatientId).first();

          if (localPat) {
            const preservedPatientId = localPat.patientId || returnedPatientId;
            await db.offlinePatients.update(localPat.localId || localId, {
              patientId: preservedPatientId,
              displayId: preservedPatientId,
              serverId: returnedServerId || localPat.serverId,
              serverPatientId: returnedServerId || localPat.serverPatientId,
              mongoId: returnedServerId || localPat.mongoId,
              syncStatus: 'SYNCED',
              syncError: null,
              updatedAt: new Date().toISOString(),
            });
          }

          // Update dependent offline health records
          await db.offlineHealthRecords
            .filter(r => r.localId === localId || (returnedPatientId && r.patientId === returnedPatientId))
            .modify({
              serverId: returnedServerId,
              serverPatientId: returnedServerId,
              patientId: returnedPatientId || localPat?.patientId,
              syncStatus: 'SYNCED',
              updatedAt: new Date().toISOString(),
            });

          // Update dependent offline consultations
          await db.offlineConsultations
            .filter(c => c.localId === localId || (returnedPatientId && c.patientId === returnedPatientId))
            .modify({
              serverId: returnedServerId,
              serverPatientId: returnedServerId,
              patientId: returnedPatientId || localPat?.patientId,
              syncStatus: 'SYNCED',
              updatedAt: new Date().toISOString(),
            });

          // Update any remaining outbox entries referencing this local patient
          await db.offlineOutbox
            .filter(o => o.entityId === localId || o.localId === localId)
            .modify(item2 => {
              if (item2.payload) {
                if (item2.payload.patientId === localId) {
                  item2.payload.patientId = returnedServerId;
                }
              }
            });

          console.log(`[SYNC] Patient successfully synced: ${returnedPatientId} (serverId: ${returnedServerId})`);

        } else if (item.entityType === 'HEALTH_RECORD' && localId) {
          const localRec = await db.offlineHealthRecords.get(localId);
          if (localRec) {
            await db.offlineHealthRecords.update(localId, {
              serverId: returnedServerId || localRec.serverId,
              id: returnedServerId || localRec.id,
              syncStatus: 'SYNCED',
              updatedAt: new Date().toISOString(),
            });
          }
        }
      }

      // 4. Mark failed operations (records remain in IndexedDB with FAILED status)
      for (const item of failed) {
        const errorMsg = item.message || 'Synchronization failed on server';
        await markOperationFailed(item.operationId, errorMsg);

        if (item.entityType === 'PATIENT' && item.localId) {
          const localPat = await db.offlinePatients.get(item.localId);
          if (localPat) {
            await db.offlinePatients.update(item.localId, {
              syncStatus: 'FAILED',
              syncError: errorMsg,
              updatedAt: new Date().toISOString(),
            });
          }
        }
        console.warn(`[SYNC] Operation ${item.operationId} failed: ${errorMsg}`);
      }

      // 5. Update last sync timestamp in metadata
      await db.syncMetadata.put({
        key: 'lastSyncTimestamp',
        value: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      // 6. Notify application components
      window.dispatchEvent(new CustomEvent('telemed_sync_completed', {
        detail: {
          successfulCount: successful.length,
          failedCount: failed.length,
          conflictsCount: conflicts.length,
        },
      }));

      return {
        success: failed.length === 0,
        syncedCount: successful.length,
        failedCount: failed.length,
        conflictsCount: conflicts.length,
        message: `Sync completed: ${successful.length} synced, ${failed.length} failed`,
      };

    } catch (err) {
      console.error('[SYNC] Network error during batch push:', err.message);
      for (const op of pendingOps) {
        await markOperationFailed(
          op.operationId,
          err.response?.data?.message || err.message || 'Network error during sync'
        );
        if (op.entityType === 'PATIENT' && (op.localId || op.entityId)) {
          const idToUpdate = op.localId || op.entityId;
          const localPat = await db.offlinePatients.get(idToUpdate);
          if (localPat) {
            await db.offlinePatients.update(idToUpdate, {
              syncStatus: 'FAILED',
              syncError: err.message,
              updatedAt: new Date().toISOString(),
            });
          }
        }
      }
      return {
        success: false,
        reason: 'SYNC_ERROR',
        message: err.response?.data?.message || err.message || 'Sync failed.',
        syncedCount: 0,
        failedCount: pendingOps.length,
      };
    }
  } finally {
    _syncInProgress = false;
  }
};

/**
 * Get last sync timestamp.
 */
export const getLastSyncTime = async () => {
  try {
    const meta = await db.syncMetadata.get('lastSyncTimestamp');
    return meta?.value || null;
  } catch {
    return null;
  }
};
