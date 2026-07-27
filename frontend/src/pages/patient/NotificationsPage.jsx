import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, CheckCircle, Stethoscope, FileText, Pill,
  Calendar, Upload, AlertCircle, Check
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';

const TYPE_META = {
  CONSULTATION_CREATED:   { icon: Stethoscope, color: '#0057a0', bg: '#e8f4fd', label: 'Consultation' },
  CONSULTATION:           { icon: Stethoscope, color: '#0057a0', bg: '#e8f4fd', label: 'Consultation' },
  PRESCRIPTION_ISSUED:    { icon: Pill,         color: '#7c3aed', bg: '#ede9fe', label: 'Prescription' },
  REPORT_UPLOADED:        { icon: Upload,        color: '#0891b2', bg: '#e0f7fa', label: 'Report'        },
  APPOINTMENT_ACCEPTED:   { icon: Check,         color: '#16a34a', bg: '#f0fdf4', label: 'Appointment'   },
  APPOINTMENT_COMPLETED:  { icon: CheckCircle,   color: '#16a34a', bg: '#f0fdf4', label: 'Appointment'   },
  APPOINTMENT_STATUS:     { icon: Calendar,      color: '#d97706', bg: '#fef3c7', label: 'Appointment'   },
  APPOINTMENT_REQUEST:    { icon: Calendar,      color: '#d97706', bg: '#fef3c7', label: 'Appointment'   },
  FIELD_VITALS:           { icon: AlertCircle,   color: '#ea580c', bg: '#fff7ed', label: 'Vitals'        },
  MEDICINE_DISPENSED:     { icon: Pill,          color: '#7c3aed', bg: '#ede9fe', label: 'Pharmacy'      },
};

const S = {
  page:  { maxWidth: 820, margin: '0 auto', padding: '32px 24px' },
  label: { fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
};

const NotificationItem = ({ n, onMarkRead }) => {
  const meta = TYPE_META[n.type] || { icon: Bell, color: '#64748b', bg: '#f1f5f9', label: 'Notice' };
  const Icon = meta.icon;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: n.read ? '#fff' : '#f0f7ff',
        borderLeft: n.read ? '4px solid #e2e8f0' : `4px solid ${meta.color}`,
        borderRadius: 12,
        padding: '16px 20px',
        marginBottom: 10,
        display: 'flex',
        gap: 14,
        alignItems: 'flex-start',
        cursor: n.read ? 'default' : 'pointer',
        boxShadow: '0 1px 6px rgba(0,0,0,0.05)',
        transition: 'background 0.15s',
      }}
      onClick={() => !n.read && onMarkRead(n.id)}
    >
      <div style={{ flexShrink: 0, width: 44, height: 44, borderRadius: 12, background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={20} color={meta.color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div>
            <span style={{ fontSize: '0.7rem', fontWeight: 600, color: meta.color, background: meta.bg, padding: '2px 8px', borderRadius: 20 }}>
              {meta.label}
            </span>
            <div style={{ fontWeight: n.read ? 500 : 700, color: '#0f172a', fontSize: '0.95rem', marginTop: 4 }}>
              {n.title}
            </div>
          </div>
          {!n.read && (
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: meta.color, flexShrink: 0, marginTop: 6 }} />
          )}
        </div>
        <p style={{ margin: '4px 0 0', color: '#475569', fontSize: '0.875rem', lineHeight: 1.5 }}>{n.message}</p>
        <div style={{ ...S.label, marginTop: 6 }}>
          {new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
        </div>
      </div>
    </motion.div>
  );
};

const NotificationsPage = () => {
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  const fetchNotifications = async () => {
    try {
      const res = await api.get('/notifications');
      const data = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setNotifications(data.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchNotifications(); }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    } catch (e) { console.error(e); }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    } catch (e) { console.error(e); }
  };

  const filtered = filter === 'unread' ? notifications.filter(n => !n.read) : notifications;
  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <DashboardLayout user={localUser}>
      <div style={S.page}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Notifications</h1>
            <p style={{ margin: 0, color: '#64748b' }}>
              {unreadCount > 0
                ? `${unreadCount} unread notification${unreadCount > 1 ? 's' : ''}`
                : 'All caught up!'}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllRead}
              style={{ padding: '10px 20px', borderRadius: 10, border: '1.5px solid #0057a0', background: '#fff', color: '#0057a0', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem' }}
            >
              Mark all as read
            </button>
          )}
        </div>

        {/* Filter Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 20, borderBottom: '2px solid #e2e8f0' }}>
          {['all', 'unread'].map(tab => (
            <button key={tab} onClick={() => setFilter(tab)} style={{
              padding: '10px 20px', background: 'none', border: 'none', cursor: 'pointer',
              fontWeight: filter === tab ? 700 : 500,
              color: filter === tab ? '#0057a0' : '#64748b',
              fontSize: '0.9rem',
              borderBottom: filter === tab ? '3px solid #0057a0' : '3px solid transparent',
              marginBottom: -2,
            }}>
              {tab === 'all' ? 'All' : 'Unread'}
              {tab === 'unread' && unreadCount > 0 && (
                <span style={{ marginLeft: 6, background: '#dc2626', color: '#fff', fontSize: '0.7rem', fontWeight: 700, padding: '2px 7px', borderRadius: 20 }}>
                  {unreadCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Content */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map(i => <div key={i} style={{ height: 88, borderRadius: 16, background: '#f0f0f0' }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
            <Bell size={48} style={{ marginBottom: 16, opacity: 0.3 }} />
            <p style={{ fontSize: '1.05rem' }}>
              {filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}
            </p>
          </div>
        ) : (
          <AnimatePresence>
            {filtered.map(n => (
              <NotificationItem key={n.id} n={n} onMarkRead={markRead} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </DashboardLayout>
  );
};

export default NotificationsPage;