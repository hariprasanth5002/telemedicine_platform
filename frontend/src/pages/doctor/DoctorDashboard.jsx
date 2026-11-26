import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search, User, Calendar, Activity, ChevronRight, Clock, CheckCircle,
  XCircle, AlertCircle, Stethoscope, Users, FileText, Bell, Plus
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';
import { getDoctorPendingRequests, updateConsultationRequestStatus, getDoctorConsultations } from '../../services/consultationService';
import MedicalAssistantModal from '../../components/ai/MedicalAssistantModal';

const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';

const StatCard = ({ icon: Icon, label, value, color, sub, onClick }) => (
  <div 
    onClick={onClick} 
    style={{ cursor: onClick ? 'pointer' : 'default', background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', border: '1px solid #e8f0fe', display: 'flex', alignItems: 'center', gap: 16, transition: 'transform 0.2s, box-shadow 0.2s' }}
    onMouseEnter={(e) => onClick && (e.currentTarget.style.transform = 'translateY(-2px)', e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)')}
    onMouseLeave={(e) => onClick && (e.currentTarget.style.transform = 'translateY(0)', e.currentTarget.style.boxShadow = '0 2px 10px rgba(0,0,0,0.06)')}
  >
    <div style={{ width: 52, height: 52, borderRadius: 14, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <Icon size={24} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#0f172a', lineHeight: 1 }}>{value}</div>
      <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>{label}</div>
      {sub && <div style={{ fontSize: '0.75rem', color: color, fontWeight: 600, marginTop: 2 }}>{sub}</div>}
    </div>
  </div>
);

const DoctorDashboard = () => {
  const [tab, setTab] = useState('patients');
  const [patients, setPatients] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState({});
  const navigate = useNavigate();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => { fetchAll(); }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchPatients(), 300);
    return () => clearTimeout(t);
  }, [query]);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [pRes, apptRes, cRes] = await Promise.allSettled([
        api.get(`/doctor/patients?query=${query}`),
        api.get('/appointments/doctor/my'),
        getDoctorConsultations(),
      ]);
      if (pRes.status === 'fulfilled') setPatients(pRes.value.data?.data || []);
      if (apptRes.status === 'fulfilled') setAppointments(apptRes.value?.data?.data || []);
      if (cRes.status === 'fulfilled') setConsultations(cRes.value?.data || []);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const fetchPatients = async () => {
    try {
      const res = await api.get(`/doctor/patients?query=${query}`);
      setPatients(res.data?.data || []);
    } catch (e) { console.error(e); }
  };

  const handleAppointmentAction = async (apptId, status) => {
    setActionLoading(p => ({ ...p, [apptId]: true }));
    try {
      await api.patch(`/appointments/${apptId}/status`, { status });
      setAppointments(prev => prev.map(a => a.id === apptId ? { ...a, status } : a));
    } catch (e) { console.error(e); }
    finally { setActionLoading(p => ({ ...p, [apptId]: false })); }
  };

  const pendingRequests = appointments.filter(a => a.status === 'REQUESTED');
  const todayAppointments = appointments.filter(a => {
    if (!a.scheduledDate) return false;
    const d = new Date(a.scheduledDate + 'T00:00:00');
    const today = new Date();
    return d.toDateString() === today.toDateString();
  });



  const tabStyle = (active) => ({
    padding: '10px 20px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.875rem',
    background: active ? '#0057a0' : 'transparent', color: active ? '#fff' : '#64748b', transition: 'all 0.2s',
    display: 'flex', alignItems: 'center', gap: 6,
  });

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>
            Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, Dr. {(localUser.fullName || '').replace(/^Dr\.\s*/i, '').split(' ')[0] || 'Doctor'}
          </h1>
          <p style={{ margin: 0, color: '#64748b' }}>Here's your workspace for today — {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginBottom: 28 }}>
          <StatCard icon={Users} label="Total Patients" value={patients.length} color="#0057a0" onClick={() => setTab('patients')} />
          <StatCard icon={AlertCircle} label="Pending Requests" value={pendingRequests.length} color="#d97706" sub={pendingRequests.length > 0 ? 'Needs attention' : 'All clear'} onClick={() => navigate('/doctor/appointments')} />
          <StatCard icon={Calendar} label="Today's Appointments" value={todayAppointments.length} color="#7c3aed" onClick={() => navigate('/doctor/schedule')} />
          <StatCard icon={Stethoscope} label="Total Consultations" value={consultations.length} color="#16a34a" onClick={() => setTab('history')} />
        </div>

        {/* Quick navigation to new appointment pages */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <button onClick={() => navigate('/doctor/appointments')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 12, border: '1.5px solid #0057a020', background: '#e8f4fd', color: '#0057a0', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>
            <Bell size={15} /> Appointment Requests
            {pendingRequests.length > 0 && (
              <span style={{ background: '#0057a0', color: '#fff', borderRadius: 20, padding: '1px 8px', fontSize: '0.75rem', fontWeight: 700 }}>
                {pendingRequests.length}
              </span>
            )}
          </button>
          <button onClick={() => navigate('/doctor/schedule')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 20px', borderRadius: 12, border: '1.5px solid #7c3aed20', background: '#f5f3ff', color: '#7c3aed', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>
            <Calendar size={15} /> My Schedule
          </button>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 12, padding: 4, marginBottom: 24, width: 'fit-content' }}>
          <button style={tabStyle(tab === 'patients')} onClick={() => setTab('patients')}>
            <Users size={15} /> Patients
          </button>
          <button style={tabStyle(tab === 'requests')} onClick={() => setTab('requests')}>
            <Bell size={15} /> Pending Requests
            {pendingRequests.length > 0 && (
              <span style={{ background: tab === 'requests' ? '#ffffff40' : '#dc262620', color: tab === 'requests' ? '#fff' : '#dc2626', borderRadius: 20, padding: '1px 7px', fontSize: '0.75rem', fontWeight: 700 }}>
                {pendingRequests.length}
              </span>
            )}
          </button>
          <button style={tabStyle(tab === 'today')} onClick={() => setTab('today')}>
            <Calendar size={15} /> Today's Schedule
          </button>
          <button style={tabStyle(tab === 'history')} onClick={() => setTab('history')}>
            <FileText size={15} /> Consultation History
          </button>
        </div>

        <AnimatePresence mode="wait">
          {/* PATIENTS TAB */}
          {tab === 'patients' && (
            <motion.div key="patients" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div style={{ position: 'relative', marginBottom: 20 }}>
                <Search size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  placeholder="Search patients by name, Patient ID, email, or mobile..."
                  style={{ width: '100%', padding: '14px 16px 14px 46px', borderRadius: 12, border: '1.5px solid #e2e8f0', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.04)' }}
                />
              </div>

              {loading ? (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                  {[1,2,3,4,5,6].map(i => <div key={i} style={{ height: 140, borderRadius: 16, background: '#f0f0f0' }} />)}
                </div>
              ) : patients.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16 }}>
                  <Users size={48} color="#c5d5e8" style={{ marginBottom: 16 }} />
                  <h3 style={{ color: '#64748b', margin: '0 0 8px' }}>No patients found</h3>
                  <p style={{ color: '#94a3b8' }}>Try a different search term.</p>
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                  {patients.map((patient, i) => (
                    <motion.div key={patient.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                      onClick={() => navigate(`/doctor/patient/${patient.id}`)}
                      style={{ background: '#fff', borderRadius: 16, padding: '20px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', border: '1px solid #e8f0fe', cursor: 'pointer', transition: 'all 0.2s' }}
                      whileHover={{ y: -3, boxShadow: '0 8px 24px rgba(0,87,160,0.12)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 14 }}>
                        <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '1.2rem', flexShrink: 0 }}>
                          {patient.fullName?.charAt(0) || 'P'}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{patient.fullName}</div>
                          <div style={{ fontSize: '0.78rem', color: '#0057a0', fontWeight: 600, fontFamily: 'monospace', letterSpacing: '0.5px', marginBottom: 2 }}>
                            {patient.patientId || '—'}
                          </div>
                          <div style={{ fontSize: '0.82rem', color: '#64748b' }}>{patient.mobile || patient.email}</div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8, marginBottom: 14, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.78rem', padding: '3px 10px', background: '#f1f5f9', borderRadius: 20, color: '#475569' }}>Patient</span>
                        {patient.roleSpecificDetails?.bloodGroup && (
                          <span style={{ fontSize: '0.78rem', padding: '3px 10px', background: '#fef2f2', borderRadius: 20, color: '#dc2626', fontWeight: 600 }}>
                            {patient.roleSpecificDetails.bloodGroup}
                          </span>
                        )}
                      </div>
                      <button style={{ width: '100%', padding: '9px', background: '#e8f4fd', color: '#0057a0', border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: '0.875rem' }}>
                        Open Workspace <ChevronRight size={15} />
                      </button>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* PENDING REQUESTS TAB */}
          {tab === 'requests' && (
            <motion.div key="requests" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {pendingRequests.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16 }}>
                  <CheckCircle size={48} color="#16a34a" style={{ marginBottom: 16 }} />
                  <h3 style={{ color: '#64748b', margin: '0 0 8px' }}>All caught up!</h3>
                  <p style={{ color: '#94a3b8' }}>No pending consultation requests.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {pendingRequests.map((req, i) => (
                    <motion.div key={req.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                      style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.06)', border: '1px solid #fde68a' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                          <div style={{ width: 44, height: 44, borderRadius: 12, background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                            <AlertCircle size={22} color="#d97706" />
                          </div>
                          <div>
                            <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{req.chiefComplaint || 'Consultation Request'}</div>
                            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: '#64748b' }}>
                              <span>Type: {(req.meetingType || 'IN_CLINIC').replace('_', ' ')}</span>
                              {req.appointmentDate && <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {fmt(req.appointmentDate)} {req.timeSlot}</span>}
                            </div>
                            <div style={{ marginTop: 4, fontSize: '0.78rem', color: '#94a3b8' }}>Requested: {fmt(req.createdAt)}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                          <button
                            onClick={() => navigate(`/doctor/patient/${req.patientId}`)}
                            style={{ padding: '8px 14px', borderRadius: 10, border: '1.5px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer', fontSize: '0.82rem' }}>
                            View Patient
                          </button>
                          <button
                            disabled={actionLoading[req.id]}
                            onClick={() => handleAppointmentAction(req.id, 'CANCELLED')}
                            style={{ padding: '8px 14px', borderRadius: 10, border: '1.5px solid #fca5a5', background: '#fef2f2', color: '#dc2626', fontWeight: 600, cursor: 'pointer', fontSize: '0.82rem' }}>
                            <XCircle size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />Decline
                          </button>
                          <button
                            disabled={actionLoading[req.id]}
                            onClick={() => handleAppointmentAction(req.id, 'ACCEPTED')}
                            style={{ padding: '8px 14px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '0.82rem' }}>
                            <CheckCircle size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} />Accept
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {/* TODAY'S SCHEDULE TAB */}
          {tab === 'today' && (
            <motion.div key="today" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {todayAppointments.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16 }}>
                  <Calendar size={48} color="#c5d5e8" style={{ marginBottom: 16 }} />
                  <h3 style={{ color: '#64748b', margin: '0 0 8px' }}>No appointments today</h3>
                  <p style={{ color: '#94a3b8' }}>Enjoy your free time!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {todayAppointments.map((appt, i) => {
                    const statusColors = {
                      PENDING: { bg: '#fef3c7', text: '#d97706' },
                      ACCEPTED: { bg: '#e0e7ff', text: '#4338ca' },
                      ACTIVE: { bg: '#dcfce7', text: '#16a34a' },
                      COMPLETED: { bg: '#f1f5f9', text: '#64748b' },
                      CANCELLED: { bg: '#fee2e2', text: '#dc2626' }
                    };
                    const badge = statusColors[appt.status] || statusColors.PENDING;

                    return (
                      <motion.div key={appt.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                        style={{ background: '#fff', borderRadius: 14, padding: '16px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: '1px solid #e8f0fe', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                          <div style={{ width: 44, height: 44, borderRadius: 12, background: badge.bg, color: badge.text, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <Clock size={20} />
                          </div>
                          <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                              <span style={{ fontWeight: 700, color: '#0f172a' }}>{appt.timeSlot || 'Any time'}</span>
                              <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: 12, background: badge.bg, color: badge.text, fontWeight: 700 }}>
                                {appt.status}
                              </span>
                            </div>
                            <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{appt.chiefComplaint || 'Consultation'} • {appt.meetingType?.replace('_', ' ')}</div>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 8 }}>
                          {appt.status === 'ACCEPTED' && (
                            <button
                              disabled={actionLoading[appt.id]}
                              onClick={() => handleAppointmentAction(appt.id, 'ACTIVE')}
                              style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '0.8rem' }}>
                              Start
                            </button>
                          )}
                          {appt.status === 'ACTIVE' && (
                            <button
                              disabled={actionLoading[appt.id]}
                              onClick={() => handleAppointmentAction(appt.id, 'COMPLETED')}
                              style={{ padding: '6px 12px', borderRadius: 8, border: 'none', background: '#4338ca', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '0.8rem' }}>
                              Complete
                            </button>
                          )}
                          <button
                            onClick={() => navigate(`/doctor/patient/${appt.patientId}`)}
                            style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid #e2e8f0', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                            Workspace <ChevronRight size={14} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* CONSULTATION HISTORY TAB */}
          {tab === 'history' && (
            <motion.div key="history" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              {consultations.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16 }}>
                  <FileText size={48} color="#c5d5e8" style={{ marginBottom: 16 }} />
                  <h3 style={{ color: '#64748b', margin: '0 0 8px' }}>No consultations yet</h3>
                  <p style={{ color: '#94a3b8' }}>Consultations you create will appear here.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {consultations.map((c, i) => (
                    <motion.div key={c.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.03 }}
                      onClick={() => navigate(`/doctor/patient/${c.patientId}`)}
                      style={{ background: '#fff', borderRadius: 14, padding: '16px 20px', boxShadow: '0 2px 8px rgba(0,0,0,0.05)', border: '1px solid #e8f0fe', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center', transition: 'all 0.2s' }}>
                      <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                        <div style={{ width: 40, height: 40, borderRadius: 10, background: '#e8f4fd', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Stethoscope size={18} color="#0057a0" />
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 2 }}>{c.primaryDiagnosis || 'Consultation'}</div>
                          <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                            {fmt(c.consultationDate || c.createdAt)}
                            {c.severity && <span style={{ marginLeft: 10, padding: '2px 8px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 600,
                              background: c.severity === 'SEVERE' ? '#fef2f2' : c.severity === 'MODERATE' ? '#fef3c7' : '#f0fdf4',
                              color: c.severity === 'SEVERE' ? '#dc2626' : c.severity === 'MODERATE' ? '#d97706' : '#16a34a' }}>
                              {c.severity}
                            </span>}
                          </div>
                        </div>
                      </div>
                      <ChevronRight size={18} color="#cbd5e1" />
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
        <MedicalAssistantModal />
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
