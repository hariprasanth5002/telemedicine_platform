import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, UserPlus, Clock, CheckCircle, AlertCircle, Calendar, Search, MapPin, Phone, User } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { discoverHealthWorkers } from '../../services/providersService';
import { requestHealthWorkerVisit, getMyHealthWorkerRequests } from '../../services/healthWorkerService';

const STATUS_CONFIG = {
  PENDING:     { label: 'Awaiting Assignment', color: '#d97706', bg: '#fef3c7', icon: <Clock size={14} /> },
  ASSIGNED:    { label: 'Assigned',            color: '#0057a0', bg: '#e8f4fd', icon: <CheckCircle size={14} /> },
  IN_PROGRESS: { label: 'In Progress',         color: '#9333ea', bg: '#f3e8ff', icon: <AlertCircle size={14} /> },
  COMPLETED:   { label: 'Completed',           color: '#16a34a', bg: '#f0fdf4', icon: <CheckCircle size={14} /> },
};

const PatientHealthWorker = () => {
  const [healthWorkers, setHealthWorkers] = useState([]);
  const [requests, setRequests]           = useState([]);
  const [loading, setLoading]             = useState(true);
  const [hwLoading, setHwLoading]         = useState(true);
  const [showModal, setShowModal]         = useState(false);
  const [searchQuery, setSearchQuery]     = useState('');
  const [activeTab, setActiveTab]         = useState('workers'); // 'workers' | 'requests'
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [form, setForm]           = useState({ purpose: '', preferredDate: '', address: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError]           = useState('');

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
      const res = await getMyHealthWorkerRequests();
      setRequests(res.data || []);
    } catch (e) {
      console.error('Failed to fetch requests:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    if (!form.purpose || !form.preferredDate || !form.address) {
      setError('Please fill in all fields.');
      return;
    }
    try {
      setSubmitting(true);
      setError('');
      await requestHealthWorkerVisit(form);
      setShowModal(false);
      setForm({ purpose: '', preferredDate: '', address: '' });
      fetchRequests();
      setActiveTab('requests');
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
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
              Health Worker Services
            </h1>
            <p style={{ margin: 0, color: '#64748b' }}>
              Find ASHA/ANM workers near you or request a home visit.
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap' }}
          >
            <UserPlus size={16} /> Request Visit
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 4, borderRadius: 12, marginBottom: 24, width: 'fit-content' }}>
          {[
            { key: 'workers',  label: `Health Workers (${healthWorkers.length})` },
            { key: 'requests', label: `My Requests (${requests.length})` },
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
            {/* Search */}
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
                <p style={{ color: '#aaa' }}>Health workers will appear here once approved by admin.</p>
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
                      {/* Avatar + Name */}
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

                      {/* Details */}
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
                        {d.employeeId && (
                          <div style={{ fontSize: '0.82rem', color: '#94a3b8' }}>
                            Employee ID: {d.employeeId}
                          </div>
                        )}
                        {worker.mobile && (
                          <div style={{ fontSize: '0.82rem', color: '#475569', display: 'flex', alignItems: 'center', gap: 6 }}>
                            <Phone size={12} /> {worker.mobile}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => { setShowModal(true); }}
                        style={{ marginTop: 16, width: '100%', padding: '9px', borderRadius: 10, border: '1.5px solid #16a34a', background: 'transparent', color: '#16a34a', fontWeight: 700, cursor: 'pointer', fontSize: '0.88rem', transition: 'all 0.2s' }}
                        onMouseEnter={e => { e.target.style.background = '#16a34a'; e.target.style.color = '#fff'; }}
                        onMouseLeave={e => { e.target.style.background = 'transparent'; e.target.style.color = '#16a34a'; }}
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
              {[1, 2].map(i => <div key={i} style={{ height: 100, borderRadius: 14, background: '#f0f0f0' }} />)}
            </div>
          ) : requests.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '80px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
              <Home size={56} color="#c5d5e8" style={{ marginBottom: 16 }} />
              <h3 style={{ color: '#888', fontWeight: 600, margin: '0 0 8px' }}>No visit requests yet</h3>
              <p style={{ color: '#aaa', marginBottom: 24 }}>
                Click "Request Visit" to schedule a health worker home visit.
              </p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {requests.map((req, idx) => {
                const st = STATUS_CONFIG[req.status] || STATUS_CONFIG.PENDING;
                return (
                  <motion.div
                    key={req.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9', display: 'flex', alignItems: 'flex-start', gap: 20 }}
                  >
                    <div style={{ padding: 12, background: '#f8fafc', borderRadius: 12, color: '#0f172a' }}>
                      <Home size={24} />
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <h3 style={{ margin: '0 0 6px', fontSize: '1.05rem', color: '#1e293b', fontWeight: 700 }}>
                          {req.purpose}
                        </h3>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 20, background: st.bg, color: st.color, fontSize: '0.8rem', fontWeight: 700 }}>
                          {st.icon} {st.label}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 4 }}>
                        <span style={{ fontSize: '0.85rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: 5 }}>
                          <Calendar size={13} /> {new Date(req.preferredDate).toLocaleDateString()}
                        </span>
                        {req.healthWorkerId && (
                          <span style={{ fontSize: '0.85rem', color: '#0057a0', fontWeight: 600 }}>
                            • Assigned
                          </span>
                        )}
                      </div>
                      <p style={{ margin: '10px 0 0', fontSize: '0.9rem', color: '#475569', background: '#f8fafc', padding: '8px 12px', borderRadius: 8 }}>
                        <strong>Address:</strong> {req.address}
                      </p>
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
                style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 500 }}
              >
                <h2 style={{ margin: '0 0 20px', color: '#0f172a' }}>Request Health Worker Visit</h2>

                {error && <div style={{ background: '#fef2f2', color: '#dc2626', padding: 12, borderRadius: 8, marginBottom: 16, fontSize: '0.875rem' }}>{error}</div>}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={labelStyle}>Purpose of Visit *</label>
                    <input
                      value={form.purpose} onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))}
                      placeholder="e.g. Blood sample collection, BP Check, Routine checkup"
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Preferred Date *</label>
                    <input
                      type="date" value={form.preferredDate} onChange={e => setForm(f => ({ ...f, preferredDate: e.target.value }))}
                      min={new Date().toISOString().split('T')[0]}
                      style={inputStyle}
                    />
                  </div>
                  <div>
                    <label style={labelStyle}>Full Address *</label>
                    <textarea
                      value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                      placeholder="House No, Street, Village, District..."
                      rows={3}
                      style={{ ...inputStyle, resize: 'vertical' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                  <button onClick={() => { setShowModal(false); setError(''); }} style={{ flex: 1, padding: '12px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                  <button onClick={handleSubmit} disabled={submitting} style={{ flex: 1, padding: '12px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 600, cursor: submitting ? 'not-allowed' : 'pointer' }}>
                    {submitting ? 'Submitting...' : 'Confirm Request'}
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
