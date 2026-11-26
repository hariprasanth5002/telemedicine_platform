import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Clock, CheckCircle, XCircle, AlertCircle, Plus, ChevronRight,
  Stethoscope, Video, Home, FileText, X, Upload, Loader, RefreshCw,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  getPatientAppointments, respondToAppointment, patientCancelAppointment,
} from '../../services/appointmentService';
import { useNavigate } from 'react-router-dom';

// ── Constants ─────────────────────────────────────────────────────────────────

const CONSULTATION_TYPES = [
  { value: 'CLINIC_VISIT',        label: 'Clinic Visit',       icon: Stethoscope },
  { value: 'VIDEO_CONSULTATION',  label: 'Video Consultation', icon: Video },
  { value: 'HOME_VISIT',          label: 'Home Visit',         icon: Home },
];

const STATUS_META = {
  REQUESTED:                    { label: 'Requested',              color: '#0057a0', bg: '#e8f4fd',  icon: <AlertCircle size={13}/> },
  PENDING_PATIENT_CONFIRMATION: { label: 'Awaiting Your Response', color: '#d97706', bg: '#fef3c7',  icon: <Clock size={13}/> },
  CONFIRMED:                    { label: 'Confirmed',              color: '#16a34a', bg: '#f0fdf4',  icon: <CheckCircle size={13}/> },
  ONGOING:                      { label: 'Ongoing',               color: '#7c3aed', bg: '#f5f3ff',  icon: <Clock size={13}/> },
  COMPLETED:                    { label: 'Completed',             color: '#475569', bg: '#f1f5f9',  icon: <CheckCircle size={13}/> },
  DECLINED:                     { label: 'Declined',              color: '#dc2626', bg: '#fef2f2',  icon: <XCircle size={13}/> },
  CANCELLED_BY_PATIENT:         { label: 'Cancelled by You',      color: '#dc2626', bg: '#fef2f2',  icon: <XCircle size={13}/> },
  CANCELLED_BY_DOCTOR:          { label: 'Cancelled by Doctor',   color: '#dc2626', bg: '#fef2f2',  icon: <XCircle size={13}/> },
};

const TERMINAL = ['COMPLETED', 'DECLINED', 'CANCELLED_BY_PATIENT', 'CANCELLED_BY_DOCTOR'];

const fmtDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtTs  = (d) => d ? new Date(d).toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

// ── Styles ────────────────────────────────────────────────────────────────────

const inputStyle = {
  width: '100%', padding: '11px 14px', borderRadius: 10,
  border: '1.5px solid #e2e8f0', fontSize: '0.9rem',
  boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit',
};
const labelStyle = {
  display: 'block', fontSize: '0.83rem', fontWeight: 600,
  color: '#444', marginBottom: 6,
};

// ── Status Badge ──────────────────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const m = STATUS_META[status] || { label: status, color: '#64748b', bg: '#f1f5f9', icon: null };
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: '4px 12px', borderRadius: 20,
      background: m.bg, color: m.color,
      fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap',
    }}>
      {m.icon} {m.label}
    </span>
  );
};

// ── Confirm / Decline Modal ───────────────────────────────────────────────────
const RespondModal = ({ appt, onClose, onDone }) => {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason]       = useState('');
  const [loading, setLoading]     = useState(false);
  const [err, setErr]             = useState('');

  const handle = async (accepted) => {
    setLoading(true); setErr('');
    try {
      await respondToAppointment(appt.id, accepted, reason);
      onDone();
    } catch (e) {
      setErr(e.response?.data?.message || 'Action failed.');
    } finally { setLoading(false); }
  };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin: '0 0 6px', color: '#1a1a2e' }}>Respond to Appointment</h2>
      <p style={{ margin: '0 0 18px', color: '#64748b', fontSize: '0.9rem' }}>
        Your doctor scheduled: <strong>{fmtDate(appt.scheduledDate)}</strong> at <strong>{appt.scheduledTime}</strong>
      </p>
      {appt.doctorInstructions && (
        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, padding: '12px 14px', marginBottom: 16, fontSize: '0.875rem', color: '#0c4a6e' }}>
          <strong>Doctor's Instructions:</strong> {appt.doctorInstructions}
        </div>
      )}
      {err && <ErrBox msg={err} />}
      {declining ? (
        <>
          <label style={labelStyle}>Reason for declining (optional)</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
            placeholder="Let the doctor know why…"
            style={{ ...inputStyle, resize: 'vertical', marginBottom: 16 }} />
          <div style={{ display: 'flex', gap: 12 }}>
            <Btn label="Cancel" onClick={() => setDeclining(false)} outline />
            <Btn label={loading ? 'Declining…' : 'Confirm Decline'} onClick={() => handle(false)}
              disabled={loading} danger />
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', gap: 12 }}>
          <Btn label={loading ? 'Confirming…' : '✓ Accept Appointment'}
            onClick={() => handle(true)} disabled={loading} />
          <Btn label="✕ Decline" onClick={() => setDeclining(true)} outline danger />
        </div>
      )}
    </Overlay>
  );
};

// ── Cancel Modal ──────────────────────────────────────────────────────────────
const CancelModal = ({ appt, onClose, onDone }) => {
  const [reason, setReason]   = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr]         = useState('');

  const handle = async () => {
    setLoading(true); setErr('');
    try {
      await patientCancelAppointment(appt.id, reason);
      onDone();
    } catch (e) {
      setErr(e.response?.data?.message || 'Cancellation failed.');
    } finally { setLoading(false); }
  };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin: '0 0 6px', color: '#1a1a2e' }}>Cancel Appointment</h2>
      <p style={{ margin: '0 0 18px', color: '#64748b', fontSize: '0.9rem' }}>
        Appointment on <strong>{fmtDate(appt.scheduledDate || appt.preferredDate)}</strong>
      </p>
      {err && <ErrBox msg={err} />}
      <label style={labelStyle}>Reason (optional)</label>
      <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
        style={{ ...inputStyle, resize: 'vertical', marginBottom: 16 }} />
      <div style={{ display: 'flex', gap: 12 }}>
        <Btn label="Go Back" onClick={onClose} outline />
        <Btn label={loading ? 'Cancelling…' : 'Cancel Appointment'} onClick={handle}
          disabled={loading} danger />
      </div>
    </Overlay>
  );
};

// ── Appointment Card ──────────────────────────────────────────────────────────
const AppointmentCard = ({ appt, expanded, onToggle, onRespond, onCancel, idx }) => {
  const typeInfo = CONSULTATION_TYPES.find(t => t.value === appt.consultationType) || CONSULTATION_TYPES[0];
  const TypeIcon = typeInfo.icon;
  const needsResponse = appt.status === 'PENDING_PATIENT_CONFIRMATION';
  const canCancel = ['REQUESTED', 'PENDING_PATIENT_CONFIRMATION', 'CONFIRMED'].includes(appt.status)
    && appt.scheduledDate
    && new Date(appt.scheduledDate + 'T00:00:00') > new Date(new Date().toDateString());
  const canCancelRequested = appt.status === 'REQUESTED';

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.04 }}
      style={{
        background: '#fff', borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
        border: needsResponse ? '2px solid #d97706' : expanded ? '2px solid #0057a0' : '1px solid #e8f0fe',
        overflow: 'hidden',
      }}>
      {needsResponse && (
        <div style={{ background: '#fef3c7', padding: '8px 20px', fontSize: '0.82rem', fontWeight: 600, color: '#92400e', display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={14} /> Action required — confirm or decline your appointment
        </div>
      )}
      <div style={{ padding: '18px 20px', cursor: 'pointer' }} onClick={onToggle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#e8f4fd', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <TypeIcon size={20} color="#0057a0" />
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                {appt.reasonForConsultation || appt.chiefComplaint || 'Appointment'}
              </div>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: '#64748b' }}>
                <span>{typeInfo.label}</span>
                {appt.scheduledDate
                  ? <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12}/> {fmtDate(appt.scheduledDate)} {appt.scheduledTime && `@ ${appt.scheduledTime}`}</span>
                  : appt.preferredDate && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12}/> Preferred: {fmtDate(appt.preferredDate)}</span>
                }
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge status={appt.status} />
            <ChevronRight size={16} color={expanded ? '#0057a0' : '#cbd5e1'}
              style={{ transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
          </div>
        </div>
      </div>

      {['CONFIRMED', 'ONGOING'].includes(appt.status) && appt.scheduledDate && (
          <div style={{ background: '#f0fdf4', padding: '10px 20px', borderTop: '1px solid #bbf7d0', borderBottom: '1px solid #bbf7d0', display: 'flex', alignItems: 'center', gap: 8, color: '#166534', fontSize: '0.9rem', fontWeight: 600 }}>
            <Calendar size={16} />
            Scheduled For: {fmtDate(appt.scheduledDate)} {appt.scheduledTime && `at ${appt.scheduledTime}`}
          </div>
      )}

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <div style={{ padding: '0 20px 20px', borderTop: '1px solid #f1f5f9' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px,1fr))', gap: 12, marginTop: 16 }}>
                {appt.patientNotes && <InfoChip label="Your Notes" value={appt.patientNotes} />}
                {appt.doctorInstructions && <InfoChip label="Doctor's Instructions" value={appt.doctorInstructions} />}
                {appt.cancellationReason && <InfoChip label="Cancellation Reason" value={appt.cancellationReason} />}
                <InfoChip label="Requested On" value={fmtTs(appt.createdAt)} />
              </div>
              {(needsResponse || canCancel || canCancelRequested || (['CONFIRMED', 'ONGOING'].includes(appt.status) && appt.consultationType === 'VIDEO_CONSULTATION')) && (
                <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                  {needsResponse && <Btn label="Respond to Schedule" onClick={() => onRespond(appt)} />}
                  {['CONFIRMED', 'ONGOING'].includes(appt.status) && appt.consultationType === 'VIDEO_CONSULTATION' && (
                    <button 
                      onClick={() => window.location.href = `/video/${appt.id}`}
                      style={{ 
                        padding: '10px 18px', borderRadius: 8, background: '#16a34a', color: '#fff', 
                        fontWeight: 600, fontSize: '0.82rem', border: 'none', cursor: 'pointer',
                        display: 'flex', alignItems: 'center', gap: 6 
                      }}
                    >
                      <Video size={14} /> Join Video Call
                    </button>
                  )}
                  {(canCancel || canCancelRequested) && <Btn label="Cancel Appointment" onClick={() => onCancel(appt)} outline danger />}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const PatientAppointments = () => {
  const navigate    = useNavigate();
  const localUser   = JSON.parse(localStorage.getItem('user') || '{}');
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [tab, setTab]                   = useState('active');
  const [expanded, setExpanded]         = useState(null);
  const [respondAppt, setRespondAppt]   = useState(null);
  const [cancelAppt, setCancelAppt]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getPatientAppointments();
      setAppointments(res.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const active   = appointments.filter(a => !TERMINAL.includes(a.status));
  const past     = appointments.filter(a => TERMINAL.includes(a.status));
  const pending  = appointments.filter(a => a.status === 'PENDING_PATIENT_CONFIRMATION');
  const displayed = tab === 'active' ? active : past;

  const tabStyle = (t) => ({
    padding: '10px 22px', borderRadius: 10, border: 'none', cursor: 'pointer',
    fontWeight: 600, fontSize: '0.88rem',
    background: tab === t ? '#0057a0' : 'transparent',
    color: tab === t ? '#fff' : '#64748b', transition: 'all 0.2s',
    display: 'flex', alignItems: 'center', gap: 6,
  });

  const onDone = () => { setRespondAppt(null); setCancelAppt(null); load(); };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>My Appointments</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Track and manage your appointment requests.</p>
          </div>
          <button onClick={() => navigate('/patient/doctors')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 22px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#0057a0,#00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem' }}>
            <Plus size={16} /> New Request
          </button>
        </div>

        {pending.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 14, padding: '14px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
            <AlertCircle size={20} color="#d97706" />
            <span style={{ color: '#92400e', fontWeight: 600, fontSize: '0.9rem' }}>
              You have {pending.length} appointment{pending.length > 1 ? 's' : ''} awaiting your confirmation.
            </span>
          </motion.div>
        )}

        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 12, padding: 4, marginBottom: 24, width: 'fit-content' }}>
          <button style={tabStyle('active')} onClick={() => setTab('active')}>
            Active
            {active.length > 0 && <span style={{ background: tab==='active'?'#ffffff30':'#0057a020', color: tab==='active'?'#fff':'#0057a0', borderRadius: 20, padding: '1px 8px', fontSize: '0.75rem', fontWeight: 700 }}>{active.length}</span>}
          </button>
          <button style={tabStyle('past')} onClick={() => setTab('past')}>
            History
            {past.length > 0 && <span style={{ background: tab==='past'?'#ffffff30':'#64748b20', color: tab==='past'?'#fff':'#64748b', borderRadius: 20, padding: '1px 8px', fontSize: '0.75rem', fontWeight: 700 }}>{past.length}</span>}
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[1,2,3].map(i => <div key={i} style={{ height: 88, borderRadius: 16, background: '#f0f0f0' }} />)}
          </div>
        ) : displayed.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <Calendar size={48} color="#c5d5e8" style={{ marginBottom: 16 }} />
            <h3 style={{ color: '#64748b', margin: '0 0 8px' }}>{tab === 'active' ? 'No active appointments' : 'No past appointments'}</h3>
            <p style={{ color: '#94a3b8', marginBottom: 24 }}>Find a doctor to submit an appointment request.</p>
            <button onClick={() => navigate('/patient/doctors')}
              style={{ padding: '11px 28px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#0057a0,#00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              Find a Doctor
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {displayed.map((a, i) => (
              <AppointmentCard key={a.id} appt={a} idx={i}
                expanded={expanded === a.id}
                onToggle={() => setExpanded(p => p === a.id ? null : a.id)}
                onRespond={setRespondAppt}
                onCancel={setCancelAppt} />
            ))}
          </div>
        )}
      </div>

      {respondAppt && <RespondModal appt={respondAppt} onClose={() => setRespondAppt(null)} onDone={onDone} />}
      {cancelAppt  && <CancelModal  appt={cancelAppt}  onClose={() => setCancelAppt(null)}  onDone={onDone} />}
    </DashboardLayout>
  );
};

export default PatientAppointments;

// ── Shared micro-components ───────────────────────────────────────────────────
function Overlay({ children, onClose }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 500, maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
        <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16, background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}><X size={20}/></button>
        {children}
      </motion.div>
    </div>
  );
}

function InfoChip({ label, value }) {
  return (
    <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
      <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 }}>{label}</div>
      <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.875rem', lineHeight: 1.4 }}>{value}</div>
    </div>
  );
}

function Btn({ label, onClick, disabled, outline, danger }) {
  const bg = outline ? '#fff' : danger ? '#fef2f2' : 'linear-gradient(135deg,#0057a0,#00b4d8)';
  const color = outline && danger ? '#dc2626' : outline ? '#64748b' : '#fff';
  const border = outline ? `1.5px solid ${danger ? '#fca5a5' : '#e2e8f0'}` : 'none';
  return (
    <button onClick={onClick} disabled={disabled}
      style={{ padding: '10px 20px', borderRadius: 10, border, background: bg, color, fontWeight: 700, fontSize: '0.875rem', cursor: disabled ? 'not-allowed' : 'pointer', opacity: disabled ? 0.6 : 1 }}>
      {label}
    </button>
  );
}

function ErrBox({ msg }) {
  return (
    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10, padding: '10px 14px', color: '#dc2626', marginBottom: 14, fontSize: '0.875rem' }}>{msg}</div>
  );
}
