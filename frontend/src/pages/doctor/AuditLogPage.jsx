import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  ShieldCheck, Calendar, Stethoscope,
  Pill, Upload, Check
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';

const ACTION_META = {
  CONSULTATION_CREATED:   { icon: Stethoscope, color: '#0057a0', bg: '#e8f4fd' },
  CONSULTATION_COMPLETED: { icon: Check,        color: '#16a34a', bg: '#f0fdf4' },
  PRESCRIPTION_ADDED:     { icon: Pill,          color: '#7c3aed', bg: '#ede9fe' },
  REPORT_UPLOADED:        { icon: Upload,        color: '#0891b2', bg: '#e0f7fa' },
  APPOINTMENT_ACCEPTED:   { icon: Calendar,      color: '#16a34a', bg: '#f0fdf4' },
  APPOINTMENT_COMPLETED:  { icon: Check,         color: '#16a34a', bg: '#f0fdf4' },
  APPOINTMENT_CANCELLED:  { icon: Calendar,      color: '#dc2626', bg: '#fef2f2' },
};

const S = {
  page:  { maxWidth: 1100, margin: '0 auto', padding: '32px 24px' },
  label: { fontSize: '0.72rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
  row: {
    background: '#fff',
    borderRadius: 12,
    padding: '14px 20px',
    marginBottom: 8,
    border: '1px solid #e2e8f0',
    display: 'grid',
    gridTemplateColumns: '220px 160px 160px 1fr 180px',
    gap: 12,
    alignItems: 'center',
  },
};

const AuditLogPage = () => {
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const uid = localUser.id || localUser.userId;
        const res = await api.get(`/audit-logs/doctor/${uid}`);
        setLogs(res.data?.data || []);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  return (
    <DashboardLayout user={localUser}>
      <div style={S.page}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={28} color="#0057a0" /> Audit Logs
          </h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            A complete, immutable record of all clinical actions you have performed.
          </p>
        </div>

        {/* Column Headers */}
        <div style={{ ...S.row, background: '#f8fafc', border: '1px solid #e2e8f0', marginBottom: 12 }}>
          {['Action', 'Patient ID', 'Old Value', 'New Value', 'Timestamp'].map(h => (
            <span key={h} style={S.label}>{h}</span>
          ))}
        </div>

        {loading ? (
          [1, 2, 3, 4].map(i => (
            <div key={i} style={{ height: 58, borderRadius: 12, background: '#f0f0f0', marginBottom: 8 }} />
          ))
        ) : logs.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
            <ShieldCheck size={48} style={{ marginBottom: 16, opacity: 0.3 }} />
            <p style={{ fontSize: '1rem' }}>No audit events recorded yet.</p>
          </div>
        ) : (
          logs.map((log, idx) => {
            const meta = ACTION_META[log.action] || { icon: ShieldCheck, color: '#64748b', bg: '#f1f5f9' };
            const Icon = meta.icon;
            return (
              <motion.div
                key={log.id || idx}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
                style={S.row}
              >
                {/* Action */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                    <Icon size={15} color={meta.color} />
                  </div>
                  <span style={{ fontWeight: 600, fontSize: '0.82rem', color: meta.color, lineHeight: 1.3 }}>
                    {log.action ? log.action.replace(/_/g, ' ') : '—'}
                  </span>
                </div>

                {/* Patient ID */}
                <span style={{ fontSize: '0.82rem', color: '#64748b', fontFamily: 'monospace' }}>
                  {log.patientId ? log.patientId.substring(0, 12) + '…' : '—'}
                </span>

                {/* Old Value */}
                <span style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                  {log.oldValue || '—'}
                </span>

                {/* New Value */}
                <span style={{ fontSize: '0.85rem', color: '#0f172a', fontWeight: 500, wordBreak: 'break-all' }}>
                  {log.newValue || '—'}
                </span>

                {/* Timestamp */}
                <span style={S.label}>
                  {log.timestamp
                    ? new Date(log.timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                    : '—'}
                </span>
              </motion.div>
            );
          })
        )}
      </div>
    </DashboardLayout>
  );
};

export default AuditLogPage;