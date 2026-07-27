import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Home, Users, UserPlus, Activity, Calendar, CheckCircle, Clock, Search, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { registerPatientByHealthWorker, logHealthWorkerVisit, getMyHealthWorkerVisits } from '../../services/healthWorkerService';
import api from '../../services/api';

const HealthWorkerDashboard = () => {
  const [visits, setVisits] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRegModal, setShowRegModal] = useState(false);
  const [showVisitModal, setShowVisitModal] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState(null);

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  // Registration Form
  const [regForm, setRegForm] = useState({ fullName: '', email: '', mobile: '', password: 'Patient@123' });
  const [regStatus, setRegStatus] = useState('');

  // Field Visit Form
  const [visitForm, setVisitForm] = useState({
    villageName: '', purpose: 'ROUTINE_CHECKUP',
    bloodPressure: '120/80', pulse: 72, sugar: 95, temperature: 98.6, oxygenSaturation: 98, height: 165, weight: 65,
    symptoms: '', lifestyleNotes: '', familyHistory: '', riskLevel: 'LOW', immunizationDetails: '', pregnancyDetails: '', patientEducationNotes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [vRes, pRes] = await Promise.allSettled([
        getMyHealthWorkerVisits(),
        api.get('/health-worker/patients'),
      ]);
      if (vRes.status === 'fulfilled') setVisits(vRes.value?.data || []);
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

  const handleLogVisit = async (e) => {
    e.preventDefault();
    if (!selectedPatient) return;
    try {
      const payload = {
        patientId: selectedPatient.id,
        villageName: visitForm.villageName,
        purpose: visitForm.purpose,
        fieldVitals: {
          bloodPressure: visitForm.bloodPressure,
          pulse: Number(visitForm.pulse),
          sugar: Number(visitForm.sugar),
          temperature: Number(visitForm.temperature),
          oxygenSaturation: Number(visitForm.oxygenSaturation),
          height: Number(visitForm.height),
          weight: Number(visitForm.weight),
          bmi: Number((visitForm.weight / ((visitForm.height / 100) ** 2)).toFixed(1)),
        },
        recordedSymptoms: visitForm.symptoms ? visitForm.symptoms.split(',').map(s => s.trim()) : [],
        lifestyleNotes: visitForm.lifestyleNotes,
        familyHistory: visitForm.familyHistory,
        riskLevel: visitForm.riskLevel,
        immunizationDetails: visitForm.immunizationDetails,
        pregnancyDetails: visitForm.pregnancyDetails,
        patientEducationNotes: visitForm.patientEducationNotes,
      };
      await logHealthWorkerVisit(payload);
      setShowVisitModal(false);
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Health Worker Field Dashboard</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Manage rural field visits, patient registrations, and field vitals collection.</p>
          </div>
          <div style={{ display: 'flex', gap: 12 }}>
            <button onClick={() => setShowRegModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              <UserPlus size={16} /> Register Patient
            </button>
            <button onClick={() => setShowVisitModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
              <Activity size={16} /> Log Field Vitals
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16, marginBottom: 28 }}>
          <StatCard icon={Home} label="Total Field Visits" value={visits.length} color="#0057a0" />
          <StatCard icon={Users} label="Registered Patients" value={patients.length} color="#16a34a" />
          <StatCard icon={Clock} label="High Risk Patients" value={visits.filter(v => v.riskLevel === 'HIGH' || v.riskLevel === 'CRITICAL').length} color="#dc2626" />
        </div>

        {/* Field Visits Queue */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <h2 style={{ margin: '0 0 16px', color: '#0f172a', fontSize: '1.25rem' }}>Recent Field Visits & Reports</h2>
          {loading ? (
            <p style={{ color: '#64748b' }}>Loading field visit reports...</p>
          ) : visits.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
              <Home size={48} color="#cbd5e1" style={{ marginBottom: 12 }} />
              <p>No field visit reports logged yet. Click "Log Field Vitals" above.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {visits.map(v => (
                <div key={v.id} style={{ padding: '16px 20px', borderRadius: 12, border: '1px solid #f1f5f9', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#1e293b' }}>Village: {v.villageName || 'N/A'} • {v.purpose}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                      Date: {new Date(v.visitDate || v.createdAt).toLocaleDateString()} | Risk Level: <span style={{ fontWeight: 700, color: v.riskLevel === 'HIGH' ? '#dc2626' : '#16a34a' }}>{v.riskLevel || 'LOW'}</span>
                    </div>
                    {v.fieldVitals && (
                      <div style={{ fontSize: '0.85rem', color: '#334155', marginTop: 6, background: '#fff', padding: '6px 12px', borderRadius: 6, display: 'inline-block' }}>
                        BP: <strong>{v.fieldVitals.bloodPressure}</strong> | Sugar: <strong>{v.fieldVitals.sugar} mg/dL</strong> | SpO2: <strong>{v.fieldVitals.oxygenSaturation}%</strong>
                      </div>
                    )}
                  </div>
                  <span style={{ padding: '4px 12px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a', fontSize: '0.8rem', fontWeight: 700 }}>
                    COMPLETED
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

        {/* Field Vitals Modal */}
        <AnimatePresence>
          {showVisitModal && (
            <div style={overlayStyle}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} style={{ ...modalStyle, maxWidth: 640 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: 0 }}>Log Field Visit & Vitals</h2>
                  <button onClick={() => setShowVisitModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                </div>
                <form onSubmit={handleLogVisit} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '75vh', overflowY: 'auto' }}>
                  <div>
                    <label style={labelStyle}>Select Patient *</label>
                    <select required value={selectedPatient?.id || ''} onChange={e => setSelectedPatient(patients.find(p => p.id === e.target.value))} style={inputStyle}>
                      <option value="">-- Choose Patient --</option>
                      {patients.filter(p => p.role === 'PATIENT').map(p => <option key={p.id} value={p.id}>{p.fullName} ({p.mobile || p.email})</option>)}
                    </select>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div>
                      <label style={labelStyle}>Village Name</label>
                      <input value={visitForm.villageName} onChange={e => setVisitForm({ ...visitForm, villageName: e.target.value })} style={inputStyle} placeholder="Village / Area" />
                    </div>
                    <div>
                      <label style={labelStyle}>Risk Level</label>
                      <select value={visitForm.riskLevel} onChange={e => setVisitForm({ ...visitForm, riskLevel: e.target.value })} style={inputStyle}>
                        <option value="LOW">Low Risk</option>
                        <option value="MODERATE">Moderate Risk</option>
                        <option value="HIGH">High Risk</option>
                        <option value="CRITICAL">Critical Risk</option>
                      </select>
                    </div>
                  </div>

                  <h4 style={{ margin: '10px 0 0', color: '#0057a0' }}>Field Vitals</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
                    <div><label style={labelStyle}>Blood Pressure</label><input value={visitForm.bloodPressure} onChange={e => setVisitForm({ ...visitForm, bloodPressure: e.target.value })} style={inputStyle} /></div>
                    <div><label style={labelStyle}>Pulse (bpm)</label><input type="number" value={visitForm.pulse} onChange={e => setVisitForm({ ...visitForm, pulse: e.target.value })} style={inputStyle} /></div>
                    <div><label style={labelStyle}>Sugar (mg/dL)</label><input type="number" value={visitForm.sugar} onChange={e => setVisitForm({ ...visitForm, sugar: e.target.value })} style={inputStyle} /></div>
                    <div><label style={labelStyle}>SpO2 (%)</label><input type="number" value={visitForm.oxygenSaturation} onChange={e => setVisitForm({ ...visitForm, oxygenSaturation: e.target.value })} style={inputStyle} /></div>
                    <div><label style={labelStyle}>Temp (°F)</label><input type="number" value={visitForm.temperature} onChange={e => setVisitForm({ ...visitForm, temperature: e.target.value })} style={inputStyle} /></div>
                    <div><label style={labelStyle}>Weight (kg)</label><input type="number" value={visitForm.weight} onChange={e => setVisitForm({ ...visitForm, weight: e.target.value })} style={inputStyle} /></div>
                  </div>

                  <div>
                    <label style={labelStyle}>Symptoms / Observations</label>
                    <input value={visitForm.symptoms} onChange={e => setVisitForm({ ...visitForm, symptoms: e.target.value })} style={inputStyle} placeholder="Fever, Cough, Dizziness" />
                  </div>
                  <div>
                    <label style={labelStyle}>Patient Advice / Education Notes</label>
                    <textarea value={visitForm.patientEducationNotes} onChange={e => setVisitForm({ ...visitForm, patientEducationNotes: e.target.value })} rows={2} style={{ ...inputStyle, resize: 'vertical' }} placeholder="Advice given to patient..." />
                  </div>

                  <button type="submit" style={{ padding: 12, borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: 10 }}>Save Visit & Vitals</button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e8f0fe', display: 'flex', alignItems: 'center', gap: 16 }}>
    <div style={{ width: 48, height: 48, borderRadius: 12, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
