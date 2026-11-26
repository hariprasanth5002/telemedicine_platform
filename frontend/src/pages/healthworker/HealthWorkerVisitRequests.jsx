import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, Clock, MapPin, User, FileText, CheckCircle, XCircle, AlertCircle, 
  Search, ChevronRight, X, AlertTriangle, ArrowLeft, RefreshCw
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { 
  getHwVisitRequests, getUnassignedVisitRequests,
  scheduleVisit, rescheduleVisit, hwCancelVisit, getHwDateVisits 
} from '../../services/healthWorkerService';

const STATUS_TABS = [
  { key: 'REQUESTED',                    label: 'Requested Visits' },
  { key: 'PENDING_PATIENT_CONFIRMATION', label: 'Pending Confirmation' },
  { key: 'CONFIRMED',                    label: 'Confirmed Visits' },
  { key: 'ALL',                          label: 'All Visits' },
];

const HealthWorkerVisitRequests = () => {
  const [activeTab, setActiveTab]       = useState('REQUESTED');
  const [visits, setVisits]             = useState([]);
  const [loading, setLoading]           = useState(true);
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [isRescheduling, setIsRescheduling]       = useState(false);
  const localUser                       = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate                        = useNavigate();

  // Schedule Form
  const [scheduledDate, setScheduledDate] = useState('');
  const [scheduledTime, setScheduledTime] = useState('10:00 AM');
  const [hwInstructions, setHwInstructions] = useState('');
  const [dateConflicts, setDateConflicts] = useState([]);
  const [submitting, setSubmitting]     = useState(false);
  const [error, setError]               = useState('');

  useEffect(() => {
    fetchVisits();
  }, [activeTab]);

  const fetchVisits = async () => {
    try {
      setLoading(true);
      const filterStatus = activeTab === 'ALL' ? '' : activeTab;

      // Fetch both my assigned requests AND unassigned (open) requests
      const [myRes, unassignedRes] = await Promise.allSettled([
        getHwVisitRequests(filterStatus),
        // Only fetch unassigned for REQUESTED tab or ALL tab
        (filterStatus === 'REQUESTED' || filterStatus === '')
          ? getUnassignedVisitRequests()
          : Promise.resolve({ data: [] }),
      ]);

      const myList = myRes.status === 'fulfilled' ? (myRes.value?.data || []) : [];
      const unassignedList = unassignedRes.status === 'fulfilled' ? (unassignedRes.value?.data || []) : [];

      // Merge and deduplicate by id
      const map = new Map();
      [...unassignedList, ...myList].forEach(item => {
        if (item && item.id) map.set(item.id, item);
      });
      setVisits(Array.from(map.values()));
    } catch (e) {
      console.error('Failed to fetch visit requests:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenScheduleModal = (visit, reschedule = false) => {
    setSelectedVisit(visit);
    setIsRescheduling(reschedule);
    const initialDate = visit.scheduledDate || visit.preferredDate || new Date().toISOString().split('T')[0];
    setScheduledDate(initialDate);
    setScheduledTime(visit.scheduledTime || '10:00 AM');
    setHwInstructions(visit.hwInstructions || '');
    setError('');
    setShowScheduleModal(true);
    fetchDateConflicts(initialDate);
  };

  const handleDateChange = (newDate) => {
    setScheduledDate(newDate);
    fetchDateConflicts(newDate);
  };

  const fetchDateConflicts = async (date) => {
    if (!date) return;
    try {
      const res = await getHwDateVisits(date);
      setDateConflicts(res.data || []);
    } catch (e) {
      console.error('Failed to check date conflicts:', e);
    }
  };

  const handleScheduleSubmit = async () => {
    if (!scheduledDate || !scheduledTime) {
      setError('Please select both a date and a time slot.');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      if (isRescheduling) {
        await rescheduleVisit(selectedVisit.id, scheduledDate, scheduledTime, hwInstructions);
      } else {
        await scheduleVisit(selectedVisit.id, scheduledDate, scheduledTime, hwInstructions);
      }
      setShowScheduleModal(false);
      fetchVisits();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to schedule visit.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelVisit = async (visitId) => {
    const reason = prompt('Please enter cancellation reason:');
    if (reason === null) return;
    try {
      await hwCancelVisit(visitId, reason);
      fetchVisits();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to cancel visit.');
    }
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {/* Top bar with back button & planner action */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <button
            onClick={() => navigate('/health-worker/dashboard')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', color: '#64748b', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem' }}
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
          <button
            onClick={() => navigate('/health-worker/daily-planner')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 10, border: 'none', background: '#0057a0', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
          >
            <Calendar size={16} /> Open Daily Visit Planner
          </button>
        </div>

        {/* Title */}
        <div style={{ marginBottom: 24 }}>
          <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>
            Health Worker Visit Requests
          </h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Review incoming home visit requests, assign dates and times, and manage your daily plan.
          </p>
        </div>

        {/* Status Tabs */}
        <div style={{ display: 'flex', gap: 6, background: '#f1f5f9', padding: 4, borderRadius: 12, marginBottom: 24, overflowX: 'auto' }}>
          {STATUS_TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '9px 18px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.88rem', whiteSpace: 'nowrap',
                background: activeTab === tab.key ? '#fff' : 'transparent',
                color: activeTab === tab.key ? '#0057a0' : '#64748b',
                boxShadow: activeTab === tab.key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* List of Visit Requests */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[1, 2, 3].map(i => <div key={i} style={{ height: 120, borderRadius: 16, background: '#f0f4f8' }} />)}
          </div>
        ) : visits.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <FileText size={52} color="#cbd5e1" style={{ marginBottom: 12 }} />
            <h3 style={{ color: '#64748b', margin: '0 0 6px' }}>No visit requests in this tab</h3>
            <p style={{ color: '#94a3b8' }}>Requests submitted by patients will appear here for daily planning.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {visits.map((visit, idx) => (
              <motion.div
                key={visit.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.04 }}
                style={{ background: '#fff', borderRadius: 16, padding: '22px 26px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', display: 'flex', flexDirection: 'column', gap: 14 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 800, padding: '4px 10px', borderRadius: 6, background: '#e0f2fe', color: '#0369a1', textTransform: 'uppercase' }}>
                      {visit.visitType?.replace(/_/g, ' ')}
                    </span>
                    <h3 style={{ margin: '8px 0 4px', fontSize: '1.15rem', color: '#0f172a', fontWeight: 800 }}>
                      Reason: {visit.reasonForVisit}
                    </h3>
                  </div>

                  <span style={{ padding: '6px 14px', borderRadius: 20, background: getStatusBg(visit.status), color: getStatusColor(visit.status), fontSize: '0.8rem', fontWeight: 700 }}>
                    {visit.status?.replace(/_/g, ' ')}
                  </span>
                </div>

                {/* Info row */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12, background: '#f8fafc', padding: 14, borderRadius: 12 }}>
                  <div>
                    <span style={labelStyle}>Patient Address</span>
                    <div style={{ fontSize: '0.9rem', color: '#1e293b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                      <MapPin size={14} color="#0057a0" /> {visit.patientAddress}
                    </div>
                  </div>

                  {visit.preferredDate && (
                    <div>
                      <span style={labelStyle}>Patient Preferred Date</span>
                      <div style={{ fontSize: '0.9rem', color: '#1e293b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Calendar size={14} color="#16a34a" /> {new Date(visit.preferredDate).toLocaleDateString()}
                      </div>
                    </div>
                  )}

                  {visit.scheduledDate && (
                    <div>
                      <span style={labelStyle}>Scheduled Time Slot</span>
                      <div style={{ fontSize: '0.9rem', color: '#0284c7', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Clock size={14} /> {new Date(visit.scheduledDate).toLocaleDateString()} at {visit.scheduledTime}
                      </div>
                    </div>
                  )}
                </div>

                {visit.patientNotes && (
                  <div style={{ fontSize: '0.85rem', color: '#475569' }}>
                    <strong>Patient Notes:</strong> {visit.patientNotes}
                  </div>
                )}

                {/* Action Buttons */}
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, pt: 8, borderTop: '1px solid #f1f5f9' }}>
                  {visit.status === 'REQUESTED' && (
                    <button
                      onClick={() => handleOpenScheduleModal(visit, false)}
                      style={{ padding: '9px 18px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.88rem' }}
                    >
                      Schedule Visit Date & Time
                    </button>
                  )}

                  {['PENDING_PATIENT_CONFIRMATION', 'CONFIRMED'].includes(visit.status) && (
                    <button
                      onClick={() => handleOpenScheduleModal(visit, true)}
                      style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid #0284c7', background: '#fff', color: '#0284c7', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem' }}
                    >
                      Reschedule
                    </button>
                  )}

                  {!['COMPLETED', 'CANCELLED_BY_PATIENT', 'CANCELLED_BY_HEALTH_WORKER', 'DECLINED'].includes(visit.status) && (
                    <button
                      onClick={() => handleCancelVisit(visit.id)}
                      style={{ padding: '8px 16px', borderRadius: 10, border: '1px solid #fca5a5', background: '#fff', color: '#dc2626', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}
                    >
                      Cancel Visit
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Schedule / Reschedule Modal */}
        <AnimatePresence>
          {showScheduleModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 500 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.25rem' }}>
                    {isRescheduling ? 'Reschedule Visit' : 'Schedule Daily Visit Slot'}
                  </h2>
                  <button onClick={() => setShowScheduleModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>
                    <X size={20} />
                  </button>
                </div>

                {error && (
                  <div style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: '0.875rem' }}>
                    {error}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={modalLabelStyle}>Select Visit Date *</label>
                    <input
                      type="date"
                      value={scheduledDate}
                      onChange={e => handleDateChange(e.target.value)}
                      min={new Date().toISOString().split('T')[0]}
                      style={modalInputStyle}
                    />
                  </div>

                  <div>
                    <label style={modalLabelStyle}>Select Visit Time *</label>
                    <select
                      value={scheduledTime}
                      onChange={e => setScheduledTime(e.target.value)}
                      style={modalInputStyle}
                    >
                      {['08:00 AM', '09:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '01:00 PM', '02:00 PM', '03:00 PM', '04:00 PM', '05:00 PM'].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  {/* Conflict warnings display */}
                  {dateConflicts.length > 0 && (
                    <div style={{ background: '#fef3c7', padding: 12, borderRadius: 10, border: '1px solid #fcd34d' }}>
                      <div style={{ fontSize: '0.82rem', color: '#92400e', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
                        <AlertTriangle size={14} /> Existing Visits Scheduled for {scheduledDate}:
                      </div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        {dateConflicts.map(c => (
                          <span key={c.id} style={{ background: '#fff', padding: '3px 8px', borderRadius: 6, fontSize: '0.78rem', color: '#78350f', fontWeight: 600, border: '1px solid #fde68a' }}>
                            {c.scheduledTime} - {c.visitType?.replace(/_/g, ' ')}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label style={modalLabelStyle}>Special Instructions for Patient (Optional)</label>
                    <textarea
                      value={hwInstructions}
                      onChange={e => setHwInstructions(e.target.value)}
                      placeholder="e.g. Keep medical reports ready, stay hydrated before sample collection..."
                      rows={2}
                      style={{ ...modalInputStyle, resize: 'vertical' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                  <button onClick={() => setShowScheduleModal(false)} style={{ flex: 1, padding: '12px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer' }}>
                    Cancel
                  </button>
                  <button onClick={handleScheduleSubmit} disabled={submitting} style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                    {submitting ? 'Confirming...' : 'Confirm Schedule'}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

const labelStyle = { display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' };
const modalLabelStyle = { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: 6 };
const modalInputStyle = { width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box', fontSize: '0.9rem' };

const getStatusBg = (st) => {
  if (st === 'CONFIRMED') return '#f0fdf4';
  if (st === 'PENDING_PATIENT_CONFIRMATION') return '#e0f2fe';
  if (st?.startsWith('CANCELLED') || st === 'DECLINED') return '#fef2f2';
  return '#fef3c7';
};

const getStatusColor = (st) => {
  if (st === 'CONFIRMED') return '#16a34a';
  if (st === 'PENDING_PATIENT_CONFIRMATION') return '#0284c7';
  if (st?.startsWith('CANCELLED') || st === 'DECLINED') return '#dc2626';
  return '#d97706';
};

export default HealthWorkerVisitRequests;