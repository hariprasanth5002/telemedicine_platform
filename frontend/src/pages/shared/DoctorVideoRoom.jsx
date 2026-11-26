import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import VideoConsultation from '../../components/video/VideoConsultation';
import PatientWorkspacePanel from '../../components/doctor/PatientWorkspacePanel';
import ActiveConsultationWizard from '../../components/doctor/ActiveConsultationWizard';
import { getAppointmentById, startAppointment, completeAppointment } from '../../services/appointmentService';
import { createConsultation } from '../../services/consultationService';
import api from '../../services/api';
import { User, Stethoscope, CheckCircle, Loader } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const DoctorVideoRoom = ({ roomName, appointmentId, token, serverUrl }) => {
  const navigate = useNavigate();

  const [appointment, setAppointment] = useState(null);
  const [patientId, setPatientId] = useState(null);
  const [activeTab, setActiveTab] = useState('workspace');
  const [consultationId, setConsultationId] = useState(null);
  const [completing, setCompleting] = useState(false);
  const [completed, setCompleted] = useState(false); // Show success overlay

  useEffect(() => {
    const fetchData = async () => {
      try {
        const apptRes = await getAppointmentById(appointmentId);
        if (apptRes.data) {
          setAppointment(apptRes.data);
          setPatientId(apptRes.data.patientId);

          // If appointment is still CONFIRMED, mark it ONGOING automatically as Doctor has joined
          if (apptRes.data.status === 'CONFIRMED') {
            try {
              await startAppointment(appointmentId);
            } catch (e) {
              console.warn('Auto-start appointment notice:', e);
            }
          }

          // Fetch any in-progress consultation already linked to this appointment
          try {
            const consultRes = await api.get(`/consultations/patient/${apptRes.data.patientId}`);
            const existing = (consultRes.data?.data || []).find(
              c => c.appointmentId === appointmentId && c.status !== 'COMPLETED'
            );
            if (existing) setConsultationId(existing.id);
          } catch (e) {
            console.warn('Could not fetch existing consultations.');
          }
        }
      } catch (err) {
        console.error('Failed to load appointment details', err);
      }
    };
    fetchData();
  }, [appointmentId]);

  const handleStartConsultation = async () => {
    if (!consultationId && patientId) {
      try {
        const newConsultation = await createConsultation(patientId, {
          appointmentId: appointmentId,
          status: 'IN_PROGRESS'
        });
        setConsultationId(newConsultation.id);

        // Start the appointment (CONFIRMED → ONGOING) if not already
        if (appointment?.status === 'CONFIRMED') {
          try { await startAppointment(appointmentId); } catch (_) {}
        }
      } catch (e) {
        console.error('Failed to create consultation', e);
        alert('Failed to initialize consultation workflow. Please try again.');
        return;
      }
    }
    setActiveTab('consultation');
  };

  /**
   * Called by ActiveConsultationWizard when doctor clicks "Complete & End Consultation".
   * The wizard has already saved the consultation data and prescription.
   * We just need to mark the appointment COMPLETED and show the success screen.
   */
  const handleConsultationComplete = async () => {
    setCompleting(true);
    try {
      await completeAppointment(appointmentId);
      setCompleted(true);
      // Auto-redirect after 4 seconds
      setTimeout(() => navigate('/doctor/dashboard'), 4000);
    } catch (err) {
      console.error(err);
      // If already completed that's fine — still show success
      if (err.response?.status === 400 || err.response?.data?.message?.includes('completed')) {
        setCompleted(true);
        setTimeout(() => navigate('/doctor/dashboard'), 4000);
      } else {
        alert('Consultation data saved, but failed to update appointment status: ' + (err.response?.data?.message || err.message));
        setCompleting(false);
      }
    }
  };

  const tabStyle = (isActive) => ({
    flex: 1, padding: '16px', background: isActive ? '#fff' : '#f8fafc',
    borderBottom: isActive ? '3px solid #0369a1' : '1px solid #e2e8f0',
    color: isActive ? '#0369a1' : '#64748b', fontWeight: 600,
    cursor: 'pointer', textAlign: 'center', transition: 'all 0.2s', border: 'none',
    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
    fontSize: '0.95rem'
  });

  return (
    <div style={{ display: 'flex', height: '100vh', background: '#0f172a', overflow: 'hidden', position: 'relative' }}>

      {/* ── COMPLETION OVERLAY ── */}
      <AnimatePresence>
        {completed && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            style={{
              position: 'absolute', inset: 0, zIndex: 100,
              background: 'rgba(15, 23, 42, 0.92)',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              textAlign: 'center', padding: 32
            }}
          >
            <motion.div initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
              <div style={{ background: '#dcfce7', borderRadius: '50%', padding: 28, marginBottom: 24, display: 'inline-flex' }}>
                <CheckCircle size={64} color="#16a34a" />
              </div>
            </motion.div>
            <h2 style={{ color: '#f8fafc', margin: '0 0 12px', fontSize: '2rem' }}>Consultation Complete</h2>
            <p style={{ color: '#94a3b8', maxWidth: 380, lineHeight: 1.7, marginBottom: 28 }}>
              The consultation record, diagnosis, and prescription have been saved. The appointment has been marked as <strong style={{ color: '#4ade80' }}>COMPLETED</strong>. The video room is now closed.
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#64748b', fontSize: '0.9rem' }}>
              <Loader size={16} style={{ animation: 'spin 1s linear infinite' }} />
              Redirecting to dashboard...
            </div>
            <button
              onClick={() => navigate('/doctor/dashboard')}
              style={{ marginTop: 24, padding: '12px 28px', borderRadius: 10, background: '#0057a0', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem' }}
            >
              Go to Dashboard Now
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── LEFT: VIDEO ── */}
      <div style={{ flex: 1, padding: 16, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div style={{ flex: 1, borderRadius: 16, overflow: 'hidden', boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>
          <VideoConsultation
            token={token}
            serverUrl={serverUrl}
            height="100%"
            onReadyToClose={() => navigate('/doctor/dashboard')}
          />
        </div>
      </div>

      {/* ── RIGHT: CLINICAL PANEL ── */}
      <div style={{ width: 580, background: '#fff', display: 'flex', flexDirection: 'column', borderLeft: '1px solid #e2e8f0', zIndex: 10, minWidth: 0 }}>

        {/* Master Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid #e2e8f0', background: '#f8fafc', flexShrink: 0 }}>
          <button style={tabStyle(activeTab === 'workspace')} onClick={() => setActiveTab('workspace')}>
            <User size={16} /> Patient Workspace
          </button>
          <button style={tabStyle(activeTab === 'consultation')} onClick={handleStartConsultation}>
            <Stethoscope size={16} /> Active Consultation
            {consultationId && (
              <span style={{ background: '#dcfce7', color: '#16a34a', fontSize: '0.7rem', padding: '2px 7px', borderRadius: 12, fontWeight: 700, marginLeft: 4 }}>
                OPEN
              </span>
            )}
          </button>
        </div>

        {/* Tab Content */}
        <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
          <AnimatePresence mode="wait">
            {activeTab === 'workspace' && patientId && (
              <motion.div
                key="workspace"
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}
                style={{ position: 'absolute', inset: 0, overflow: 'auto' }}
              >
                <PatientWorkspacePanel patientId={patientId} />
              </motion.div>
            )}

            {activeTab === 'consultation' && patientId && consultationId && (
              <motion.div
                key="consultation"
                initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
                style={{ position: 'absolute', inset: 0 }}
              >
                <ActiveConsultationWizard
                  patientId={patientId}
                  consultationId={consultationId}
                  onComplete={handleConsultationComplete}
                />
              </motion.div>
            )}

            {activeTab === 'consultation' && (!patientId || !consultationId) && (
              <motion.div
                key="loading"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12, color: '#64748b' }}
              >
                <Loader size={32} style={{ animation: 'spin 1s linear infinite' }} color="#0057a0" />
                <span>Initializing consultation...</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

      </div>

      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default DoctorVideoRoom;
