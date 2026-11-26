import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Clock, Stethoscope, CheckCircle, XCircle, AlertCircle,
  Plus, Activity, Pill, FileText, ChevronRight, User, Thermometer
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getMyConsultationRequests, getMyConsultations } from '../../services/consultationService';
import { getPatientPrescriptions } from '../../services/prescriptionService';
import { getPatientAppointments } from '../../services/appointmentService';
import { useNavigate } from 'react-router-dom';

const STATUS = {
  PENDING:   { label: 'Pending Review', color: '#d97706', bg: '#fef3c7', icon: <AlertCircle size={13}/> },
  ACCEPTED:  { label: 'Accepted',       color: '#16a34a', bg: '#f0fdf4', icon: <CheckCircle size={13}/> },
  REJECTED:  { label: 'Declined',       color: '#dc2626', bg: '#fef2f2', icon: <XCircle size={13}/> },
  COMPLETED: { label: 'Completed',      color: '#0057a0', bg: '#e8f4fd', icon: <CheckCircle size={13}/> },
  SCHEDULED: { label: 'Scheduled',      color: '#7c3aed', bg: '#f5f3ff', icon: <Clock size={13}/> },
};

const fmt = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'N/A';

const PatientConsultations = () => {
  const [tab, setTab] = useState('history');
  const [requests, setRequests] = useState([]);
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [pendingAppointments, setPendingAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const navigate = useNavigate();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => { fetchAll(); }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [reqRes, consultRes, prescRes, apptRes] = await Promise.allSettled([
        getMyConsultationRequests(),
        getMyConsultations(),
        getPatientPrescriptions(localUser.id || localUser.userId),
        getPatientAppointments(),
      ]);
      if (reqRes.status === 'fulfilled') setRequests(reqRes.value?.data || []);
      if (consultRes.status === 'fulfilled') setConsultations(consultRes.value?.data || []);
      if (prescRes.status === 'fulfilled') setPrescriptions(prescRes.value?.data || []);
      if (apptRes.status === 'fulfilled') {
        const appts = apptRes.value?.data || [];
        setPendingAppointments(appts.filter(a => a.status === 'PENDING_PATIENT_CONFIRMATION'));
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const getPrescriptionForConsult = (consultId) => prescriptions.find(p => p.consultationId === consultId);

  const tabStyle = (active) => ({
    padding: '10px 24px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
    background: active ? '#0057a0' : 'transparent', color: active ? '#fff' : '#64748b', transition: 'all 0.2s',
  });

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>My Consultations</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Track your consultation history and booking requests.</p>
          </div>
          <button onClick={() => navigate('/patient/doctors')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            <Plus size={16} /> Book New
          </button>
        </div>

        {/* Pending appointment confirmation banner */}
        {pendingAppointments.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
            onClick={() => navigate('/patient/appointments')}
            style={{ background: '#fef3c7', border: '1px solid #fcd34d', borderRadius: 14, padding: '14px 20px', marginBottom: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer', gap: 12 }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <AlertCircle size={20} color="#d97706" />
              <span style={{ color: '#92400e', fontWeight: 600, fontSize: '0.9rem' }}>
                {pendingAppointments.length} appointment{pendingAppointments.length > 1 ? 's' : ''} waiting for your confirmation
              </span>
            </div>
            <span style={{ color: '#d97706', fontWeight: 700, fontSize: '0.875rem', whiteSpace: 'nowrap' }}>View &rarr;</span>
          </motion.div>
        )}

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', borderRadius: 12, padding: 4, marginBottom: 24, width: 'fit-content' }}>
          <button style={tabStyle(tab === 'history')} onClick={() => setTab('history')}>
            Consultation History {consultations.length > 0 && <span style={{ marginLeft: 6, background: '#0057a020', color: '#0057a0', borderRadius: 20, padding: '1px 8px', fontSize: '0.78rem' }}>{consultations.length}</span>}
          </button>
          <button style={tabStyle(tab === 'requests')} onClick={() => setTab('requests')}>
            Booking Requests {requests.length > 0 && <span style={{ marginLeft: 6, background: tab === 'requests' ? '#ffffff30' : '#0057a020', color: tab === 'requests' ? '#fff' : '#0057a0', borderRadius: 20, padding: '1px 8px', fontSize: '0.78rem' }}>{requests.length}</span>}
          </button>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[1,2,3].map(i => <div key={i} style={{ height: 100, borderRadius: 14, background: '#f0f0f0' }} />)}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 24 }}>
            {/* List */}
            <div style={{ flex: 1 }}>
              <AnimatePresence mode="wait">
                {tab === 'history' && (
                  <motion.div key="history" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {consultations.length === 0 ? (
                      <EmptyState icon={<Stethoscope size={48} color="#c5d5e8" />} title="No consultations yet" sub="Your doctor's consultation notes will appear here." action={() => navigate('/patient/doctors')} actionLabel="Find a Doctor" />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {consultations.map((c, i) => {
                          const st = STATUS[c.status] || STATUS.COMPLETED;
                          const presc = getPrescriptionForConsult(c.id);
                          return (
                            <motion.div key={c.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                              onClick={() => setSelected(selected?.id === c.id ? null : c)}
                              style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', border: selected?.id === c.id ? '2px solid #0057a0' : '1px solid #e8f0fe', cursor: 'pointer', transition: 'all 0.2s' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                                  <div style={{ width: 42, height: 42, borderRadius: 12, background: '#e8f4fd', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <Stethoscope size={20} color="#0057a0" />
                                  </div>
                                  <div>
                                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                                      {c.primaryDiagnosis || 'Consultation'}
                                    </div>
                                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: '#64748b' }}>
                                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {fmt(c.consultationDate || c.createdAt)}</span>
                                      {c.symptoms?.length > 0 && <span>Symptoms: {c.symptoms.slice(0,3).join(', ')}</span>}
                                      {presc && <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#7c3aed' }}><Pill size={12} /> Prescription attached</span>}
                                    </div>
                                  </div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 10px', borderRadius: 20, background: st.bg, color: st.color, fontSize: '0.78rem', fontWeight: 700 }}>
                                    {st.icon} {st.label}
                                  </span>
                                  <ChevronRight size={16} color={selected?.id === c.id ? '#0057a0' : '#cbd5e1'} style={{ transform: selected?.id === c.id ? 'rotate(90deg)' : 'none', transition: 'transform 0.2s' }} />
                                </div>
                              </div>

                              {/* Expanded Detail */}
                              <AnimatePresence>
                                {selected?.id === c.id && (
                                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                                    <div style={{ marginTop: 16, paddingTop: 16, borderTop: '1px solid #f1f5f9', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
                                      {c.bloodPressure && <InfoChip label="Blood Pressure" value={`${c.bloodPressure} mmHg`} />}
                                      {c.pulse && <InfoChip label="Pulse" value={`${c.pulse} bpm`} />}
                                      {c.temperature && <InfoChip label="Temperature" value={`${c.temperature}°C`} />}
                                      {c.oxygenSaturation && <InfoChip label="SpO2" value={`${c.oxygenSaturation}%`} />}
                                      {c.secondaryDiagnosis && <InfoChip label="Secondary Diagnosis" value={c.secondaryDiagnosis} />}
                                      {c.severity && <InfoChip label="Severity" value={c.severity} />}
                                    </div>
                                    {c.observations && (
                                      <div style={{ marginTop: 12, background: '#f8fafc', borderRadius: 10, padding: '12px 14px' }}>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: 4 }}>OBSERVATIONS</div>
                                        <p style={{ margin: 0, color: '#475569', fontSize: '0.9rem', lineHeight: 1.6 }}>{c.observations}</p>
                                      </div>
                                    )}
                                    {c.doctorNotes && (
                                      <div style={{ marginTop: 10, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, padding: '12px 14px' }}>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#0369a1', marginBottom: 4 }}>DOCTOR NOTES</div>
                                        <p style={{ margin: 0, color: '#0c4a6e', fontSize: '0.9rem', lineHeight: 1.6 }}>{c.doctorNotes}</p>
                                      </div>
                                    )}
                                    {c.labTests?.length > 0 && (
                                      <div style={{ marginTop: 10 }}>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748b', marginBottom: 6 }}>LAB TESTS ORDERED</div>
                                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                                          {c.labTests.map((t, i) => <span key={i} style={{ padding: '3px 10px', background: '#f1f5f9', borderRadius: 20, fontSize: '0.82rem', color: '#475569' }}>{t}</span>)}
                                        </div>
                                      </div>
                                    )}
                                    {c.followUpDate && (
                                      <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8, background: '#fef3c7', borderRadius: 10, padding: '10px 14px', color: '#92400e', fontWeight: 600, fontSize: '0.875rem' }}>
                                        <Calendar size={14} /> Follow-up: {fmt(c.followUpDate)}
                                        {c.followUpRemarks && <span style={{ fontWeight: 400, color: '#78350f' }}>— {c.followUpRemarks}</span>}
                                      </div>
                                    )}
                                    {presc && (
                                      <div style={{ marginTop: 12, background: '#f5f3ff', border: '1px solid #ddd6fe', borderRadius: 10, padding: '12px 14px' }}>
                                        <div style={{ fontSize: '0.75rem', fontWeight: 600, color: '#7c3aed', marginBottom: 8 }}>PRESCRIPTION</div>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                          {presc.medicines?.map((m, i) => (
                                            <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', borderRadius: 8, padding: '8px 12px', fontSize: '0.875rem' }}>
                                              <span style={{ fontWeight: 600, color: '#0f172a' }}>{m.name} {m.strength}</span>
                                              <span style={{ color: '#64748b' }}>
                                                {[m.morning && 'M', m.afternoon && 'A', m.night && 'N'].filter(Boolean).join('-')} · {m.durationDays}d
                                              </span>
                                            </div>
                                          ))}
                                        </div>
                                      </div>
                                    )}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}

                {tab === 'requests' && (
                  <motion.div key="requests" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                    {requests.length === 0 ? (
                      <EmptyState icon={<Calendar size={48} color="#c5d5e8" />} title="No booking requests" sub="Book a consultation with a verified doctor." action={() => navigate('/patient/doctors')} actionLabel="Find a Doctor" />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {requests.map((req, i) => {
                          const st = STATUS[req.status] || STATUS.PENDING;
                          return (
                            <motion.div key={req.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                              style={{ background: '#fff', borderRadius: 14, padding: '18px 20px', boxShadow: '0 2px 10px rgba(0,0,0,0.05)', border: '1px solid #e8f0fe', display: 'flex', gap: 14, alignItems: 'flex-start' }}>
                              <div style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: st.color, flexShrink: 0 }} />
                              <div style={{ flex: 1 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                                  <div>
                                    <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>{req.chiefComplaint || 'Consultation Request'}</div>
                                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.82rem', color: '#64748b' }}>
                                      <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Calendar size={12} /> {req.preferredDate || 'Date TBD'}</span>
                                      <span>Type: {(req.requestType || 'IN_CLINIC').replace('_', ' ')}</span>
                                      {req.symptoms?.length > 0 && <span>Symptoms: {req.symptoms.slice(0,3).join(', ')}</span>}
                                    </div>
                                  </div>
                                  <span style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 20, background: st.bg, color: st.color, fontSize: '0.78rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                                    {st.icon} {st.label}
                                  </span>
                                </div>
                                <div style={{ marginTop: 8, fontSize: '0.78rem', color: '#94a3b8' }}>
                                  Requested on {fmt(req.createdAt)}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

const InfoChip = ({ label, value }) => (
  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px' }}>
    <div style={{ fontSize: '0.72rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 2 }}>{label}</div>
    <div style={{ fontWeight: 700, color: '#0f172a', fontSize: '0.9rem' }}>{value}</div>
  </div>
);

const EmptyState = ({ icon, title, sub, action, actionLabel }) => (
  <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
    <div style={{ marginBottom: 16 }}>{icon}</div>
    <h3 style={{ color: '#64748b', fontWeight: 600, margin: '0 0 8px' }}>{title}</h3>
    <p style={{ color: '#94a3b8', marginBottom: 24 }}>{sub}</p>
    {action && <button onClick={action} style={{ padding: '11px 28px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>{actionLabel}</button>}
  </div>
);

export default PatientConsultations;
