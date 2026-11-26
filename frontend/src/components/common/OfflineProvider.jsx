import React, { useEffect, useState } from 'react';
import { dbReady } from '../../offline/db';

/**
 * OfflineProvider
 * ─────────────────────────────────────────────────────────────────
 * Ensures IndexedDB (TelemedicineOfflineDB) is opened once at app
 * startup — before any route component mounts and uses it.
 *
 * This makes the DB visible in Chrome DevTools → Application →
 * IndexedDB immediately after opening the app, without requiring
 * the user to navigate to any specific page first.
 *
 * On initialization failure the app continues normally; offline
 * features simply degrade gracefully.
 */
const OfflineProvider = ({ children }) => {
  const [dbError, setDbError] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    dbReady
      .then(() => {
        if (!cancelled) setReady(true);
      })
      .catch((err) => {
        console.error('[OfflineProvider] IndexedDB unavailable:', err);
        if (!cancelled) {
          setDbError(err?.message || 'IndexedDB unavailable');
          setReady(true); // Let app continue without offline features
        }
      });

    // Immediately mark ready even if open() hasn't resolved yet —
    // Dexie queues operations internally, so reads/writes issued
    // before open() completes are safely deferred.
    if (!cancelled) setReady(true);

    return () => { cancelled = true; };
  }, []);

  return (
    <>
      {dbError && (
        <div style={{
          position: 'fixed',
          bottom: 16,
          left: 16,
          zIndex: 9999,
          background: '#fef3c7',
          border: '1px solid #fbbf24',
          borderRadius: 10,
          padding: '10px 16px',
          fontSize: '0.8rem',
          color: '#92400e',
          maxWidth: 340,
        }}>
          ⚠ Offline storage unavailable in this browser. Patient data cannot be saved locally.
        </div>
      )}
      {ready && children}
    </>
  );
};

export default OfflineProvider;
