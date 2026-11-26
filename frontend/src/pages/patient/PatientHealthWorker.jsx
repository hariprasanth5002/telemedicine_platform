import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home, Search, MapPin, Phone, User, Calendar, Clock, CheckCircle,
  XCircle, AlertCircle, Plus, ChevronRight, X, Stethoscope, Package,
  Syringe, Droplets, Activity, RefreshCw, FileText,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { discoverHealthWorkers } from '../../services/providersService';
import {
  requestHealthWorkerVisit, getMyHealthWorkerRequests,
  respondToVisit, patientCancelVisit,
} from '../../services/healthWorkerService';
import { getHomeLocation } from '../../services/locationService';
import LocationPicker from '../../components/location/LocationPicker';
import { useNavigate } from 'react-router-dom';

// ── Constants ─────────────────────────────────────────────────────────────────
const VISIT_TYPES = [
  { value: 'ROUTINE_CHECKUP',    label: 'Routine Check-up',   icon: Stethoscope },
  { value: 'FOLLOW_UP',          label: 'Follow-up',           icon: RefreshCw   },
  { value: 'VACCINATION',        label: 'Vaccination',         icon: Syringe     },
  { value: 'MEDICINE_DELIVERY',  label: 'Medicine Delivery',   icon: Package     },
  { value: 'SAMPLE_COLLECTION',  label: 'Sample Collection',   icon: Droplets    },
  { value: 'EMERGENCY',          label: 'Emergency',           icon: AlertCircle },
  { value: 'PRENATAL',           label: 'Prenatal Care',       icon: Activity    },
  { value: 'OTHER',              label: 'Other',               icon: FileText    },
];

const STATUS_META = {
  REQUESTED:                    { label: 'Requested',              color: '#0057a0', bg: '#e8f4fd' },
  PENDING_PATIENT_CONFIRMATION: { label: 'Awaiting Your Response', color: '#d97706', bg: '#fef3c7' },
  CONFIRMED:                    { label: 'Confirmed',              color: '#16a34a', bg: '#f0fdf4' },
  EN_ROUTE:                     { label: 'On the Way',             color: '#7c3aed', bg: '#f5f3ff' },
  ARRIVED:                      { label: 'Arrived',                color: '#0891b2', bg: '#e0f2fe' },
  IN_PROGRESS:                  { label: 'Visit in Progress',      color: '#7c3aed', bg: '#f5f3ff' },
  COMPLETED:                    { label: 'Completed',              color: '#475569', bg: '#f1f5f9' },
  DECLINED:                     { label: 'Declined by You',        color: '#dc2626', bg: '#fef2f2' },
  CANCELLED_BY_PATIENT:         { label: 'Cancelled by You',       color: '#dc2626', bg: '#fef2f2' },
  CANCELLED_BY_HEALTH_WORKER:   { label: 'Cancelled by HW',        color: '#dc2626', bg: '#fef2f2' },
  PATIENT_NOT_AVAILABLE:        { label: 'You Were Not Available', color: '#ea580c', bg: '#fff7ed' },
};

const TERMINAL = ['COMPLETED','DECLINED','CANCELLED_BY_PATIENT','CANCELLED_BY_HEALTH_WORKER','PATIENT_NOT_AVAILABLE'];

const fmtDate = (d) => d ? new Date(d + 'T00:00:00').toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtTs = (d) => d ? new Date(d).toLocaleDateString('en-IN',
  { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const today = () => new Date().toISOString().split('T')[0];

// ── Shared micro-components ───────────────────────────────────────────────────
const inputStyle = { width: '100%', padding: '11px 14px', borderRadius: 10,
  border: '1.5px solid #e2e8f0', fontSize: '0.9rem', boxSizing: 'border-box',
  outline: 'none', fontFamily: 'inherit' };
const labelStyle = { display: 'block', fontSize: '0.83rem', fontWeight: 600,
  color: '#444', marginBottom: 6 };

const StatusBadge = ({ status }) => {
  const m = STATUS_META[status] || { label: status, color: '#64748b', bg: '#f1f5f9' };
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', padding: '4px 12px',
      borderRadius: 20, background: m.bg, color: m.color,
      fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
      {m.label}
    </span>
  );
};

const ErrBox = ({ msg }) => (
  <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10,
    padding: '10px 14px', color: '#dc2626', marginBottom: 14, fontSize: '0.875rem' }}>{msg}</div>
);

const InfoChip = ({ label, value }) => (
  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b',
      textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 }}>{label}</div>
    <div style={{ fontWeight: 600, color: '#0f172a', fontSize: '0.875rem', lineHeight: 1.4 }}>{value}</div>
  </div>
);

const Overlay = ({ children, onClose }) => (
  <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', zIndex: 2000,
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
    <motion.div initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
      style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%',
        maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', position: 'relative' }}>
      <button onClick={onClose} style={{ position: 'absolute', top: 16, right: 16,
        background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
        <X size={20} />
      </button>
      {children}
    </motion.div>
  </div>
);

// ── Request Form Modal ────────────────────────────────────────────────────────
const RequestModal = ({ preselectedHw, onClose, onDone }) => {
  const [form, setForm] = useState({
    visitType: 'ROUTINE_CHECKUP', reasonForVisit: '', preferredDate: '',
    patientNotes: '',
    healthWorkerId: preselectedHw?.id || '',
  });

  // Home Visit Location State
  const [patientHomeLoc, setPatientHomeLoc] = useState(null);
  const [customLoc, setCustomLoc] = useState(null);
  const [useCustomLoc, setUseCustomLoc] = useState(false);
  const [loadingLoc, setLoadingLoc] = useState(false);

  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  // Load patient's saved home location when modal opens
  useEffect(() => {
    let active = true;
    const fetchLoc = async () => {
      setLoadingLoc(true);
      const loc = await getHomeLocation();
      if (active && loc) setPatientHomeLoc(loc);
      if (active) setLoadingLoc(false);
    };
    fetchLoc();
    return () => { active = false; };
  }, []);

  const submit = async () => {
    if (!form.reasonForVisit.trim()) { setErr('Please describe your reason for the visit.'); return; }
    
    // Validate Location
    if (useCustomLoc && (!customLoc || !customLoc.fullAddress)) {
      setErr('Please provide a valid address for the custom location.');
      return;
    }
    if (!useCustomLoc && !patientHomeLoc) {
      setErr('You do not have a saved home location. Please use a custom address or update your profile.');
      return;
    }

    setLoading(true); setErr('');
    try {
      const payload = {
        ...form,
        preferredDate: form.preferredDate || null,
        isCustomLocation: useCustomLoc,
        visitLocation: useCustomLoc ? customLoc : patientHomeLoc,
      };
      
      await requestHealthWorkerVisit(payload);
      onDone();
    } catch (e) { setErr(e.response?.data?.message || 'Failed to submit request.'); }
    finally { setLoading(false); }
  };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin: '0 0 4px', color: '#1a1a2e' }}>Request a Home Visit</h2>
      {preselectedHw && (
        <p style={{ margin: '0 0 18px', color: '#64748b', fontSize: '0.875rem' }}>
          with <strong>{preselectedHw.fullName}</strong>
        </p>
      )}
      <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10,
        padding: '10px 14px', marginBottom: 18, fontSize: '0.85rem', color: '#166534' }}>
        The health worker will schedule a time and notify you to confirm.
      </div>
      {err && <ErrBox msg={err} />}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <label style={labelStyle}>Visit Type *</label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {VISIT_TYPES.map(t => {
              const Icon = t.icon;
              return (
                <button key={t.value} onClick={() => setForm(f => ({ ...f, visitType: t.value }))}
                  style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px',
                    borderRadius: 10, cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600,
                    border: form.visitType === t.value ? '2px solid #16a34a' : '1.5px solid #e2e8f0',
                    background: form.visitType === t.value ? '#f0fdf4' : '#f9fafb',
                    color: form.visitType === t.value ? '#16a34a' : '#475569' }}>
                  <Icon size={13} /> {t.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label style={labelStyle}>Reason for Visit *</label>
          <textarea value={form.reasonForVisit}
            onChange={e => setForm(f => ({ ...f, reasonForVisit: e.target.value }))}
            rows={3} placeholder="Describe your health concern or purpose of visit…"
            style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
        
        {/* Location Section */}
        <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16 }}>
          <label style={{ ...labelStyle, marginBottom: 12 }}>Visit Location *</label>
          
          {loadingLoc ? (
            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Loading saved location...</div>
          ) : (
            <>
              <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input type="radio" checked={!useCustomLoc} onChange={() => setUseCustomLoc(false)} disabled={!patientHomeLoc} />
                  Use Saved Home Location {patientHomeLoc ? '' : '(Not set)'}
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer' }}>
                  <input type="radio" checked={useCustomLoc} onChange={() => setUseCustomLoc(true)} />
                  Use Different Address
                </label>
              </div>

              {!useCustomLoc && patientHomeLoc ? (
                <LocationPicker value={patientHomeLoc} readOnly compact />
              ) : useCustomLoc ? (
                <LocationPicker value={customLoc} onChange={setCustomLoc} compact />
              ) : null}
            </>
          )}
        </div>

        <div>
          <label style={labelStyle}>Preferred Date <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
          <input type="date" value={form.preferredDate} min={today()}
            onChange={e => setForm(f => ({ ...f, preferredDate: e.target.value }))} style={inputStyle} />
        </div>
        <div>
          <label style={labelStyle}>Additional Notes <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
          <textarea value={form.patientNotes}
            onChange={e => setForm(f => ({ ...f, patientNotes: e.target.value }))}
            rows={2} placeholder="Any symptoms, ongoing medications, special instructions…"
            style={{ ...inputStyle, resize: 'vertical' }} />
        </div>
        <button onClick={submit} disabled={loading}
          style={{ padding: '13px', borderRadius: 12, border: 'none',
            background: loading ? '#cbd5e1' : 'linear-gradient(135deg,#16a34a,#22c55e)',
            color: '#fff', fontWeight: 700, fontSize: '0.95rem',
            cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4 }}>
          {loading ? 'Submitting…' : 'Submit Visit Request'}
        </button>
      </div>
    </Overlay>
  );
};

// ── Respond Modal (confirm / decline) ────────────────────────────────────────
const RespondModal = ({ visit, onClose, onDone }) => {
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handle = async (accepted) => {
    setLoading(true); setErr('');
    try { await respondToVisit(visit.id, accepted, reason); onDone(); }
    catch (e) { setErr(e.response?.data?.message || 'Failed.'); }
    finally { setLoading(false); }
  };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin: '0 0 6px', color: '#1a1a2e' }}>Respond to Scheduled Visit</h2>
      <p style={{ margin: '0 0 18px', color: '#64748b', fontSize: '0.875rem' }}>
        Scheduled: <strong>{fmtDate(visit.scheduledDate)}</strong> at <strong>{visit.scheduledTime}</strong>
      </p>
      {visit.hwInstructions && (
        <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10,
          padding: '12px 14px', marginBottom: 16, fontSize: '0.875rem', color: '#166534' }}>
          <strong>Instructions:</strong> {visit.hwInstructions}
        </div>
      )}
      {err && <ErrBox msg={err} />}
      {declining ? (
        <>
          <label style={labelStyle}>Reason for declining (optional)</label>
          <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
            style={{ ...inputStyle, resize: 'vertical', marginBottom: 16 }} />
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => setDeclining(false)}
              style={{ padding: '10px 20px', borderRadius: 10, border: '1.5px solid #e2e8f0',
                background: '#fff', color: '#64748b', fontWeight: 700, cursor: 'pointer' }}>
              Back
            </button>
            <button onClick={() => handle(false)} disabled={loading}
              style={{ flex: 1, padding: '10px', borderRadius: 10, border: '1.5px solid #fca5a5',
                background: '#fef2f2', color: '#dc2626', fontWeight: 700,
                cursor: loading ? 'not-allowed' : 'pointer' }}>
              {loading ? 'Declining…' : 'Confirm Decline'}
            </button>
          </div>
        </>
      ) : (
        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={() => handle(true)} disabled={loading}
            style={{ flex: 1, padding: '11px', borderRadius: 10, border: 'none',
              background: 'linear-gradient(135deg,#16a34a,#22c55e)', color: '#fff',
              fontWeight: 700, cursor: loading ? 'not-allowed' : 'pointer' }}>
            {loading ? 'Confirming…' : '✓ Accept Visit'}
          </button>
          <button onClick={() => setDeclining(true)}
            style={{ padding: '11px 20px', borderRadius: 10, border: '1.5px solid #fca5a5',
              background: '#fef2f2', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}>
            ✕ Decline
          </button>
        </div>
      )}
    </Overlay>
  );
};

// ── Cancel Modal ──────────────────────────────────────────────────────────────
const CancelModal = ({ visit, onClose, onDone }) => {
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const handle = async () => {
    setLoading(true); setErr('');
    try { await patientCancelVisit(visit.id, reason); onDone(); }
    catch (e) { setErr(e.response?.data?.message || 'Cancellation failed.'); }
    finally { setLoading(false); }
  };

  return (
    <Overlay onClose={onClose}>
      <h2 style={{ margin: '0 0 18px', color: '#1a1a2e' }}>Cancel Visit Request</h2>
      {err && <ErrBox msg={err} />}
      <label style={labelStyle}>Reason (optional)</label>
      <textarea value={reason} onChange={e => setReason(e.target.value)} rows={3}
        style={{ ...inputStyle, resize: 'vertical', marginBottom: 16 }} />
      <div style={{ display: 'flex', gap: 12 }}>
        <button onClick={onClose}
          style={{ padding: '10px 20px', borderRadius: 10, border: '1.5px solid #e2e8f0',
            background: '#fff', color: '#64748b', fontWeight: 700, cursor: 'pointer' }}>
          Go Back
        </button>
        <button onClick={handle} disabled={loading}
          style={{ flex: 1, padding: '10px', borderRadius: 10, border: '1.5px solid #fca5a5',
            background: '#fef2f2', color: '#dc2626', fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer' }}>
          {loading ? 'Cancelling…' : 'Cancel Visit'}
        </button>
      </div>
    </Overlay>
  );
};

// ── Visit Card ────────────────────────────────────────────────────────────────
const VisitCard = ({ visit, expanded, onToggle, onRespond, onCancel, idx }) => {
  const typeInfo = VISIT_TYPES.find(t => t.value === visit.visitType) || VISIT_TYPES[0];
  const TypeIcon = typeInfo.icon;
  const needsResponse = visit.status === 'PENDING_PATIENT_CONFIRMATION';
  const canCancel = ['REQUESTED','PENDING_PATIENT_CONFIRMATION','CONFIRMED'].includes(visit.status)
    && (!visit.scheduledDate || new Date(visit.scheduledDate + 'T00:00:00') > new Date(new Date().toDateString()));

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.04 }}
      style={{ background: '#fff', borderRadius: 16, overflow: 'hidden',
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)',
        border: needsResponse ? '2px solid #d97706' : expanded ? '2px solid #16a34a' : '1px solid #e8f0fe' }}>
      {needsResponse && (
        <div style={{ background: '#fef3c7', padding: '8px 20px', fontSize: '0.82rem',
          fontWeight: 600, color: '#92400e', display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertCircle size={14} /> Action required — confirm or decline your scheduled visit
        </div>
      )}
      <div style={{ padding: '18px 20px', cursor: 'pointer' }} onClick={onToggle}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          flexWrap: 'wrap', gap: 10 }}>
          <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
            <div style={{ width: 44, height: 44, borderRadius: 12, background: '#f0fdf4',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <TypeIcon size={20} color="#16a34a" />
            </div>
            <div>
              <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                {visit.reasonForVisit || visit.purpose || 'Visit Request'}
              </div>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: '#64748b' }}>
                <span>{typeInfo.label}</span>
                {visit.scheduledDate
                  ? <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={12}/> {fmtDate(visit.scheduledDate)}
                      {visit.scheduledTime && ` @ ${visit.scheduledTime}`}
                    </span>
                  : visit.preferredDate && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <Calendar size={12}/> Preferred: {fmtDate(visit.preferredDate)}
                    </span>
                }
                {visit.patientAddress && (
                  <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <MapPin size={12}/> {visit.patientAddress?.substring(0, 40)}{visit.patientAddress?.length > 40 ? '…' : ''}
                  </span>
                )}
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <StatusBadge status={visit.status} />
            <ChevronRight size={16} color={expanded ? '#16a34a' : '#cbd5e1'}
              style={{ transform: expanded ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
          </div>
        </div>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <div style={{ padding: '0 20px 20px', borderTop: '1px solid #f1f5f9' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(190px,1fr))',
                gap: 12, marginTop: 16 }}>
                {visit.patientNotes && <InfoChip label="Your Notes" value={visit.patientNotes} />}
                {visit.hwInstructions && <InfoChip label="HW Instructions" value={visit.hwInstructions} />}
                {visit.hwVisitNotes && <InfoChip label="Visit Notes" value={visit.hwVisitNotes} />}
                {visit.cancellationReason && <InfoChip label="Cancellation Reason" value={visit.cancellationReason} />}
                <InfoChip label="Requested On" value={fmtTs(visit.createdAt)} />
              </div>
              {(needsResponse || canCancel) && (
                <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                  {needsResponse && (
                    <button onClick={() => onRespond(visit)}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px',
                        borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#16a34a,#22c55e)',
                        color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>
                      <CheckCircle size={14}/> Respond to Schedule
                    </button>
                  )}
                  {canCancel && (
                    <button onClick={() => onCancel(visit)}
                      style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px',
                        borderRadius: 10, border: '1.5px solid #fca5a5', background: '#fef2f2',
                        color: '#dc2626', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>
                      <XCircle size={14}/> Cancel
                    </button>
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

// ── HW Worker Card ────────────────────────────────────────────────────────────
const WorkerCard = ({ worker, onBook, idx }) => {
  const d = worker.roleSpecificDetails || {};
  return (
    <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: idx * 0.05 }}
      style={{ background: '#fff', borderRadius: 16, padding: 24,
        boxShadow: '0 2px 10px rgba(0,0,0,0.05)', border: '1px solid #e8f0fe' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
        <div style={{ width: 52, height: 52, borderRadius: '50%',
          background: 'linear-gradient(135deg,#16a34a,#22c55e)', color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.3rem', fontWeight: 700, flexShrink: 0 }}>
          {worker.fullName?.charAt(0) || 'H'}
        </div>
        <div>
          <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '1rem' }}>{worker.fullName}</div>
          <div style={{ fontSize: '0.8rem', color: '#16a34a', fontWeight: 600 }}>
            {d.designation || 'Health Worker'}
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 16 }}>
        {d.phc && (
          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={12} color="#16a34a" /> PHC: <strong>{d.phc}</strong>
          </div>
        )}
        {d.district && (
          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
            <MapPin size={12} color="#64748b" /> {d.district}
          </div>
        )}
        {worker.mobile && (
          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Phone size={12} /> {worker.mobile}
          </div>
        )}
      </div>
      <button onClick={() => onBook(worker)}
        style={{ width: '100%', padding: '10px', borderRadius: 10,
          border: '1.5px solid #16a34a', background: 'transparent',
          color: '#16a34a', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem',
          transition: 'all 0.2s' }}
        onMouseEnter={e => { e.currentTarget.style.background = '#16a34a'; e.currentTarget.style.color = '#fff'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#16a34a'; }}>
        Request Visit
      </button>
    </motion.div>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const PatientHealthWorker = () => {
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const [tab, setTab]               = useState('workers');
  const [workers, setWorkers]       = useState([]);
  const [visits, setVisits]         = useState([]);
  const [hwLoading, setHwLoading]   = useState(true);
  const [loading, setLoading]       = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [expanded, setExpanded]     = useState(null);
  const [requestModal, setRequestModal] = useState(null); // preselected worker or true
  const [respondVisit, setRespondVisit] = useState(null);
  const [cancelVisit, setCancelVisit]   = useState(null);
  const [success, setSuccess]       = useState('');

  const loadWorkers = useCallback(async () => {
    setHwLoading(true);
    try { const r = await discoverHealthWorkers({}); setWorkers(r.data || []); }
    catch (e) { console.error(e); }
    finally { setHwLoading(false); }
  }, []);

  const loadVisits = useCallback(async () => {
    setLoading(true);
    try { const r = await getMyHealthWorkerRequests(); setVisits(r.data || []); }
    catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadWorkers(); loadVisits(); }, [loadWorkers, loadVisits]);

  const onDone = (msg = 'Done') => {
    setRequestModal(null); setRespondVisit(null); setCancelVisit(null);
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 4000);
    loadVisits();
  };

  const active = visits.filter(v => !TERMINAL.includes(v.status));
  const history = visits.filter(v => TERMINAL.includes(v.status));
  const pending = visits.filter(v => v.status === 'PENDING_PATIENT_CONFIRMATION');

  const filteredWorkers = workers.filter(w => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (w.fullName?.toLowerCase().includes(q))
        || (w.roleSpecificDetails?.phc?.toLowerCase().includes(q))
        || (w.roleSpecificDetails?.district?.toLowerCase().includes(q));
  });

  const tabSt = (t) => ({
    padding: '10px 22px', borderRadius: 10, border: 'none', cursor: 'pointer',
    fontWeight: 600, fontSize: '0.88rem', display: 'flex', alignItems: 'center', gap: 6,
    background: tab === t ? '#16a34a' : 'transparent',
    color: tab === t ? '#fff' : '#64748b', transition: 'all 0.2s',
  });

  const displayed = tab === 'active' ? active : tab === 'history' ? history : null;

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
          marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>
              Health Worker Services
            </h1>
            <p style={{ margin: 0, color: '#64748b' }}>Request home visits from ASHA/ANM health workers near you.</p>
          </div>
          <button onClick={() => setRequestModal(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '12px 22px',
              borderRadius: 12, border: 'none', background: 'linear-gradient(135deg,#16a34a,#22c55e)',
              color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem' }}>
            <Plus size={16} /> Request Visit
          </button>
        </div>

        {success && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12,
              padding: '12px 20px', marginBottom: 20, color: '#16a34a', fontWeight: 600, fontSize: '0.9rem' }}>
            ✅ {success}
          </motion.div>
        )}

        {pending.length > 0 && (
          <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            onClick={() => setTab('active')}
            style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 14,
              padding: '14px 20px', marginBottom: 20, cursor: 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertCircle size={20} color="#d97706" />
              <span style={{ color: '#92400e', fontWeight: 600, fontSize: '0.9rem' }}>
                {pending.length} visit{pending.length > 1 ? 's' : ''} awaiting your confirmation
              </span>
            </div>
            <span style={{ color: '#d97706', fontWeight: 700, fontSize: '0.875rem' }}>View →</span>
          </motion.div>
        )}

        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 12, padding: 4,
          marginBottom: 24, width: 'fit-content' }}>
          <button style={tabSt('workers')} onClick={() => setTab('workers')}>
            <User size={14} /> Health Workers ({workers.length})
          </button>
          <button style={tabSt('active')} onClick={() => setTab('active')}>
            Active Visits
            {active.length > 0 && (
              <span style={{ background: tab==='active'?'#ffffff30':'#16a34a20',
                color: tab==='active'?'#fff':'#16a34a', borderRadius: 20,
                padding: '1px 8px', fontSize: '0.75rem', fontWeight: 700 }}>{active.length}</span>
            )}
          </button>
          <button style={tabSt('history')} onClick={() => setTab('history')}>
            History
          </button>
        </div>

        {tab === 'workers' && (
          <>
            <div style={{ position: 'relative', marginBottom: 20 }}>
              <Search size={16} style={{ position: 'absolute', left: 14, top: '50%',
                transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input value={searchQuery} onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by name, PHC, district…"
                style={{ ...inputStyle, paddingLeft: 40, fontSize: '0.9rem' }} />
            </div>
            {hwLoading ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
                {[1,2,3].map(i => <div key={i} style={{ height: 160, borderRadius: 16, background: '#f0f4f8' }} />)}
              </div>
            ) : filteredWorkers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff',
                borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
                <User size={48} color="#c5d5e8" style={{ marginBottom: 16 }} />
                <h3 style={{ color: '#64748b', margin: '0 0 8px' }}>No health workers found</h3>
                <p style={{ color: '#94a3b8' }}>Try a different search term.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
                {filteredWorkers.map((w, i) => (
                  <WorkerCard key={w.id} worker={w} idx={i} onBook={setRequestModal} />
                ))}
              </div>
            )}
          </>
        )}

        {(tab === 'active' || tab === 'history') && (
          loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[1,2,3].map(i => <div key={i} style={{ height: 88, borderRadius: 16, background: '#f0f0f0' }} />)}
            </div>
          ) : displayed.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff',
              borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
              <Home size={48} color="#c5d5e8" style={{ marginBottom: 16 }} />
              <h3 style={{ color: '#64748b', margin: '0 0 8px' }}>
                {tab === 'active' ? 'No active visits' : 'No past visits'}
              </h3>
              <p style={{ color: '#94a3b8', marginBottom: 24 }}>
                {tab === 'active' ? 'Your visit requests will appear here.' : 'Completed visits will appear here.'}
              </p>
              {tab === 'active' && (
                <button onClick={() => setTab('workers')}
                  style={{ padding: '11px 28px', borderRadius: 12, border: 'none',
                    background: 'linear-gradient(135deg,#16a34a,#22c55e)', color: '#fff',
                    fontWeight: 700, cursor: 'pointer' }}>
                  Find a Health Worker
                </button>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {displayed.map((v, i) => (
                <VisitCard key={v.id} visit={v} idx={i}
                  expanded={expanded === v.id}
                  onToggle={() => setExpanded(p => p === v.id ? null : v.id)}
                  onRespond={setRespondVisit}
                  onCancel={setCancelVisit} />
              ))}
            </div>
          )
        )}
      </div>

      {requestModal && (
        <RequestModal
          preselectedHw={requestModal !== true ? requestModal : null}
          onClose={() => setRequestModal(null)}
          onDone={() => onDone('Visit request submitted! The health worker will schedule a time.')} />
      )}
      {respondVisit && (
        <RespondModal visit={respondVisit} onClose={() => setRespondVisit(null)}
          onDone={() => onDone('Visit confirmed successfully.')} />
      )}
      {cancelVisit && (
        <CancelModal visit={cancelVisit} onClose={() => setCancelVisit(null)}
          onDone={() => onDone('Visit cancelled.')} />
      )}
    </DashboardLayout>
  );
};

export default PatientHealthWorker;
