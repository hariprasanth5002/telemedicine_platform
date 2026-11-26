import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell, CheckCircle, Stethoscope, FileText, Pill,
  Calendar, Upload, AlertCircle, Check, Home, ArrowRight, Video, Clock
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

const TYPE_META = {
  CONSULTATION_CREATED:         { icon: Stethoscope, color: '#0057a0', bg: '#e8f4fd', label: 'Consultation',  link: '/patient/consultations' },
  CONSULTATION:                 { icon: Stethoscope, color: '#0057a0', bg: '#e8f4fd', label: 'Consultation',  link: '/patient/consultations' },
  PRESCRIPTION_ISSUED:          { icon: Pill,         color: '#7c3aed', bg: '#ede9fe', label: 'Prescription',  link: '/patient/prescriptions' },
  REPORT_UPLOADED:              { icon: Upload,        color: '#0891b2', bg: '#e0f7fa', label: 'Report',        link: '/patient/health-records' },
  APPOINTMENT_ACCEPTED:         { icon: Check,         color: '#16a34a', bg: '#f0fdf4', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_COMPLETED:        { icon: CheckCircle,   color: '#16a34a', bg: '#f0fdf4', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_STATUS:           { icon: Calendar,      color: '#d97706', bg: '#fef3c7', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_REQUEST:          { icon: Calendar,      color: '#d97706', bg: '#fef3c7', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_SCHEDULED:        { icon: Calendar,      color: '#d97706', bg: '#fef3c7', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_CONFIRMED:        { icon: CheckCircle,   color: '#16a34a', bg: '#f0fdf4', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_DECLINED:         { icon: AlertCircle,   color: '#dc2626', bg: '#fef2f2', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_ONGOING:          { icon: Calendar,      color: '#7c3aed', bg: '#f5f3ff', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_CANCELLED:        { icon: AlertCircle,   color: '#dc2626', bg: '#fef2f2', label: 'Appointment',   link: '/patient/appointments' },
  APPOINTMENT_RESCHEDULED:      { icon: Calendar,      color: '#d97706', bg: '#fef3c7', label: 'Appointment',   link: '/patient/appointments' },
  FIELD_VITALS:                 { icon: AlertCircle,   color: '#ea580c', bg: '#fff7ed', label: 'Vitals',        link: null },
  MEDICINE_DISPENSED:           { icon: Pill,          color: '#7c3aed', bg: '#ede9fe', label: 'Pharmacy',      link: '/patient/pharmacy' },
  HW_VISIT_REQUEST:             { icon: Home,          color: '#16a34a', bg: '#f0fdf4', label: 'Health Worker', link: '/patient/health-worker' },
  HW_VISIT_SCHEDULED:           { icon: Home,          color: '#16a34a', bg: '#f0fdf4', label: 'Health Worker', link: '/patient/health-worker' },
  HW_VISIT_CONFIRMED:           { icon: CheckCircle,   color: '#16a34a', bg: '#f0fdf4', label: 'Health Worker', link: '/patient/health-worker' },
  HW_VISIT_CANCELLED:           { icon: AlertCircle,   color: '#dc2626', bg: '#fef2f2', label: 'Health Worker', link: '/patient/health-worker' },
  HW_VISIT_RESCHEDULED:         { icon: Home,          color: '#d97706', bg: '#fef3c7', label: 'Health Worker', link: '/patient/health-worker' },
  HEALTH_WORKER_REQUEST:        { icon: Home,          color: '#16a34a', bg: '#f0fdf4', label: 'Health Worker', link: '/patient/health-worker' },
  // ── Video Consultation ─────────────────────────────────────────────────────────────────
  VIDEO_CONSULTATION_CONFIRMED: { icon: Video,         color: '#0057a0', bg: '#e8f4fd', label: 'Video Call',    link: '/patient/appointments' },
  VIDEO_REMINDER_60MIN:         { icon: Clock,         color: '#7c3aed', bg: '#f5f3ff', label: 'Video Reminder', link: '/patient/appointments' },
  VIDEO_REMINDER_10MIN:         { icon: Video,         color: '#ea580c', bg: '#fff7ed', label: 'Join Now!',      link: '/patient/appointments' },
  VIDEO_CONSULTATION_STARTED:   { icon: Video,         color: '#16a34a', bg: '#f0fdf4', label: 'Video Call',    link: '/patient/appointments' },
  VIDEO_CONSULTATION_COMPLETED: { icon: CheckCircle,   color: '#16a34a', bg: '#f0fdf4', label: 'Video Call',    link: '/patient/appointments' },
};

const S = {
  page:  { maxWidth: 820, margin: '0 auto', padding: '32px 24px' },
  label: { fontSize: '0.75rem', fontWeight: 600, color: '#94a3b8', textTransform: 'uppercase', letterSpacing: 0.5 },
};

const NotificationItem = ({ n, onMarkRead, onNavigate }) => {
  const meta = TYPE_META[n.type] || { icon: Bell, color: '#64748b', bg: '#f1f5f9', label: 'Notice', link: null };
  const Icon = meta.icon;
  const isActionable = n.type?.includes('APPOINTMENT_SCHEDULED') || n.type?.includes('APPOINTMENT_RESCHEDULED');
  const isVideoReminder10 = n.type === 'VIDEO_REMINDER_10MIN';
  const isVideoConfirmed = n.type === 'VIDEO_CONSULTATION_CONFIRMED';

  const handleClick = () => {
    if (meta.link) onNavigate(meta.link);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: isVideoReminder10 ? '#fff7ed' : (n.read ? '#fff' : '#f0f7ff'),
        borderLeft: isVideoReminder10
          ? '4px solid #ea580c'
          : (n.read ? '4px solid #e2e8f0' : `4px solid ${meta.color}`),
        borderRadius: 12,
        padding: '16px 20px',
        marginBottom: 10,
        display: 'flex',
        gap: 14,
        alignItems: 'flex-start',
        cursor: meta.link ? 'pointer' : (n.read ? 'default' : 'pointer'),
        boxShadow: isVideoReminder10 ? '0 2px 12px rgba(234,88,12,0.15)' : '0 1px 6px rgba(0,0,0,0.05)',
        transition: 'background 0.15s',
      }}
      onClick={handleClick}
      whileHover={meta.link ? { scale: 1.005 } : {}}
    >
      <div style={{ flexShrink: 0, width: 44, height: 44, borderRadius: 12, background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Icon size={20} color={meta.color} />
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div style={{ flex: 1 }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 600, color: meta.color, background: meta.bg, padding: '2px 8px', borderRadius: 20 }}>
              {meta.label}
            </span>
            <div style={{ fontWeight: n.read ? 500 : 700, color: '#0f172a', fontSize: '0.95rem', marginTop: 4 }}>
              {n.title}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {!n.read && (
              <button 
                onClick={(e) => { e.stopPropagation(); onMarkRead(n.id); }}
                style={{ background: 'none', border: `1px solid ${meta.color}`, color: meta.color, fontSize: '0.75rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontWeight: 600, padding: '4px 8px', borderRadius: 6 }}
                title="Mark as read"
              >
                <Check size={14} /> Mark as read
              </button>
            )}
            {meta.link && (
              <ArrowRight size={14} color={meta.color} />
            )}
          </div>
        </div>
        <p style={{ margin: '4px 0 0', color: '#475569', fontSize: '0.875rem', lineHeight: 1.5 }}>{n.message}</p>
        {isActionable && (
          <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, background: meta.bg, color: meta.color, fontSize: '0.78rem', fontWeight: 700, padding: '4px 10px', borderRadius: 8 }}>
            <Calendar size={12} /> Tap to confirm or decline →
          </div>
        )}
        {isVideoReminder10 && (
          <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, background: '#ea580c', color: '#fff', fontSize: '0.78rem', fontWeight: 700, padding: '5px 12px', borderRadius: 8, animation: 'pulse 2s infinite' }}>
            <Video size={12} /> Join Now → Go to Appointments
          </div>
        )}
        {isVideoConfirmed && (
          <div style={{ marginTop: 8, display: 'inline-flex', alignItems: 'center', gap: 6, background: '#e8f4fd', color: '#0057a0', fontSize: '0.78rem', fontWeight: 700, padding: '4px 10px', borderRadius: 8 }}>
            <Clock size={12} /> Join available 10 min before scheduled time
          </div>
        )}
        <div style={{ ...S.label, marginTop: 6 }}>
          {new Date(n.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
        </div>
      </div>
    </motion.div>
  );
};

const NotificationsPage = () => {
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();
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

  useEffect(() => { 
    fetchNotifications(); 
    
    const handleSingleRead = (e) => {
      const { id } = e.detail;
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    };
    const handleAllRead = () => {
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    };

    window.addEventListener('notification-read', handleSingleRead);
    window.addEventListener('notifications-read-all', handleAllRead);

    return () => {
      window.removeEventListener('notification-read', handleSingleRead);
      window.removeEventListener('notifications-read-all', handleAllRead);
    };
  }, []);

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
      window.dispatchEvent(new CustomEvent('notification-read', { detail: { id } }));
    } catch (e) { console.error(e); }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/read-all');
      setNotifications(prev => prev.map(n => ({ ...n, read: true })));
      window.dispatchEvent(new Event('notifications-read-all'));
    } catch (e) { console.error(e); }
  };

  const filtered = notifications.filter(n => !n.read);
  const unreadCount = filtered.length;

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



        {/* Content */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map(i => <div key={i} style={{ height: 88, borderRadius: 16, background: '#f0f0f0' }} />)}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 0', color: '#94a3b8' }}>
            <Bell size={48} style={{ marginBottom: 16, opacity: 0.3 }} />
              No notifications.
          </div>
        ) : (
          <AnimatePresence>
            {filtered.map(n => (
              <NotificationItem key={n.id} n={n} onMarkRead={markRead} onNavigate={navigate} />
            ))}
          </AnimatePresence>
        )}
      </div>
    </DashboardLayout>
  );
};

export default NotificationsPage;