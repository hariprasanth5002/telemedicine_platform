import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Wifi,
  WifiOff,
  RefreshCw,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  X,
  Send,
} from 'lucide-react';
import useConnectivity, { CONNECTIVITY_STATUS } from '../../hooks/useConnectivity';

const SyncStatusIndicator = () => {
  const {
    status,
    isOnline,
    isOffline,
    isChecking,
    pendingCount,
    isSyncing,
    lastSyncTime,
    syncError,
    syncNow,
  } = useConnectivity();

  const [expanded, setExpanded] = useState(false);

  // Status configuration
  const getStatusConfig = () => {
    if (isSyncing) {
      return {
        label: 'Syncing…',
        color: '#0057a0',
        bg: '#eff6ff',
        border: '#bfdbfe',
        icon: <RefreshCw size={13} className="spin-icon" style={{ animation: 'spin 1s linear infinite' }} />,
      };
    }
    if (isChecking) {
      return {
        label: 'Checking…',
        color: '#6366f1',
        bg: '#eef2ff',
        border: '#c7d2fe',
        icon: <RefreshCw size={13} />,
      };
    }
    if (isOffline) {
      return {
        label: pendingCount > 0 ? `Offline (${pendingCount} pending)` : 'Offline',
        color: '#d97706',
        bg: '#fffbeb',
        border: '#fde68a',
        icon: <WifiOff size={13} />,
      };
    }
    if (pendingCount > 0) {
      return {
        label: `${pendingCount} changes pending`,
        color: '#0284c7',
        bg: '#f0f9ff',
        border: '#bae6fd',
        icon: <Clock size={13} />,
      };
    }
    return {
      label: 'Online',
      color: '#16a34a',
      bg: '#f0fdf4',
      border: '#bbf7d0',
      icon: <Wifi size={13} />,
    };
  };

  const config = getStatusConfig();

  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>

      <motion.button
        onClick={() => setExpanded(!expanded)}
        whileHover={{ scale: 1.02 }}
        whileTap={{ scale: 0.98 }}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 10px',
          borderRadius: 20,
          background: config.bg,
          border: `1px solid ${config.border}`,
          color: config.color,
          fontSize: '0.8rem',
          fontWeight: 600,
          cursor: 'pointer',
          fontFamily: 'inherit',
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        {config.icon}
        <span>{config.label}</span>
        <ChevronDown size={12} style={{ opacity: 0.7 }} />
      </motion.button>

      <AnimatePresence>
        {expanded && (
          <>
            {/* Backdrop overlay */}
            <div
              onClick={() => setExpanded(false)}
              style={{ position: 'fixed', inset: 0, zIndex: 1100 }}
            />

            {/* Dropdown panel */}
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                right: 0,
                width: 280,
                background: '#ffffff',
                borderRadius: 14,
                boxShadow: '0 10px 25px rgba(0,0,0,0.12), 0 2px 6px rgba(0,0,0,0.06)',
                border: '1px solid #e2e8f0',
                padding: 16,
                zIndex: 1200,
                color: '#1e293b',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                  {isOnline ? <CheckCircle2 size={16} color="#16a34a" /> : <WifiOff size={16} color="#d97706" />}
                  <span>{isOnline ? 'System Online' : 'Offline Mode'}</span>
                </div>
                <button
                  onClick={() => setExpanded(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 2 }}
                >
                  <X size={14} />
                </button>
              </div>

              <div style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: 12, lineHeight: 1.4 }}>
                {isOffline
                  ? 'All patient registrations and health record updates are saved locally in IndexedDB and will sync once connected.'
                  : 'Connected to telemedicine server. Data is stored safely in MongoDB.'}
              </div>

              {pendingCount > 0 && (
                <div style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '8px 12px',
                  marginBottom: 12,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.8rem',
                }}>
                  <span style={{ color: '#475569', fontWeight: 600 }}>Queued Changes:</span>
                  <span style={{
                    background: '#0057a0',
                    color: '#fff',
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontWeight: 700,
                    fontSize: '0.75rem',
                  }}>
                    {pendingCount}
                  </span>
                </div>
              )}

              {syncError && (
                <div style={{
                  background: '#fef2f2',
                  border: '1px solid #fca5a5',
                  borderRadius: 8,
                  padding: '8px 10px',
                  marginBottom: 12,
                  fontSize: '0.75rem',
                  color: '#dc2626',
                  display: 'flex',
                  gap: 6,
                  alignItems: 'flex-start',
                }}>
                  <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{syncError}</span>
                </div>
              )}

              {lastSyncTime && (
                <div style={{ fontSize: '0.72rem', color: '#94a3b8', marginBottom: 12 }}>
                  Last synced: {new Date(lastSyncTime).toLocaleTimeString()}
                </div>
              )}

              <button
                onClick={() => {
                  syncNow();
                }}
                disabled={isSyncing}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: 'none',
                  background: isSyncing ? '#94a3b8' : 'linear-gradient(135deg, #0057a0, #00b4d8)',
                  color: '#fff',
                  fontSize: '0.82rem',
                  fontWeight: 700,
                  cursor: isSyncing ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  fontFamily: 'inherit',
                }}
              >
                <RefreshCw size={13} style={{ animation: isSyncing ? 'spin 1s linear infinite' : 'none' }} />
                <span>{isSyncing ? 'Synchronizing…' : 'Sync Now'}</span>
              </button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

export default SyncStatusIndicator;
