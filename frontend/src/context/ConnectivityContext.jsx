import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { checkBackendReachability, synchronizeOutbox, getLastSyncTime } from '../offline/syncService';
import { getPendingCount, retryFailedOperations } from '../offline/outboxService';

export const CONNECTIVITY_STATUS = {
  ONLINE: 'ONLINE',
  OFFLINE: 'OFFLINE',
  CHECKING: 'CHECKING',
};

const ConnectivityContext = createContext(null);

export const ConnectivityProvider = ({ children }) => {
  const [status, setStatus] = useState(
    navigator.onLine ? CONNECTIVITY_STATUS.CHECKING : CONNECTIVITY_STATUS.OFFLINE
  );
  const [pendingCount, setPendingCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(null);
  const [syncError, setSyncError] = useState(null);

  const lastStatusRef = useRef(status);
  const syncingRef = useRef(false);
  const checkingRef = useRef(false);

  // Refresh pending count from IndexedDB
  const refreshPendingCount = useCallback(async () => {
    try {
      const count = await getPendingCount();
      setPendingCount(count);
      const last = await getLastSyncTime();
      setLastSyncTime(last);
    } catch {
      // Non-fatal
    }
  }, []);

  // Perform a single lightweight connectivity probe
  const checkConnection = useCallback(async () => {
    if (checkingRef.current) return status === CONNECTIVITY_STATUS.ONLINE;
    checkingRef.current = true;

    try {
      if (!navigator.onLine) {
        setStatus(CONNECTIVITY_STATUS.OFFLINE);
        lastStatusRef.current = CONNECTIVITY_STATUS.OFFLINE;
        return false;
      }

      const reachable = await checkBackendReachability();
      const newStatus = reachable ? CONNECTIVITY_STATUS.ONLINE : CONNECTIVITY_STATUS.OFFLINE;
      setStatus(newStatus);
      lastStatusRef.current = newStatus;
      return reachable;
    } finally {
      checkingRef.current = false;
    }
  }, [status]);

  // Synchronize outbox with concurrency guard
  const syncNow = useCallback(async (retryFailed = true) => {
    if (syncingRef.current) return;
    syncingRef.current = true;
    setIsSyncing(true);
    setSyncError(null);

    try {
      if (retryFailed) {
        await retryFailedOperations();
      }
      const result = await synchronizeOutbox();
      if (result && !result.success && result.failedCount > 0) {
        setSyncError(result.message || 'Some operations failed to synchronize');
      }
      await refreshPendingCount();
      return result;
    } catch (err) {
      setSyncError(err.message || 'Sync failed');
    } finally {
      syncingRef.current = false;
      setIsSyncing(false);
    }
  }, [refreshPendingCount]);

  useEffect(() => {
    let isMounted = true;

    // Initial check on startup
    checkConnection().then(reachable => {
      if (isMounted && reachable) {
        syncNow();
      }
    });
    refreshPendingCount();

    const handleOnline = async () => {
      const reachable = await checkConnection();
      if (isMounted && reachable) {
        syncNow();
      }
    };

    const handleOffline = () => {
      if (isMounted) {
        setStatus(CONNECTIVITY_STATUS.OFFLINE);
        lastStatusRef.current = CONNECTIVITY_STATUS.OFFLINE;
      }
    };

    const handleSyncCompleted = () => {
      if (isMounted) {
        refreshPendingCount();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('telemed_sync_completed', handleSyncCompleted);

    // Heartbeat: run every 30 seconds. Only trigger auto-sync on OFFLINE -> ONLINE transition.
    const interval = setInterval(async () => {
      const wasOffline = lastStatusRef.current === CONNECTIVITY_STATUS.OFFLINE;
      const reachable = await checkConnection();
      if (isMounted && reachable && wasOffline) {
        syncNow();
      }
      if (isMounted) {
        refreshPendingCount();
      }
    }, 30000);

    return () => {
      isMounted = false;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('telemed_sync_completed', handleSyncCompleted);
      clearInterval(interval);
    };
  }, [checkConnection, refreshPendingCount, syncNow]);

  const value = {
    status,
    isOnline: status === CONNECTIVITY_STATUS.ONLINE,
    isOffline: status === CONNECTIVITY_STATUS.OFFLINE,
    isChecking: status === CONNECTIVITY_STATUS.CHECKING,
    pendingCount,
    isSyncing,
    lastSyncTime,
    syncError,
    syncNow,
    checkConnection,
    refreshPendingCount,
  };

  return (
    <ConnectivityContext.Provider value={value}>
      {children}
    </ConnectivityContext.Provider>
  );
};

export const useConnectivity = () => {
  const context = useContext(ConnectivityContext);
  if (!context) {
    // Fallback if rendered outside provider
    return {
      status: navigator.onLine ? CONNECTIVITY_STATUS.ONLINE : CONNECTIVITY_STATUS.OFFLINE,
      isOnline: navigator.onLine,
      isOffline: !navigator.onLine,
      isChecking: false,
      pendingCount: 0,
      isSyncing: false,
      lastSyncTime: null,
      syncError: null,
      syncNow: async () => {},
      checkConnection: async () => navigator.onLine,
      refreshPendingCount: async () => {},
    };
  }
  return context;
};

export default useConnectivity;
