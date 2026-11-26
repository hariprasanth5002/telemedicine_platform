import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Calendar, Clock, User, MapPin, ChevronRight, AlertCircle,
  CheckCircle, XCircle, X, Play, Flag, Truck, Navigation, Package,
  Stethoscope, RefreshCw, Syringe, Droplets, Activity, FileText,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  getHwVisitRequests, getUnassignedVisitRequests, scheduleVisit,
  rescheduleVisit, hwCancelVisit, markEnRoute, markArrived,
  startVisit, completeVisit, markPatientNotAvailable, getHwDateVisits,
} from '../../services/healthWorkerService';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';
import LocationPicker from '../../components/location/LocationPicker';

// ── Constants ─────────────────────────────────────────────────────────────────
const STATUS_META = {
  REQUESTED:                    { label: 'Requested',            color: '#0057a0', bg: '#e8f4fd' },
  PENDING_PATIENT_CONFIRMATION: { label: 'Awaiting Patient',     color: '#d97706', bg: '#fef3c7' },
  CONFIRMED:                    { label: 'Confirmed',            color: '#16a34a', bg: '#f0fdf4' },
  EN_ROUTE:                     { label: 'En Route',             color: '#7c3aed', bg: '#f5f3ff' },
  ARRIVED:                      { label: 'Arrived',              color: '#0891b2', bg: '#e0f2fe' },
  IN_PROGRESS:                  { label: 'In Progress',          color: '#7c3aed', bg: '#f5f3ff' },
  COMPLETED:                    { label: 'Completed',            color: '#475569', bg: '#f1f5f9' },
  DECLINED:                     { label: 'Declined by Patient',  color: '#dc2626', bg: '#fef2f2' },
  CANCELLED_BY_PATIENT:         { label: 'Cancelled by Patient', color: '#dc2626', bg: '#fef2f2' },
  CANCELLED_BY_HEALTH_WORKER:   { label: 'Cancelled',           color: '#dc2626', bg: '#fef2f2' },
  PATIENT_NOT_AVAILABLE:        { label: 'Patient Unavailable',  color: '#ea580c', bg: '#fff7ed' },
};

const VISIT_TYPE_ICONS = {
  ROUTINE_CHECKUP:   Stethoscope, FOLLOW_UP:        RefreshCw, VACCINATION: Syringe,
  MEDICINE_DELIVERY: Package,     SAMPLE_COLLECTION: Droplets, EMERGENCY:  AlertCircle,
  PRENATAL:          Activity,    OTHER:             FileText,
};
const VISIT_TYPE_LABELS = {
  ROUTINE_CHECKUP: 'Routine Check-up', FOLLOW_UP: 'Follow-up', VACCINATION: 'Vaccination',
  MEDICINE_DELIVERY: 'Medicine Delivery', SAMPLE_COLLECTION: 'Sample Collection',
  EMERGENCY: 'Emergency', PRENATAL: 'Prenatal', OTHER: 'Other',
};

const TIME_SLOTS = [
  '07:00 AM','07:30 AM','08:00 AM','08:30 AM','09:00 AM','09:30 AM',
  '10:00 AM','10:30 AM','11:00 AM','11:30 AM','12:00 PM','12:30 PM',
  '01:00 PM','01:30 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM',
  '04:00 PM','04:30 PM','05:00 PM','05:30 PM','06:00 PM','06:30 PM',
  '07:00 PM','07:30 PM','08:00 PM','08:30 PM','09:00 PM','09:30 PM',
  '10:00 PM','10:30 PM','11:00 PM','11:30 PM',
];

const TERMINAL = ['COMPLETED','DECLINED','CANCELLED_BY_PATIENT','CANCELLED_BY_HEALTH_WORKER','PATIENT_NOT_AVAILABLE'];
const fmtDate  = (d) => d ? new Date(d+'T00:00:00').toLocaleDateString('en-IN',
  { day:'numeric', month:'short', year:'numeric' }) : '—';
const fmtTs    = (d) => d ? new Date(d).toLocaleDateString('en-IN',
  { day:'numeric', month:'short', year:'numeric' }) : '—';
const todayISO = () => new Date().toISOString().split('T')[0];

// ── Micro-components ──────────────────────────────────────────────────────────
const inputSt = { width:'100%', padding:'11px 14px', borderRadius:10,
  border:'1.5px solid #e2e8f0', fontSize:'0.9rem', boxSizing:'border-box', outline:'none', fontFamily:'inherit' };
const labelSt = { display:'block', fontSize:'0.83rem', fontWeight:600, color:'#444', marginBottom:6 };

const StatusBadge = ({ status }) => {
  const m = STATUS_META[status] || { label:status, color:'#64748b', bg:'#f1f5f9' };
  return (
    <span style={{ display:'inline-flex', alignItems:'center', padding:'4px 12px', borderRadius:20,
      background:m.bg, color:m.color, fontSize:'0.78rem', fontWeight:700, whiteSpace:'nowrap' }}>
      {m.label}
    </span>
  );
};

const InfoChip = ({ label, value }) => (
  <div style={{ background:'#f8fafc', border:'1px solid #e2e8f0', borderRadius:10, padding:'10px 12px' }}>
    <div style={{ fontSize:'0.72rem', fontWeight:600, color:'#64748b', textTransform:'uppercase',
      letterSpacing:0.5, marginBottom:2 }}>{label}</div>
    <div style={{ fontWeight:600, color:'#0f172a', fontSize:'0.875rem', lineHeight:1.4 }}>{value}</div>
  </div>
);

const ErrBox = ({ msg }) => (
  <div style={{ background:'#fef2f2', border:'1px solid #fca5a5', borderRadius:10,
    padding:'10px 14px', color:'#dc2626', marginBottom:14, fontSize:'0.875rem' }}>{msg}</div>
);

const Overlay = ({ children, onClose, wide }) => (
  <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.45)', zIndex:2000,
    display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}>
    <motion.div initial={{ scale:0.92, opacity:0 }} animate={{ scale:1, opacity:1 }}
      style={{ background:'#fff', borderRadius:20, padding:32, width:'100%',
        maxWidth: wide ? 640 : 520, maxHeight:'90vh', overflowY:'auto', position:'relative' }}>
      <button onClick={onClose} style={{ position:'absolute', top:16, right:16,
        background:'none', border:'none', cursor:'pointer', color:'#94a3b8' }}>
        <X size={20} />
      </button>
      {children}
    </motion.div>
  </div>
);

const ActionBtn = ({ icon, label, onClick, primary, danger, green, outline }) => {
  const bg = primary ? 'linear-gradient(135deg,#16a34a,#22c55e)'
    : danger ? '#fef2f2' : green ? '#f0fdf4' : outline ? '#fff' : '#f1f5f9';
  const color = primary ? '#fff' : danger ? '#dc2626' : green ? '#16a34a' : '#475569';
  const border = danger ? '1.5px solid #fca5a5' : green ? '1.5px solid #86efac'
    : outline ? '1.5px solid #e2e8f0' : 'none';
  return (
    <button onClick={onClick}
      style={{ display:'flex', alignItems:'center', gap:6, padding:'9px 16px', borderRadius:10,
        border, background:bg, color, fontWeight:600, fontSize:'0.82rem', cursor:'pointer' }}>
      {icon} {label}
    </button>
  );
};

// ── Schedule Modal ────────────────────────────────────────────────────────────
const ScheduleModal = ({ visit, isReschedule, onClose, onDone }) => {
  const [date, setDate]         = useState(visit.scheduledDate || todayISO());
  const [time, setTime]         = useState(visit.scheduledTime || '');
  const [instructions, setInstr]= useState(visit.hwInstructions || '');
  const [existing, setExisting] = useState([]);
  const [loading, setLoading]   = useState(false);
  const [err, setErr]           = useState('');

  useEffect(() => {
    if (!date) return;
    getHwDateVisits(date)
      .then(r => setExisting((r.data || []).filter(v => v.id !== visit.id)))
      .catch(() => {});
  }, [date, visit.id]);

  const takenSlots = existing.map(v => v.scheduledTime).filter(Boolean);

  const submit = async () => {
    if (!date || !time) { setErr('Please select both a date and time.'); return; }
    setLoading(true); setErr('');
    try {
      if (isReschedule) await rescheduleVisit(visit.id, date, time, instructions);
      else              await scheduleVisit(visit.id, date, time, instructions);
      onDone();
    } catch (e) { setErr(e.response?.data?.message || 'Failed to schedule.'); }
    finally { setLoading(false); }
  };

  const TypeIcon = VISIT_TYPE_ICONS[visit.visitType] || Home;

  return (
    <Overlay onClose={onClose} wide>
      <h2 style={{ margin:'0 0 4px', color:'#1a1a2e' }}>{isReschedule ? 'Reschedule' : 'Schedule'} Visit</h2>
      <p style={{ margin:'0 0 16px', color:'#64748b', fontSize:'0.875rem' }}>
        Patient: <strong>{visit._patientName || 'Patient'}</strong>
        {visit._patientPid && (
          <span style={{ marginLeft: 8, fontSize: '0.78rem', fontFamily: 'monospace', color: '#0057a0', fontWeight: 600 }}>
            [{visit._patientPid}]
          </span>
        )}
        · {VISIT_TYPE_LABELS[visit.visitType] || visit.visitType}
      </p>

      {/* Patient context panel */}
      <div style={{ background:'#f8fafc', borderRadius:12, padding:'12px 16px', marginBottom:18, fontSize:'0.875rem', color:'#475569' }}>
        <div><strong>Reason:</strong> {visit.reasonForVisit || visit.purpose || '—'}</div>
        {visit.patientNotes && <div style={{ marginTop:6 }}><strong>Notes:</strong> {visit.patientNotes}</div>}
        {visit.patientAddress && (
          <div style={{ marginTop:6, display:'flex', alignItems:'flex-start', gap:6 }}>
            <MapPin size={13} style={{ flexShrink:0, marginTop:2 }} color="#16a34a"/>
            <span>{visit.patientAddress}{visit.district ? `, ${visit.district}` : ''}</span>
          </div>
        )}
        {visit.preferredDate && <div style={{ marginTop:6 }}><strong>Preferred:</strong> {fmtDate(visit.preferredDate)}</div>}
      </div>

      {err && <ErrBox msg={err} />}

      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        <div>
          <label style={labelSt}>Visit Date *</label>
          <input type="date" value={date} min={todayISO()}
            onChange={e => setDate(e.target.value)} style={inputSt} />
        </div>

        <div>
          <label style={labelSt}>Visit Time *</label>
          <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
            {TIME_SLOTS.map(slot => {
              const taken    = takenSlots.includes(slot);
              const selected = time === slot;
              return (
                <button key={slot} disabled={taken} onClick={() => !taken && setTime(slot)}
                  style={{ padding:'7px 13px', borderRadius:8, fontSize:'0.82rem', fontWeight:600,
                    cursor: taken ? 'not-allowed' : 'pointer',
                    border: selected ? '2px solid #16a34a' : taken ? '1.5px solid #fca5a5' : '1.5px solid #e2e8f0',
                    background: selected ? '#f0fdf4' : taken ? '#fef2f2' : '#f9fafb',
                    color: selected ? '#16a34a' : taken ? '#dc2626' : '#475569',
                    opacity: taken ? 0.7 : 1 }}>
                  {slot}{taken ? ' ✕' : ''}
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
            placeholder="e.g. Please keep BP medications ready, fast from midnight…"
            style={{ ...inputSt, resize:'vertical' }} />
        </div>

        <div style={{ display:'flex', gap:12 }}>
          <button onClick={onClose}
            style={{ padding:'11px 20px', borderRadius:10, border:'1.5px solid #e2e8f0',
              background:'#fff', color:'#64748b', fontWeight:700, cursor:'pointer' }}>
            Cancel
          </button>
          <button onClick={submit} disabled={loading || !time}
            style={{ flex:1, padding:'11px', borderRadius:10, border:'none',
              background: (loading||!time) ? '#cbd5e1' : 'linear-gradient(135deg,#16a34a,#22c55e)',
              color:'#fff', fontWeight:700, cursor:(loading||!time)?'not-allowed':'pointer', fontSize:'0.9rem' }}>
            {loading ? 'Saving…' : isReschedule ? 'Confirm Reschedule' : 'Confirm Schedule'}
          </button>
        </div>
      </div>
    </Overlay>
  );
};

// ── Cancel Modal ──────────────────────────────────────────────────────────────
const CancelModal = ({ visit, onClose, onDone }) => {
  const [reason, setReason]   = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr]         = useState('');

  const handle = async () => {
    setLoading(true); setErr('');
    try { await hwCancelVisit(visit.id, reason); onDone(); }
    catch (e) { setErr(e.response?.data?.message || 'Cancellation failed.'); }
    finally { setLoading(false); }
  };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin:'0 0 6px', color:'#1a1a2e' }}>Cancel Visit</h2>
      <p style={{ margin:'0 0 18px', color:'#64748b', fontSize:'0.875rem' }}>
        The patient will be notified and may submit a new request.
      </p>
      {err && <ErrBox msg={err} />}
      <label style={labelSt}>Reason (optional)</label>
      <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
        style={{ ...inputSt, resize:'vertical', marginBottom:16 }} />
      <div style={{ display:'flex', gap:12 }}>
        <button onClick={onClose}
          style={{ padding:'11px 20px', borderRadius:10, border:'1.5px solid #e2e8f0',
            background:'#fff', color:'#64748b', fontWeight:700, cursor:'pointer' }}>
          Go Back
        </button>
        <button onClick={handle} disabled={loading}
          style={{ flex:1, padding:'11px', borderRadius:10, border:'1.5px solid #fca5a5',
            background:'#fef2f2', color:'#dc2626', fontWeight:700,
            cursor: loading?'not-allowed':'pointer' }}>
          {loading ? 'Cancelling…' : 'Cancel Visit'}
        </button>
      </div>
    </Overlay>
  );
};

// ── Complete Modal ────────────────────────────────────────────────────────────
const CompleteModal = ({ visit, onClose, onDone }) => {
  const [notes, setNotes]     = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr]         = useState('');

  const handle = async () => {
    setLoading(true); setErr('');
    try { await completeVisit(visit.id, notes); onDone(); }
    catch (e) { setErr(e.response?.data?.message || 'Failed.'); }
    finally { setLoading(false); }
  };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin:'0 0 6px', color:'#1a1a2e' }}>Complete Visit</h2>
      <p style={{ margin:'0 0 18px', color:'#64748b', fontSize:'0.875rem' }}>
        Add any visit notes before marking as complete.
      </p>
      {err && <ErrBox msg={err} />}
      <label style={labelSt}>Visit Notes (optional)</label>
      <textarea value={notes} onChange={e => setNotes(e.target.value)} rows={4}
        placeholder="Summary of the visit, observations, follow-up recommendations…"
        style={{ ...inputSt, resize:'vertical', marginBottom:16 }} />
      <div style={{ display:'flex', gap:12 }}>
        <button onClick={onClose}
          style={{ padding:'11px 20px', borderRadius:10, border:'1.5px solid #e2e8f0',
            background:'#fff', color:'#64748b', fontWeight:700, cursor:'pointer' }}>
          Cancel
        </button>
        <button onClick={handle} disabled={loading}
          style={{ flex:1, padding:'11px', borderRadius:10, border:'1.5px solid #86efac',
            background:'#f0fdf4', color:'#16a34a', fontWeight:700,
            cursor: loading?'not-allowed':'pointer' }}>
          {loading ? 'Saving…' : '✓ Mark Complete'}
        </button>
      </div>
    </Overlay>
  );
};

// ── Visit Row Card ────────────────────────────────────────────────────────────
const VisitRow = ({ visit, expanded, onToggle, onSchedule, onReschedule, onCancel,
                    onComplete, onEnRoute, onArrived, onStart, onNotAvailable,
                    onViewPatient, idx }) => {
  const TypeIcon = VISIT_TYPE_ICONS[visit.visitType] || Home;
  const isTerminal = TERMINAL.includes(visit.status);

  return (
    <motion.div initial={{ opacity:0, y:10 }} animate={{ opacity:1, y:0 }}
      transition={{ delay: idx * 0.03 }}
      style={{ background:'#fff', borderRadius:16, overflow:'hidden',
        boxShadow:'0 2px 10px rgba(0,0,0,0.05)',
        border: expanded ? '2px solid #16a34a' : '1px solid #e8f0fe' }}>

      <div style={{ padding:'16px 20px', cursor:'pointer', display:'flex',
        justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:10 }}
        onClick={onToggle}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          <div style={{ width:42, height:42, borderRadius:12, background:'#f0fdf4',
            display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <TypeIcon size={19} color="#16a34a" />
          </div>
          <div>
            <div style={{ fontWeight:700, color:'#0f172a', marginBottom:3, fontSize:'0.95rem' }}>
              {visit._patientName || 'Patient'}
              {visit._patientPid && (
                <span style={{ marginLeft: 8, fontSize: '0.75rem', fontFamily: 'monospace', color: '#0057a0', fontWeight: 600, letterSpacing: '0.4px' }}>
                  {visit._patientPid}
                </span>
              )}
              {' — '}{VISIT_TYPE_LABELS[visit.visitType] || visit.visitType}
            </div>
            <div style={{ display:'flex', gap:14, flexWrap:'wrap', fontSize:'0.8rem', color:'#64748b' }}>
              <span>{visit.reasonForVisit || visit.purpose || '—'}</span>
              {visit.scheduledDate && (
                <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                  <Calendar size={12}/> {fmtDate(visit.scheduledDate)}
                  {visit.scheduledTime && ` @ ${visit.scheduledTime}`}
                </span>
              )}
              {visit.patientAddress && (
                <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                  <MapPin size={12}/> {visit.patientAddress?.substring(0,40)}{visit.patientAddress?.length>40?'…':''}
                </span>
              )}
            </div>
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <StatusBadge status={visit.status} />
          <ChevronRight size={16} color={expanded?'#16a34a':'#cbd5e1'}
            style={{ transform:expanded?'rotate(90deg)':'none', transition:'transform 0.2s' }} />
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }}
            exit={{ height:0, opacity:0 }} style={{ overflow:'hidden' }}>
            <div style={{ padding:'0 20px 20px', borderTop:'1px solid #f1f5f9' }}>
              <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(190px,1fr))',
                gap:12, marginTop:16 }}>
                {visit.patientNotes && <InfoChip label="Patient Notes" value={visit.patientNotes} />}
                {visit.preferredDate && <InfoChip label="Preferred Date" value={fmtDate(visit.preferredDate)} />}
                {visit.scheduledDate && (
                  <InfoChip label="Scheduled" value={`${fmtDate(visit.scheduledDate)}${visit.scheduledTime ? ' @ '+visit.scheduledTime : ''}`} />
                )}
                {visit.hwInstructions && <InfoChip label="Your Instructions" value={visit.hwInstructions} />}
                {visit.cancellationReason && <InfoChip label="Cancellation Reason" value={visit.cancellationReason} />}
                <InfoChip label="Requested On" value={fmtTs(visit.createdAt)} />
              </div>

              {/* Home Visit Location Details */}
              <div style={{ marginTop: 20, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 16, padding: 16 }}>
                <h4 style={{ margin: '0 0 12px', display: 'flex', alignItems: 'center', gap: 6, color: '#1a1a2e' }}>
                  <MapPin size={16} color="#16a34a" /> Visit Location
                </h4>
                {visit.visitLocation ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ fontSize: '0.9rem', color: '#334155', lineHeight: 1.5 }}>
                      <strong>{visit.visitLocation.fullAddress || [visit.visitLocation.village, visit.visitLocation.city, visit.visitLocation.district, visit.visitLocation.state].filter(Boolean).join(', ')}</strong>
                      {visit.visitLocation.landmark && <div>📍 {visit.visitLocation.landmark}</div>}
                      {visit.visitLocation.pincode && <div>PIN: {visit.visitLocation.pincode}</div>}
                    </div>
                    
                    {visit.visitLocation.latitude && visit.visitLocation.longitude && (
                      <div style={{ marginTop: 8 }}>
                        <LocationPicker 
                          value={visit.visitLocation} 
                          readOnly 
                          compact 
                        />
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${visit.visitLocation.latitude},${visit.visitLocation.longitude}`}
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
                    {visit.patientAddress || visit.address ? (
                      <>Legacy Address: {visit.patientAddress || visit.address} {visit.district ? `, ${visit.district}` : ''}</>
                    ) : (
                      <>Location not provided.</>
                    )}
                  </div>
                )}
              </div>

              {!isTerminal && (
                <div style={{ display:'flex', gap:8, marginTop:18, flexWrap:'wrap' }}>
                  {visit.status === 'REQUESTED' && (
                    <ActionBtn icon={<Calendar size={14}/>} label="Schedule" onClick={() => onSchedule(visit)} primary />
                  )}
                  {['CONFIRMED','PENDING_PATIENT_CONFIRMATION'].includes(visit.status) && (
                    <ActionBtn icon={<Calendar size={14}/>} label="Reschedule" onClick={() => onReschedule(visit)} outline />
                  )}
                  {visit.status === 'CONFIRMED' && (
                    <ActionBtn icon={<Truck size={14}/>} label="En Route" onClick={() => onEnRoute(visit)} green />
                  )}
                  {visit.status === 'EN_ROUTE' && (
                    <ActionBtn icon={<Navigation size={14}/>} label="Arrived" onClick={() => onArrived(visit)} green />
                  )}
                  {['ARRIVED','CONFIRMED'].includes(visit.status) && (
                    <ActionBtn icon={<Play size={14}/>} label="Start Visit" onClick={() => onStart(visit)} primary />
                  )}
                  {visit.status === 'IN_PROGRESS' && (
                    <ActionBtn icon={<Flag size={14}/>} label="Complete" onClick={() => onComplete(visit)} green />
                  )}
                  {['EN_ROUTE','ARRIVED','CONFIRMED'].includes(visit.status) && (
                    <ActionBtn icon={<User size={14}/>} label="Not Available" onClick={() => onNotAvailable(visit)} outline />
                  )}
                  <ActionBtn icon={<User size={14}/>} label="View Patient" onClick={() => onViewPatient(visit.patientId)} outline />
                  {!['EN_ROUTE','ARRIVED','IN_PROGRESS'].includes(visit.status) && (
                    <ActionBtn icon={<XCircle size={14}/>} label="Cancel" onClick={() => onCancel(visit)} danger />
                  )}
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
const HWVisitRequests = () => {
  const navigate  = useNavigate();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [tab, setTab]               = useState('pending');
  const [assigned, setAssigned]     = useState([]);
  const [unassigned, setUnassigned] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [expanded, setExpanded]     = useState(null);
  const [patientNames, setPatientNames] = useState({});

  // Modals
  const [scheduleTarget,   setScheduleTarget]   = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [cancelTarget,     setCancelTarget]     = useState(null);
  const [completeTarget,   setCompleteTarget]   = useState(null);

  const resolveNames = useCallback(async (list) => {
    const ids = [...new Set(list.map(v => v.patientId).filter(Boolean))];
    const names = {};
    await Promise.allSettled(ids.map(async id => {
      try {
        const r = await api.get(`/health-worker/patients`);
        const patients = r.data?.data || [];
        patients.forEach(p => { names[p.id] = p.fullName || 'Patient'; });
      } catch { names[id] = 'Patient'; }
    }));
    return names;
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, uRes] = await Promise.allSettled([
        getHwVisitRequests(),
        getUnassignedVisitRequests(),
      ]);
      const aList = aRes.status === 'fulfilled' ? (aRes.value?.data || []) : [];
      const uList = uRes.status === 'fulfilled' ? (uRes.value?.data || []) : [];

      // Fetch all patients in one call
      try {
        const pRes = await api.get('/health-worker/patients');
        const patients = pRes.data?.data || [];
        const names = {};
        patients.forEach(p => {
          names[p.id] = { name: p.fullName || 'Patient', pid: p.patientId || '' };
        });
        setPatientNames(names);
      } catch { /* ignore */ }

      setAssigned(aList);
      setUnassigned(uList);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  const withNames = (list) => list.map(v => ({
    ...v,
    _patientName: patientNames[v.patientId]?.name || 'Patient',
    _patientPid:  patientNames[v.patientId]?.pid  || '',
  }));

  const newRequests  = withNames(unassigned);
  const scheduled    = withNames(assigned.filter(v =>
    ['PENDING_PATIENT_CONFIRMATION','CONFIRMED','EN_ROUTE','ARRIVED','IN_PROGRESS'].includes(v.status)));
  const history      = withNames(assigned.filter(v => TERMINAL.includes(v.status)));

  const counts = { pending: newRequests.length, scheduled: scheduled.length, history: history.length };

  const displayed = tab === 'pending' ? newRequests
    : tab === 'scheduled' ? scheduled
    : history;

  const onDone = () => {
    setScheduleTarget(null); setRescheduleTarget(null);
    setCancelTarget(null);   setCompleteTarget(null);
    load();
  };

  const doAction = async (fn, visit) => {
    try { await fn(visit.id); load(); }
    catch (e) { alert(e.response?.data?.message || 'Action failed'); }
  };

  const tabSt = (t) => ({
    padding:'10px 22px', borderRadius:10, border:'none', cursor:'pointer',
    fontWeight:600, fontSize:'0.88rem', display:'flex', alignItems:'center', gap:7,
    background: tab===t ? '#16a34a' : 'transparent',
    color: tab===t ? '#fff' : '#64748b', transition:'all 0.2s',
  });
  const badge = (n, active) => n > 0 ? (
    <span style={{ background: active?'#ffffff30':'#16a34a20', color: active?'#fff':'#16a34a',
      borderRadius:20, padding:'1px 8px', fontSize:'0.75rem', fontWeight:700 }}>{n}</span>
  ) : null;

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth:1050, margin:'0 auto', padding:'32px 24px' }}>
        <div style={{ marginBottom:28 }}>
          <h1 style={{ margin:'0 0 6px', color:'#1a1a2e', fontSize:'2rem', fontWeight:800 }}>
            Visit Requests
          </h1>
          <p style={{ margin:0, color:'#64748b' }}>
            Review patient requests and manage your daily visit schedule.
          </p>
        </div>

        {counts.pending > 0 && (
          <motion.div initial={{ opacity:0, y:-8 }} animate={{ opacity:1, y:0 }}
            style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:14,
              padding:'14px 20px', marginBottom:24, display:'flex', alignItems:'center', gap:12 }}>
            <CheckCircle size={20} color="#16a34a" />
            <span style={{ color:'#166534', fontWeight:600, fontSize:'0.9rem' }}>
              {counts.pending} new visit request{counts.pending>1?'s':''} waiting to be scheduled.
            </span>
          </motion.div>
        )}

        <div style={{ display:'flex', gap:4, background:'#f1f5f9', borderRadius:12, padding:4,
          marginBottom:24, width:'fit-content' }}>
          <button style={tabSt('pending')} onClick={() => setTab('pending')}>
            New Requests {badge(counts.pending, tab==='pending')}
          </button>
          <button style={tabSt('scheduled')} onClick={() => setTab('scheduled')}>
            Scheduled {badge(counts.scheduled, tab==='scheduled')}
          </button>
          <button style={tabSt('history')} onClick={() => setTab('history')}>
            History
          </button>
        </div>

        {loading ? (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {[1,2,3].map(i => <div key={i} style={{ height:80, borderRadius:16, background:'#f0f0f0' }}/>)}
          </div>
        ) : displayed.length === 0 ? (
          <div style={{ textAlign:'center', padding:'60px 20px', background:'#fff',
            borderRadius:16, boxShadow:'0 2px 10px rgba(0,0,0,0.05)' }}>
            <Home size={48} color="#c5d5e8" style={{ marginBottom:16 }}/>
            <h3 style={{ color:'#64748b', margin:'0 0 8px' }}>
              {tab==='pending' ? 'No new requests' : tab==='scheduled' ? 'No scheduled visits' : 'No history yet'}
            </h3>
            <p style={{ color:'#94a3b8' }}>
              {tab==='pending' ? 'New patient requests will appear here.' : ''}
            </p>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            {displayed.map((v, i) => (
              <VisitRow key={v.id} visit={v} idx={i}
                expanded={expanded === v.id}
                onToggle={() => setExpanded(p => p===v.id ? null : v.id)}
                onSchedule={setScheduleTarget}
                onReschedule={setRescheduleTarget}
                onCancel={setCancelTarget}
                onComplete={setCompleteTarget}
                onEnRoute={v => doAction(markEnRoute, v)}
                onArrived={v => doAction(markArrived, v)}
                onStart={v => doAction(startVisit, v)}
                onNotAvailable={v => doAction(markPatientNotAvailable, v)}
                onViewPatient={id => navigate(`/health-worker/patient/${id}`)} />
            ))}
          </div>
        )}
      </div>

      {scheduleTarget   && <ScheduleModal visit={scheduleTarget}   isReschedule={false} onClose={() => setScheduleTarget(null)}   onDone={onDone} />}
      {rescheduleTarget && <ScheduleModal visit={rescheduleTarget} isReschedule={true}  onClose={() => setRescheduleTarget(null)} onDone={onDone} />}
      {cancelTarget     && <CancelModal   visit={cancelTarget}                          onClose={() => setCancelTarget(null)}     onDone={onDone} />}
      {completeTarget   && <CompleteModal visit={completeTarget}                         onClose={() => setCompleteTarget(null)}   onDone={onDone} />}
    </DashboardLayout>
  );
};

export default HWVisitRequests;
