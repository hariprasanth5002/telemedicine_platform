import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Users, UserPlus, Activity, Calendar, Clock, Search, X, CheckCircle, Navigation, ChevronRight, FileText } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { registerPatientByHealthWorker } from '../../services/healthWorkerService';
import { getHwRequests, getHwDayPlan } from '../../services/visitService';
import api from '../../services/api';

const HealthWorkerDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [todayVisits, setTodayVisits] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRegModal, setShowRegModal] = useState(false);

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();

  // Registration Form
  const [regForm, setRegForm] = useState({ fullName: '', email: '', mobile: '', password: 'Patient@123' });
  const [regStatus, setRegStatus] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const todayStr = new Date().toISOString().split('T')[0];
      const [rRes, dayRes, pRes] = await Promise.allSettled([
        getHwRequests(),
        getHwDayPlan(todayStr),
        api.get('/health-worker/patients'),
      ]);
      if (rRes.status === 'fulfilled') setRequests(rRes.value?.data || []);
      if (dayRes.status === 'fulfilled') setTodayVisits(dayRes.value?.data || []);
      if (pRes.status === 'fulfilled') setPatients(pRes.value?.data?.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    try {
      const res = await registerPatientByHealthWorker(regForm);
      if (res.success) {
        setRegStatus('✅ Patient registered successfully! Patient can log in with: ' + regForm.email);
        setRegForm({ fullName: '', email: '', mobile: '', password: 'Patient@123' });
        fetchData();
      } else {
        setRegStatus('❌ ' + (res.message || 'Registration failed'));
      }
    } catch (err) {
      setRegStatus('❌ Registration failed');
    }
  };

  const pendingRequests = requests.filter(r => r.status === 'REQUESTED');
  const confirmedVisits = requests.filter(r => r.status === 'CONFIRMED');

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Health Worker Field Dashboard</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Daily visit planning, home visit scheduling, and patient registration.</p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => setShowRegModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              <UserPlus size={16} /> Register Patient
            </button>
            <button onClick={() => navigate('/health-worker/daily-planner')} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              <Calendar size={16} /> Daily Visit Planner
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16, marginBottom: 28 }}>
          <StatCard icon={Clock} label="Pending Requests" value={pendingRequests.length} color="#d97706" onClick={() => navigate('/health-worker/visit-requests')} />
          <StatCard icon={Calendar} label="Today's Visits" value={todayVisits.length} color="#0057a0" onClick={() => navigate('/health-worker/daily-planner')} />
          <StatCard icon={CheckCircle} label="Confirmed Visits" value={confirmedVisits.length} color="#16a34a" onClick={() => navigate('/health-worker/visit-requests')} />
          <StatCard icon={Users} label="Registered Patients" value={patients.length} color="#9333ea" />
        </div>

        {/* Quick Nav Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 }}>
          <div
            onClick={() => navigate('/health-worker/visit-requests')}
            style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>Visit Requests Manager</div>
              <div style={{ fontSize: '0.88rem', color: '#64748b' }}>Review patient requests, assign dates and times, send schedule confirmations.</div>
            </div>
            <ChevronRight size={24} color="#0057a0" />
          </div>

          <div
            onClick={() => navigate('/health-worker/daily-planner')}
            style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>Daily Visit Planner</div>
              <div style={{ fontSize: '0.88rem', color: '#64748b' }}>Order visits chronologically for daily route execution (EN_ROUTE to COMPLETED).</div>
            </div>
            <ChevronRight size={24} color="#16a34a" />
          </div>
        </div>

        {/* Today's Schedule Overview */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.25rem' }}>Today's Planned Visits</h2>
            <button onClick={() => navigate('/health-worker/daily-planner')} style={{ border: 'none', background: 'none', color: '#0057a0', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem' }}>View Full Planner →</button>
          </div>

          {loading ? (
            <p style={{ color: '#64748b' }}>Loading today's visits...</p>
          ) : todayVisits.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
              <Home size={48} color="#cbd5e1" style={{ marginBottom: 12 }} />
              <p>No visits scheduled for today. Check visit requests to schedule slots.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {todayVisits.map(v => (
                <div key={v.id} style={{ padding: '16px 20px', borderRadius: 12, border: '1px solid #f1f5f9', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#1e293b' }}>{v.scheduledTime} • {v.visitType?.replace(/_/g, ' ')}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                      Address: {v.patientAddress} | Reason: {v.reasonForVisit}
                    </div>
                  </div>
                  <span style={{ padding: '4px 12px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a', fontSize: '0.8rem', fontWeight: 700 }}>
                    {v.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Register Patient Modal */}
        <AnimatePresence>
          {showRegModal && (
            <div style={overlayStyle}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} style={modalStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: 0 }}>Register New Patient</h2>
                  <button onClick={() => setShowRegModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                </div>
                {regStatus && <div style={{ padding: 10, borderRadius: 8, background: '#f8fafc', marginBottom: 16, fontSize: '0.9rem' }}>{regStatus}</div>}
                <form onSubmit={handleRegisterPatient} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div>
                    <label style={labelStyle}>Full Name *</label>
                    <input required value={regForm.fullName} onChange={e => setRegForm({ ...regForm, fullName: e.target.value })} style={inputStyle} placeholder="Patient Full Name" />
                  </div>
                  <div>
                    <label style={labelStyle}>Email Address *</label>
                    <input required type="email" value={regForm.email} onChange={e => setRegForm({ ...regForm, email: e.target.value })} style={inputStyle} placeholder="patient@example.com" />
                  </div>
                  <div>
                    <label style={labelStyle}>Mobile Number *</label>
                    <input required value={regForm.mobile} onChange={e => setRegForm({ ...regForm, mobile: e.target.value })} style={inputStyle} placeholder="10 digit mobile" />
                  </div>
                  <div>
                    <label style={labelStyle}>Initial Password</label>
                    <input value={regForm.password} onChange={e => setRegForm({ ...regForm, password: e.target.value })} style={inputStyle} />
                  </div>
                  <button type="submit" style={{ padding: 12, borderRadius: 10, border: 'none', background: '#0057a0', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: 10 }}>Create Patient Account</button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

const StatCard = ({ icon: Icon, label, value, color, onClick }) => (
  <div onClick={onClick} style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e8f0fe', display: 'flex', alignItems: 'center', gap: 16, cursor: onClick ? 'pointer' : 'default' }}>
    <div style={{ width: 48, height: 48, borderRadius: 12, background: color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={24} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a' }}>{value}</div>
      <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{label}</div>
    </div>
  </div>
);

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 };
const modalStyle = { background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 500, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box', fontSize: '0.9rem' };
const labelStyle = { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: 4 };

export default HealthWorkerDashboard;