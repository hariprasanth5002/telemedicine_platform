import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Clock, User, FileText, ChevronRight, CheckCircle, XCircle,
  AlertCircle, Stethoscope, Video, Home, X, ChevronDown, Play, Flag, MapPin, Navigation
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  getDoctorAppointments, scheduleAppointment, rescheduleAppointment,
  startAppointment, completeAppointment, doctorCancelAppointment,
  getDoctorDateAppointments,
} from '../../services/appointmentService';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';
import LocationPicker from '../../components/location/LocationPicker';

// ── Constants ─────────────────────────────────────────────────────────────────
const STATUS_META = {
  REQUESTED:                    { label: 'Requested',              color: '#0057a0', bg: '#e8f4fd' },
  PENDING_PATIENT_CONFIRMATION: { label: 'Awaiting Patient',       color: '#d97706', bg: '#fef3c7' },
  CONFIRMED:                    { label: 'Confirmed',              color: '#16a34a', bg: '#f0fdf4' },
  ONGOING:                      { label: 'Ongoing',               color: '#7c3aed', bg: '#f5f3ff' },
  COMPLETED:                    { label: 'Completed',             color: '#475569', bg: '#f1f5f9' },
  DECLINED:                     { label: 'Declined by Patient',   color: '#dc2626', bg: '#fef2f2' },
  CANCELLED_BY_PATIENT:         { label: 'Cancelled by Patient',  color: '#dc2626', bg: '#fef2f2' },
  CANCELLED_BY_DOCTOR:          { label: 'Cancelled',             color: '#dc2626', bg: '#fef2f2' },
};

const CONSULT_ICONS = { CLINIC_VISIT: Stethoscope, VIDEO_CONSULTATION: Video, HOME_VISIT: Home };
const CONSULT_LABELS = { CLINIC_VISIT: 'Clinic Visit', VIDEO_CONSULTATION: 'Video Consultation', HOME_VISIT: 'Home Visit' };

const TIME_SLOTS = [
  '08:00 AM','08:30 AM','09:00 AM','09:30 AM','10:00 AM','10:30 AM',
  '11:00 AM','11:30 AM','12:00 PM','12:30 PM','02:00 PM','02:30 PM',
  '03:00 PM','03:30 PM','04:00 PM','04:30 PM','05:00 PM','05:30 PM',
  '06:00 PM','06:30 PM','07:00 PM','07:30 PM','08:00 PM','08:30 PM',
  '09:00 PM','09:30 PM','10:00 PM','10:30 PM','11:00 PM','11:30 PM',
];

const TERMINAL = ['COMPLETED','DECLINED','CANCELLED_BY_PATIENT','CANCELLED_BY_DOCTOR'];
const fmtDate = (d) => d ? new Date(d+'T00:00:00').toLocaleDateString('en-IN',
  { day:'numeric', month:'short', year:'numeric' }) : '—';
const fmtTs = (d) => d ? new Date(d).toLocaleDateString('en-IN',
  { day:'numeric', month:'short', year:'numeric' }) : '—';
const today = () => new Date().toISOString().split('T')[0];

// ── Shared micro-components ───────────────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const m = STATUS_META[status] || { label: status, color:'#64748b', bg:'#f1f5f9' };
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'4px 12px',
      borderRadius:20, background:m.bg, color:m.color, fontSize:'0.78rem', fontWeight:700, whiteSpace:'nowrap' }}>
      {m.label}
    </span>
  );
};

const InfoChip = ({ label, value }) => (
  <div style={{ background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:10, padding:'10px 12px' }}>
    <div style={{ fontSize:'0.72rem', fontWeight:600, color:'#64748b', textTransform:'uppercase', letterSpacing:0.5, marginBottom:2 }}>{label}</div>
    <div style={{ fontWeight:600, color:'#0f172a', fontSize:'0.875rem', lineHeight:1.4 }}>{value}</div>
  </div>
);

const ErrBox = ({ msg }) => (
  <div style={{ background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:10, padding:'10px 14px',
    color:'#dc2626', marginBottom:14, fontSize:'0.875rem' }}>{msg}</div>
);

const Overlay = ({ children, onClose }) => (
  <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:2000,
    display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
    <motion.div initial={{ scale:0.92, opacity:0 }} animate={{ scale:1, opacity:1 }}
      style={{ background:'#fff', borderRadius:20, padding:32, width:'100%', maxWidth:580,
        maxHeight:'90vh', overflowY:'auto', position:'relative' }}>
      <button onClick={onClose} style={{ position:'absolute', top:16, right:16,
        background:'none', border:'none', cursor:'pointer', color:'#94a3b8' }}><X size={20}/></button>
      {children}
    </motion.div>
  </div>
);

// ── Schedule Modal ────────────────────────────────────────────────────────────
const ScheduleModal = ({ appt, isReschedule, onClose, onDone }) => {
  const [date, setDate]           = useState(appt.scheduledDate || today());
  const [time, setTime]           = useState(appt.scheduledTime || '');
  const [instructions, setInstr]  = useState(appt.doctorInstructions || '');
  const [existing, setExisting]   = useState([]);
  const [loading, setLoading]     = useState(false);
  const [err, setErr]             = useState('');

  // Load existing appointments for chosen date to show conflicts
  useEffect(() => {
    if (!date) return;
    getDoctorDateAppointments(date)
      .then(r => setExisting((r.data || []).filter(a => a.id !== appt.id)))
      .catch(() => {});
  }, [date, appt.id]);

  const takenSlots = existing.map(a => a.scheduledTime).filter(Boolean);

  const submit = async () => {
    if (!date || !time) { setErr('Please select both a date and time.'); return; }
    setLoading(true); setErr('');
    try {
      if (isReschedule) await rescheduleAppointment(appt.id, date, time, instructions);
      else              await scheduleAppointment(appt.id, date, time, instructions);
      onDone();
    } catch (e) {
      setErr(e.response?.data?.message || 'Failed to schedule.');
    } finally { setLoading(false); }
  };

  const inputSt = { width:'100%', padding:'11px 14px', borderRadius:10,
    border:'1.5px solid #e2e8f0', fontSize:'0.9rem', boxSizing:'border-box',
    outline:'none', fontFamily:'inherit' };
  const labelSt = { display:'block', fontSize:'0.83rem', fontWeight:600, color:'#444', marginBottom:6 };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin:'0 0 4px', color:'#1a1a2e' }}>{isReschedule ? 'Reschedule' : 'Schedule'} Appointment</h2>
      <p style={{ margin:'0 0 20px', color:'#64748b', fontSize:'0.875rem' }}>
        Patient: <strong>{appt._patientName || appt.patientId}</strong> · {CONSULT_LABELS[appt.consultationType] || appt.consultationType}
      </p>

      {/* Patient context */}
      <div style={{ background:'#f8fafc', borderRadius:12, padding:'12px 14px', marginBottom:18, fontSize:'0.875rem', color:'#475569' }}>
        <strong>Reason:</strong> {appt.reasonForConsultation || '—'}
        {appt.patientNotes && <div style={{ marginTop:6 }}><strong>Notes:</strong> {appt.patientNotes}</div>}
        {appt.preferredDate && <div style={{ marginTop:6 }}><strong>Preferred date:</strong> {fmtDate(appt.preferredDate)}</div>}
      </div>

      {err && <ErrBox msg={err} />}

      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div>
          <label style={labelSt}>Appointment Date *</label>
          <input type="date" value={date} min={today()}
            onChange={e => setDate(e.target.value)} style={inputSt} />
        </div>

        <div>
          <label style={labelSt}>Appointment Time *</label>
          <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
            {TIME_SLOTS.map(slot => {
              const taken = takenSlots.includes(slot);
              const selected = time === slot;
              return (
                <button key={slot} disabled={taken} onClick={() => !taken && setTime(slot)}
                  style={{ padding:'7px 14px', borderRadius:8, fontSize:'0.82rem', fontWeight:600,
                    cursor: taken ? 'not-allowed' : 'pointer',
                    border: selected ? '2px solid #0057a0' : taken ? '1.5px solid #fca5a5' : '1.5px solid #e2e8f0',
                    background: selected ? '#e8f4fd' : taken ? '#fef2f2' : '#f9fafb',
                    color: selected ? '#0057a0' : taken ? '#dc2626' : '#475569',
                    opacity: taken ? 0.7 : 1 }}>
                  {slot} {taken ? '✕' : ''}
                </button>
              );
            })}
          </div>
          {takenSlots.length > 0 && (
            <p style={{ margin:'8px 0 0', fontSize:'0.78rem', color:'#94a3b8' }}>
              Slots marked ✕ are already booked on this date.
            </p>
          )}
        </div>

        <div>
          <label style={labelSt}>Instructions for Patient (optional)</label>
          <textarea value={instructions} onChange={e => setInstr(e.target.value)} rows={3}
            placeholder="e.g. Bring previous reports, fast for 6 hours…"
            style={{ ...inputSt, resize:'vertical' }} />
        </div>

        <div style={{ display:'flex', gap:12, paddingTop:4 }}>
          <button onClick={onClose}
            style={{ padding:'11px 20px', borderRadius:10, border:'1.5px solid #e2e8f0',
              background:'#fff', color:'#64748b', fontWeight:700, cursor:'pointer', fontSize:'0.875rem' }}>
            Cancel
          </button>
          <button onClick={submit} disabled={loading || !time}
            style={{ flex:1, padding:'11px', borderRadius:10, border:'none',
              background: (loading || !time) ? '#cbd5e1' : 'linear-gradient(135deg,#0057a0,#00b4d8)',
              color:'#fff', fontWeight:700, cursor: (loading||!time)?'not-allowed':'pointer', fontSize:'0.9rem' }}>
            {loading ? 'Saving…' : isReschedule ? 'Confirm Reschedule' : 'Confirm Schedule'}
          </button>
        </div>
      </div>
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
      await doctorCancelAppointment(appt.id, reason);
      onDone();
    } catch (e) {
      setErr(e.response?.data?.message || 'Cancellation failed.');
    } finally { setLoading(false); }
  };

  const inputSt = { width:'100%', padding:'11px 14px', borderRadius:10,
    border:'1.5px solid #e2e8f0', fontSize:'0.9rem', boxSizing:'border-box', resize:'vertical', fontFamily:'inherit' };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin:'0 0 6px', color:'#1a1a2e' }}>Cancel Appointment</h2>
      <p style={{ margin:'0 0 18px', color:'#64748b', fontSize:'0.875rem' }}>
        The patient will be notified and may submit a new request.
      </p>
      {err && <ErrBox msg={err} />}
      <label style={{ display:'block', fontSize:'0.83rem', fontWeight:600, color:'#444', marginBottom:6 }}>
        Reason (optional)
      </label>
      <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3} style={{ ...inputSt, marginBottom:16 }} />
      <div style={{ display:'flex', gap:12 }}>
        <button onClick={onClose}
          style={{ padding:'11px 20px', borderRadius:10, border:'1.5px solid #e2e8f0',
            background:'#fff', color:'#64748b', fontWeight:700, cursor:'pointer' }}>
          Go Back
        </button>
        <button onClick={handle} disabled={loading}
          style={{ flex:1, padding:'11px', borderRadius:10, border:'none',
            background: loading ? '#cbd5e1' : '#fef2f2', color:'#dc2626',
            fontWeight:700, cursor: loading ? 'not-allowed' : 'pointer', border:'1.5px solid #fca5a5' }}>
          {loading ? 'Cancelling…' : 'Cancel Appointment'}
        </button>
      </div>
    </Overlay>
  );
};

// ── Appointment Row Card ──────────────────────────────────────────────────────
const AppointmentRow = ({ appt, expanded, onToggle, onSchedule, onReschedule, onStart, onComplete, onCancel, onViewPatient, idx }) => {
  const TypeIcon = CONSULT_ICONS[appt.consultationType] || Stethoscope;
  const isTerminal = TERMINAL.includes(appt.status);

  return (
    <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }} transition={{ delay:idx*0.03 }}
      style={{ background:'#fff', borderRadius:16, boxShadow:'0 2px 10px rgba(0,0,0,0.05)',
        border: expanded ? '2px solid #0057a0' : '1px solid #e8f0fe', overflow:'hidden' }}>

      {/* Header row */}
      <div style={{ padding:'16px 20px', cursor:'pointer', display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:10 }}
        onClick={onToggle}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ width:42, height:42, borderRadius:12, background:'#e8f4fd',
            display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <TypeIcon size={19} color="#0057a0" />
          </div>
          <div>
            <div style={{ fontWeight:700, color:'#0f172a', marginBottom:3, fontSize:'0.95rem' }}>
              {appt._patientName || 'Patient'} — {CONSULT_LABELS[appt.consultationType] || appt.consultationType}
            </div>
            <div style={{ display:'flex', gap:14, flexWrap:'wrap', fontSize:'0.8rem', color:'#64748b' }}>
              <span>{appt.reasonForConsultation || appt.chiefComplaint || '—'}</span>
              {appt.scheduledDate && (
                <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                  <Calendar size={12}/> {fmtDate(appt.scheduledDate)} {appt.scheduledTime && `@ ${appt.scheduledTime}`}
                </span>
              )}
              {!appt.scheduledDate && appt.preferredDate && (
                <span style={{ display:'flex', alignItems:'center', gap:4, color:'#7c3aed' }}>
                  <Calendar size={12}/> Preferred: {fmtDate(appt.preferredDate)}
                </span>
              )}
            </div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <StatusBadge status={appt.status} />
          <ChevronRight size={16} color={expanded ? '#0057a0' : '#cbd5e1'}
            style={{ transform: expanded ? 'rotate(90deg)' : 'none', transition:'transform 0.2s' }} />
        </div>
      </div>

      {/* Expanded detail */}
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }}
            exit={{ height:0, opacity:0 }} style={{ overflow:'hidden' }}>
            <div style={{ padding:'0 20px 20px', borderTop:'1px solid #f1f5f9' }}>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))', gap:12, marginTop:16 }}>
                {appt.patientNotes && <InfoChip label="Patient Notes" value={appt.patientNotes} />}
                {appt.preferredDate && <InfoChip label="Preferred Date" value={fmtDate(appt.preferredDate)} />}
                {appt.scheduledDate && <InfoChip label="Scheduled" value={`${fmtDate(appt.scheduledDate)}${appt.scheduledTime ? ' @ '+appt.scheduledTime : ''}`} />}
                {appt.doctorInstructions && <InfoChip label="Your Instructions" value={appt.doctorInstructions} />}
                {appt.cancellationReason && <InfoChip label="Cancellation Reason" value={appt.cancellationReason} />}
                <InfoChip label="Requested On" value={fmtTs(appt.createdAt)} />
              </div>

              {/* Home Visit Location Details */}
              {appt.consultationType === 'HOME_VISIT' && (
                <div style={{ marginTop: 20, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
                  <h4 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 6, color: '#1a1a2e' }}>
                    <MapPin size={16} color="#0369a1" /> Visit Location
                  </h4>
                  {appt.visitLocation ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.5 }}>
                        <strong>{appt.visitLocation.fullAddress || [appt.visitLocation.village, appt.visitLocation.city, appt.visitLocation.district, appt.visitLocation.state].filter(Boolean).join(', ')}</strong>
                        {appt.visitLocation.landmark && <div>📍 {appt.visitLocation.landmark}</div>}
                        {appt.visitLocation.pincode && <div>PIN: {appt.visitLocation.pincode}</div>}
                      </div>
                      
                      {appt.visitLocation.latitude && appt.visitLocation.longitude && (
                        <div style={{ marginTop: 8 }}>
                          <LocationPicker 
                            value={appt.visitLocation} 
                            readOnly 
                            compact 
                          />
                          <a
                            href={`https://www.google.com/maps/dir/?api=1&destination=${appt.visitLocation.latitude},${appt.visitLocation.longitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              display: 'inline-flex', alignItems: 'center', gap: 6, padding: '9px 16px',
                              borderRadius: 10, background: 'linear-gradient(135deg, #16a34a, #22c55e)',
                              color: '#fff', fontWeight: 600, fontSize: '0.85rem', textDecoration: 'none',
                              marginTop: 12
                            }}
                          >
                            <Navigation size={14} /> Navigate to Patient
                          </a>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div style={{ fontSize: '0.9rem', color: '#64748b' }}>
                      {/* Fallback for legacy records */}
                      {appt.patientAddress ? (
                        <>Legacy Address: {appt.patientAddress}</>
                      ) : (
                        <>Location not provided.</>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Action buttons */}
              {!isTerminal && (
                <div style={{ display:'flex', gap:10, marginTop:18, flexWrap:'wrap' }}>
                  {appt.status === 'REQUESTED' && (
                    <ActionBtn icon={<Calendar size={14}/>} label="Schedule" onClick={() => onSchedule(appt)} primary />
                  )}
                  {['CONFIRMED','PENDING_PATIENT_CONFIRMATION'].includes(appt.status) && (
                    <ActionBtn icon={<Calendar size={14}/>} label="Reschedule" onClick={() => onReschedule(appt)} />
                  )}
                  {appt.status === 'CONFIRMED' && appt.consultationType !== 'VIDEO_CONSULTATION' && (
                    <ActionBtn icon={<Play size={14}/>} label="Start Appointment" onClick={() => onStart(appt)} primary />
                  )}
                  {['CONFIRMED', 'ONGOING'].includes(appt.status) && appt.consultationType === 'VIDEO_CONSULTATION' && (
                    <ActionBtn 
                      icon={<Video size={14}/>} 
                      label="Join Video Call" 
                      onClick={() => {
                        // Mark as ongoing if confirmed before joining
                        if (appt.status === 'CONFIRMED') onStart(appt);
                        window.location.href = `/video/${appt.id}`;
                      }} 
                      primary 
                    />
                  )}
                  {appt.status === 'ONGOING' && (
                    <ActionBtn icon={<Flag size={14}/>} label="Complete" onClick={() => onComplete(appt)} green />
                  )}
                  <ActionBtn icon={<User size={14}/>} label="View Patient" onClick={() => onViewPatient(appt.patientId)} />
                  <ActionBtn icon={<XCircle size={14}/>} label="Cancel" onClick={() => onCancel(appt)} danger />
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const ActionBtn = ({ icon, label, onClick, primary, danger, green }) => {
  const bg = primary ? 'linear-gradient(135deg,#0057a0,#00b4d8)'
    : danger ? '#fef2f2' : green ? '#f0fdf4' : '#f1f5f9';
  const color = primary ? '#fff' : danger ? '#dc2626' : green ? '#16a34a' : '#475569';
  const border = danger ? '1.5px solid #fca5a5' : green ? '1.5px solid #86efac' : 'none';
  return (
    <button onClick={onClick}
      style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 16px', borderRadius:10,
        border, background:bg, color, fontWeight:600, fontSize:'0.82rem', cursor:'pointer' }}>
      {icon} {label}
    </button>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const DoctorAppointmentRequests = () => {
  const navigate  = useNavigate();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [tab, setTab]                   = useState('pending');
  const [expanded, setExpanded]         = useState(null);
  const [scheduleAppt, setScheduleAppt] = useState(null);
  const [rescheduleAppt, setRescheduleAppt] = useState(null);
  const [cancelAppt, setCancelAppt]     = useState(null);
  const [actionLoading, setActionLoading] = useState({});
  const [patientNames, setPatientNames] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getDoctorAppointments();
      const list = res.data || [];
      setAppointments(list);
      // Fetch patient names in batch
      const ids = [...new Set(list.map(a => a.patientId).filter(Boolean))];
      const names = {};
      await Promise.allSettled(ids.map(async id => {
        try {
          const r = await api.get(`/doctor/patients/${id}`);
          names[id] = r.data?.data?.fullName || 'Patient';
        } catch { names[id] = 'Patient'; }
      }));
      setPatientNames(names);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const apptWithNames = appointments.map(a => ({
    ...a, _patientName: patientNames[a.patientId] || 'Patient',
  }));

  const counts = {
    pending:   apptWithNames.filter(a => a.status === 'REQUESTED').length,
    scheduled: apptWithNames.filter(a => ['PENDING_PATIENT_CONFIRMATION','CONFIRMED','ONGOING'].includes(a.status)).length,
    history:   apptWithNames.filter(a => TERMINAL.includes(a.status)).length,
  };

  const displayed = {
    pending:   apptWithNames.filter(a => a.status === 'REQUESTED'),
    scheduled: apptWithNames.filter(a => ['PENDING_PATIENT_CONFIRMATION','CONFIRMED','ONGOING'].includes(a.status)),
    history:   apptWithNames.filter(a => TERMINAL.includes(a.status)),
  }[tab] || [];

  const onDone = () => {
    setScheduleAppt(null); setRescheduleAppt(null); setCancelAppt(null);
    load();
  };

  const handleStart = async (appt) => {
    setActionLoading(p => ({ ...p, [appt.id]: true }));
    try { await startAppointment(appt.id); load(); }
    catch (e) { alert(e.response?.data?.message || 'Failed'); }
    finally { setActionLoading(p => ({ ...p, [appt.id]: false })); }
  };

  const handleComplete = async (appt) => {
    setActionLoading(p => ({ ...p, [appt.id]: true }));
    try { await completeAppointment(appt.id); load(); }
    catch (e) { alert(e.response?.data?.message || 'Failed'); }
    finally { setActionLoading(p => ({ ...p, [appt.id]: false })); }
  };

  const tabStyle = (t) => ({
    padding:'10px 22px', borderRadius:10, border:'none', cursor:'pointer',
    fontWeight:600, fontSize:'0.88rem', display:'flex', alignItems:'center', gap:7,
    background: tab===t ? '#0057a0' : 'transparent',
    color: tab===t ? '#fff' : '#64748b', transition:'all 0.2s',
  });
  const badge = (n, active) => n > 0 ? (
    <span style={{ background: active ? '#ffffff30' : '#0057a020', color: active ? '#fff' : '#0057a0',
      borderRadius:20, padding:'1px 8px', fontSize:'0.75rem', fontWeight:700 }}>{n}</span>
  ) : null;

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth:1050, margin:'0 auto', padding:'32px 24px' }}>
        <div style={{ marginBottom:28 }}>
          <h1 style={{ margin:'0 0 6px', color:'#1a1a2e', fontSize:'2rem', fontWeight:800 }}>Appointment Requests</h1>
          <p style={{ margin:0, color:'#64748b' }}>Review patient requests and manage your appointment schedule.</p>
        </div>

        {counts.pending > 0 && (
          <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }}
            style={{ background:'#fef3c7', border:'1px solid #fcd34d', borderRadius:14, padding:'14px 20px', marginBottom:24, display:'flex', alignItems:'center', gap:12 }}>
            <AlertCircle size={20} color="#d97706"/>
            <span style={{ color:'#92400e', fontWeight:600, fontSize:'0.9rem' }}>
              {counts.pending} new appointment request{counts.pending>1?'s':''} awaiting your review.
            </span>
          </motion.div>
        )}

        <div style={{ display:'flex', gap:4, background:'#f1f5f9', borderRadius:12, padding:4, marginBottom:24, width:'fit-content' }}>
          <button style={tabStyle('pending')} onClick={() => setTab('pending')}>
            New Requests {badge(counts.pending, tab==='pending')}
          </button>
          <button style={tabStyle('scheduled')} onClick={() => setTab('scheduled')}>
            Scheduled {badge(counts.scheduled, tab==='scheduled')}
          </button>
          <button style={tabStyle('history')} onClick={() => setTab('history')}>
            History
          </button>
        </div>

        {loading ? (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {[1,2,3].map(i => <div key={i} style={{ height:80, borderRadius:16, background:'#f0f0f0' }}/>)}
          </div>
        ) : displayed.length === 0 ? (
          <div style={{ textAlign:'center', padding:'60px 20px', background:'#fff', borderRadius:16, boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
            <Calendar size={48} color="#c5d5e8" style={{ marginBottom:16 }}/>
            <h3 style={{ color:'#64748b', margin:'0 0 8px' }}>
              {tab==='pending' ? 'No pending requests' : tab==='scheduled' ? 'No scheduled appointments' : 'No history yet'}
            </h3>
            <p style={{ color:'#94a3b8' }}>
              {tab==='pending' ? 'New patient requests will appear here.' : 'Scheduled appointments will appear here.'}
            </p>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {displayed.map((a, i) => (
              <AppointmentRow key={a.id} appt={a} idx={i}
                expanded={expanded === a.id}
                onToggle={() => setExpanded(p => p===a.id ? null : a.id)}
                onSchedule={setScheduleAppt}
                onReschedule={setRescheduleAppt}
                onStart={handleStart}
                onComplete={handleComplete}
                onCancel={setCancelAppt}
                onViewPatient={id => navigate(`/doctor/patient/${id}`)} />
            ))}
          </div>
        )}
      </div>

      {scheduleAppt   && <ScheduleModal appt={scheduleAppt}   isReschedule={false} onClose={() => setScheduleAppt(null)}   onDone={onDone} />}
      {rescheduleAppt && <ScheduleModal appt={rescheduleAppt} isReschedule={true}  onClose={() => setRescheduleAppt(null)} onDone={onDone} />}
      {cancelAppt     && <CancelModal   appt={cancelAppt}                          onClose={() => setCancelAppt(null)}     onDone={onDone} />}
    </DashboardLayout>
  );
};

export default DoctorAppointmentRequests;
