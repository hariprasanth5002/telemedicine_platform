import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Home, UserPlus, Clock, CheckCircle, XCircle, AlertTriangle, Calendar, 
  Search, MapPin, Phone, User, Check, X, FileText, Navigation, ShieldCheck
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { discoverHealthWorkers } from '../../services/providersService';
import { 
  requestHwVisit, getPatientHwVisits, respondToHwVisit, patientCancelHwVisit 
} from '../../services/visitService';

const VISIT_TYPES = [
  { value: 'ROUTINE_CHECKUP', label: 'Routine Check-up' },
  { value: 'FOLLOW_UP', label: 'Follow-up' },
  { value: 'VACCINATION', label: 'Vaccination' },
  { value: 'MEDICINE_DELIVERY', label: 'Medicine Delivery' },
  { value: 'SAMPLE_COLLECTION', label: 'Sample Collection' },
  { value: 'EMERGENCY', label: 'Emergency' },
  { value: 'OTHER', label: 'Other' },
];

const STATUS_CONFIG = {
  REQUESTED:                    { label: 'Requested',                     color: '#d97706', bg: '#fef3c7', icon: <Clock size={14} /> },
  PENDING_PATIENT_CONFIRMATION: { label: 'Action Required: Confirm Schedule', color: '#0284c7', bg: '#e0f2fe', icon: <AlertTriangle size={14} /> },
  CONFIRMED:                    { label: 'Confirmed',                     color: '#16a34a', bg: '#f0fdf4', icon: <CheckCircle size={14} /> },
  EN_ROUTE:                     { label: 'Health Worker En-Route',        color: '#9333ea', bg: '#f3e8ff', icon: <Navigation size={14} /> },
  ARRIVED:                      { label: 'Health Worker Arrived',         color: '#2563eb', bg: '#eff6ff', icon: <MapPin size={14} /> },
  IN_PROGRESS:                  { label: 'Visit In Progress',             color: '#0284c7', bg: '#e0f2fe', icon: <Clock size={14} /> },
  COMPLETED:                    { label: 'Completed',                     color: '#15803d', bg: '#dcfce7', icon: <CheckCircle size={14} /> },
  DECLINED:                     { label: 'Declined by You',               color: '#dc2626', bg: '#fef2f2', icon: <XCircle size={14} /> },
  CANCELLED_BY_PATIENT:        { label: 'Cancelled by You',              color: '#dc2626', bg: '#fef2f2', icon: <XCircle size={14} /> },
  CANCELLED_BY_HEALTH_WORKER:   { label: 'Cancelled by HW',               color: '#dc2626', bg: '#fef2f2', icon: <XCircle size={14} /> },
  PATIENT_NOT_AVAILABLE:        { label: 'Patient Not Available',         color: '#475569', bg: '#f1f5f9', icon: <XCircle size={14} /> },
};

const PatientHealthWorker = () => {
  const [healthWorkers, setHealthWorkers] = useState([]);
  const [requests, setRequests]           = useState([]);
  const [loading, setLoading]             = useState(true);
  const [hwLoading, setHwLoading]         = useState(true);
  const [showModal, setShowModal]         = useState(false);
  const [selectedWorker, setSelectedWorker] = useState(null);
  const [searchQuery, setSearchQuery]     = useState('');
  const [activeTab, setActiveTab]         = useState('workers'); // 'workers' | 'requests'
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [form, setForm] = useState({
    visitType: 'ROUTINE_CHECKUP',
    reasonForVisit: '',
    preferredDate: '',
    patientNotes: '',
    patientAddress: localUser.roleSpecificDetails?.address || '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError]           = useState('');
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchHealthWorkers();
    fetchRequests();
  }, []);

  const fetchHealthWorkers = async () => {
    try {
      setHwLoading(true);
      const res = await discoverHealthWorkers({});
      setHealthWorkers(res.data || []);
    } catch (e) {
      console.error('Failed to fetch health workers:', e);
    } finally {
      setHwLoading(false);
    }
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await getPatientHwVisits();
      setRequests(res.data || []);
    } catch (e) {
      console.error('Failed to fetch requests:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (worker = null) => {
    setSelectedWorker(worker);
    setForm({
      visitType: 'ROUTINE_CHECKUP',
      reasonForVisit: '',
      preferredDate: '',
      patientNotes: '',
      patientAddress: localUser.roleSpecificDetails?.address || '',
    });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async () => {
    if (!selectedWorker) {
      setError('Please select a health worker.');
      return;
    }
    if (!form.reasonForVisit.trim()) {
      setError('Please enter reason for visit.');
      return;
    }
    if (!form.patientAddress.trim()) {
      setError('Please enter patient address.');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      await requestHwVisit({
        healthWorkerId: selectedWorker.id,
        visitType: form.visitType,
        reasonForVisit: form.reasonForVisit,
        preferredDate: form.preferredDate || null,
        patientNotes: form.patientNotes,
        patientAddress: form.patientAddress,
      });
      setShowModal(false);
      fetchRequests();
      setActiveTab('requests');
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to submit visit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRespond = async (id, accepted) => {
    try {
      setActionError('');
      await respondToHwVisit(id, accepted);
      fetchRequests();
    } catch (e) {
      setActionError(e.response?.data?.message || 'Failed to respond to request.');
    }
  };

  const handleCancel = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this visit request?')) return;
    try {
      setActionError('');
      await patientCancelHwVisit(id, 'Cancelled by patient from portal.');
      fetchRequests();
    } catch (e) {
      setActionError(e.response?.data?.message || 'Failed to cancel visit request.');
    }
  };

  const filteredWorkers = healthWorkers.filter(w => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (w.fullName?.toLowerCase().includes(q)) ||
           (w.roleSpecificDetails?.phc?.toLowerCase().includes(q)) ||
           (w.roleSpecificDetails?.district?.toLowerCase().includes(q)) ||
           (w.roleSpecificDetails?.designation?.toLowerCase().includes(q));
  });

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>
              Health Worker Visit Plan
            </h1>
            <p style={{ margin: 0, color: '#64748b' }}>
              Request a daily home visit for routine check-ups, medicine delivery, vaccinations, or follow-ups.
            </p>
          </div>
          <button
            onClick={() => handleOpenModal(healthWorkers[0] || null)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            <UserPlus size={16} /> Request Visit
          </button>
        </div>

        {actionError && (
          <div style={{ background: '#fef2f2', color: '#dc2626', padding: '12px 16px', borderRadius: 12, marginBottom: 20, fontSize: '0.9rem', fontWeight: 600 }}>
            {actionError}
          </div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 4, borderRadius: 12, marginBottom: 24, width: 'fit-content' }}>
          {[
            { key: 'workers',  label: 'Health Workers (' + healthWorkers.length + ')' },
            { key: 'requests', label: 'My Scheduled Visits (' + requests.length + ')' },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                padding: '8px 20px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
                background: activeTab === tab.key ? '#fff' : 'transparent',
                color: activeTab === tab.key ? '#0057a0' : '#64748b',
                boxShadow: activeTab === tab.key ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.2s',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* ── Health Workers Tab ── */}
        {activeTab === 'workers' && (
          <>
            <div style={{ position: 'relative', marginBottom: 20 }}>
              <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
              <input
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search by name, PHC, district..."
                style={{ width: '100%', padding: '11px 14px 11px 40px', borderRadius: 12, border: '1px solid #e2e8f0', outline: 'none', fontSize: '0.9rem', boxSizing: 'border-box' }}
              />
            </div>

            {hwLoading ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                {[1, 2, 3].map(i => <div key={i} style={{ height: 160, borderRadius: 16, background: '#f0f4f8' }} />)}
              </div>
            ) : filteredWorkers.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
                <User size={56} color="#c5d5e8" style={{ marginBottom: 16 }} />
                <h3 style={{ color: '#888', margin: '0 0 8px' }}>No health workers found</h3>
                <p style={{ color: '#aaa' }}>Health workers will appear here once registered.</p>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                {filteredWorkers.map((worker, idx) => {
                  const d = worker.roleSpecificDetails || {};
                  return (
                    <motion.div
                      key={worker.id}
                      initial={{ opacity: 0, y: 16 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 2px 10px rgba(0,0,0,0.05)', border: '1px solid #e8f0fe' }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                        <div style={{ width: 52, height: 52, borderRadius: '50%', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', fontWeight: 700, flexShrink: 0 }}>
                          {worker.fullName?.charAt(0) || 'H'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '1rem' }}>{worker.fullName}</div>
                          <div style={{ fontSize: '0.8rem', color: '#16a34a', fontWeight: 600 }}>
                            {d.designation || 'Health Worker'}
                          </div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {d.phc && (
                          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <MapPin size={12} color="#0057a0" /> PHC: <strong>{d.phc}</strong>
                          </div>
                        )}
                        {d.district && (
                          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <MapPin size={12} color="#64748b" /> District: {d.district}
                          </div>
                        )}
                        {worker.mobile && (
                          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Phone size={12} /> {worker.mobile}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleOpenModal(worker)}
                        style={{ marginTop: 16, width: '100%', padding: '9px', borderRadius: 10, border: '1.5px solid #16a34a', background: 'transparent', color: '#16a34a', fontWeight: 700, cursor: 'pointer', fontSize: '0.88rem', transition: 'all 0.2s' }}
                      >
                        Request Visit
                      </button>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* ── My Requests Tab ── */}
        {activeTab === 'requests' && (
          loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {[1, 2].map(i => <div key={i} style={{ height: 120, borderRadius: 14, background: '#f0f0f0' }} />)}
            </div>
          ) : requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <Home size={56} color="#c5d5e8" style={{ marginBottom: 16 }} />
              <h3 style={{ color: '#888', fontWeight: 600, margin: '0 0 8px' }}>No visit requests found</h3>
              <p style={{ color: '#aaa', marginBottom: 24 }}>
                Click "Request Visit" above to request a daily visit from a health worker.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {requests.map((req, idx) => {
                const st = STATUS_CONFIG[req.status] || STATUS_CONFIG.REQUESTED;
                const isPendingConfirmation = req.status === 'PENDING_PATIENT_CONFIRMATION';
                const isCancellable = ['REQUESTED', 'PENDING_PATIENT_CONFIRMATION', 'CONFIRMED'].includes(req.status);

                return (
                  <motion.div
                    key={req.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: isPendingConfirmation ? '2px solid #0284c7' : '1px solid #f1f5f9' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1e293b', fontWeight: 800 }}>
                            {req.visitType?.replace(/_/g, ' ')}
                          </h3>
                        </div>
                        <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.88rem' }}>
                          Reason: {req.reasonForVisit}
                        </p>
                      </div>
                      <span style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 20, background: st.bg, color: st.color, fontSize: '0.8rem', fontWeight: 700 }}>
                        {st.icon} {st.label}
                      </span>
                    </div>

                    {/* Schedule info if set */}
                    {req.scheduledDate && (
                      <div style={{ background: '#f0f9ff', padding: '12px 16px', borderRadius: 12, border: '1px solid #bae6fd', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                        <div>
                          <div style={{ fontSize: '0.8rem', color: '#0369a1', fontWeight: 700, textTransform: 'uppercase' }}>
                            Scheduled Visit Slot
                          </div>
                          <div style={{ fontSize: '1rem', color: '#0c4a6e', fontWeight: 800, marginTop: 2 }}>
                            {new Date(req.scheduledDate).toLocaleDateString()} at {req.scheduledTime}
                          </div>
                          {req.hwInstructions && (
                            <div style={{ fontSize: '0.82rem', color: '#0369a1', marginTop: 4 }}>
                              Instructions: {req.hwInstructions}
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Pending Confirmation Actions */}
                    {isPendingConfirmation && (
                      <div style={{ background: '#fef3c7', padding: '14px 16px', borderRadius: 12, border: '1px solid #fcd34d', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.9rem', color: '#92400e', fontWeight: 600 }}>
                          The health worker has scheduled your visit. Do you accept this time slot?
                        </span>
                        <div style={{ display: 'flex', gap: 10 }}>
                          <button
                            onClick={() => handleRespond(req.id, false)}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: '1px solid #dc2626', background: '#fff', color: '#dc2626', fontWeight: 700, cursor: 'pointer' }}
                          >
                            <X size={14} /> Decline
                          </button>
                          <button
                            onClick={() => handleRespond(req.id, true)}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                          >
                            <Check size={14} /> Accept
                          </button>
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: '#64748b', fontSize: '0.85rem', flexWrap: 'wrap', gap: 10 }}>
                      <div>
                        <strong>Address:</strong> {req.patientAddress}
                      </div>
                      {isCancellable && !isPendingConfirmation && (
                        <button
                          onClick={() => handleCancel(req.id)}
                          style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #fca5a5', background: '#fff', color: '#dc2626', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )
        )}

        {/* Request Visit Modal */}
        <AnimatePresence>
          {showModal && (
            <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}
                style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}
              >
                <h2 style={{ margin: '0 0 20px', color: '#0f172a' }}>Request Health Worker Home Visit</h2>

                {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: '0.875rem' }}>{error}</div>}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={labelStyle}>Assign Health Worker *</label>
                    <select
                      value={selectedWorker?.id || ''}
                      onChange={e => setSelectedWorker(healthWorkers.find(w => w.id === e.target.value))}
                      style={inputStyle}
                    >
                      <option value="">-- Choose Health Worker --</option>
                      {healthWorkers.map(w => (
                        <option key={w.id} value={w.id}>
                          {w.fullName} ({w.roleSpecificDetails?.phc || 'PHC Worker'})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Visit Type *</label>
                    <select
                      value={form.visitType}
                      onChange={e => setForm(f => ({ ...f, visitType: e.target.value }))}
                      style={inputStyle}
                    >
                      {VISIT_TYPES.map(vt => (
                        <option key={vt.value} value={vt.value}>{vt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label style={labelStyle}>Reason for Visit *</label>
                    <textarea
                      value={form.reasonForVisit}
                      onChange={e => setForm(f => ({ ...f, reasonForVisit: e.target.value }))}
                      placeholder="Describe symptoms, requirements, or reason for requesting this visit..."
                      rows={2}
                      style={{ ...inputStyle, resize: 'vertical' }}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Preferred Date (Optional)</label>
                    <input
                      type="date"
                      value={form.preferredDate}
                      onChange={e => setForm(f => ({ ...f, preferredDate: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      style={inputStyle}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Full Address for Home Visit *</label>
                    <textarea
                      value={form.patientAddress}
                      onChange={e => setForm(f => ({ ...f, patientAddress: e.target.value }))}
                      placeholder="House No, Landmark, Village / Area, District..."
                      rows={2}
                      style={{ ...inputStyle, resize: 'vertical' }}
                    />
                  </div>

                  <div>
                    <label style={labelStyle}>Additional Notes for Health Worker (Optional)</label>
                    <input
                      value={form.patientNotes}
                      onChange={e => setForm(f => ({ ...f, patientNotes: e.target.value }))}
                      placeholder="e.g. Call before coming, gate key details..."
                      style={inputStyle}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                  <button onClick={() => { setShowModal(false); setError(''); }} style={{ flex: 1, padding: '12px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                  <button onClick={handleSubmit} disabled={submitting} style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                    {submitting ? 'Submitting...' : 'Submit Visit Request'}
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

const inputStyle = { width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box', fontSize: '0.9rem' };
const labelStyle = { display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: 6 };

export default PatientHealthWorker;