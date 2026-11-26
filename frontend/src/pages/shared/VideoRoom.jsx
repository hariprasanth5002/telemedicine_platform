import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import DoctorVideoRoom from './DoctorVideoRoom';
import PatientVideoRoom from './PatientVideoRoom';
import { getVideoToken } from '../../services/videoService';
import { Loader2, Clock, Video } from 'lucide-react';

const VideoRoom = () => {
  const { roomName: appointmentId } = useParams();
  const navigate = useNavigate();
  const [videoConfig, setVideoConfig] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isWaitingForDoctor, setIsWaitingForDoctor] = useState(false);

  useEffect(() => {
    if (!appointmentId) {
      setError("Invalid Appointment ID");
      setLoading(false);
      return;
    }

    let intervalId = null;

    const fetchToken = async () => {
      try {
        const data = await getVideoToken(appointmentId);
        if (data && data.token && data.serverUrl) {
          setVideoConfig(data);
          setError(null);
          setIsWaitingForDoctor(false);
          if (intervalId) clearInterval(intervalId);
        } else {
          setError("Failed to generate video session token.");
        }
      } catch (err) {
        const msg = err.response?.data?.message || err.message || "Failed to load room.";
        setError(msg);

        // Check if waiting for doctor
        if (msg.toLowerCase().includes("doctor has not started")) {
          setIsWaitingForDoctor(true);
        }
      } finally {
        setLoading(false);
      }
    };

    fetchToken();

    // Auto-retry polling every 3 seconds if waiting for doctor
    intervalId = setInterval(fetchToken, 3000);

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [appointmentId]);

  if (loading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0f172a', color: '#f8fafc', gap: 16 }}>
        <Loader2 size={36} style={{ animation: 'spin 1s linear infinite', color: '#38bdf8' }} />
        <h2 style={{ fontSize: '1.25rem', fontWeight: 600 }}>Connecting to Secure Consultation...</h2>
        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  // Patient waiting room overlay
  if (isWaitingForDoctor) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0f172a', color: '#f8fafc', textAlign: 'center', padding: 24 }}>
        <div style={{ width: 80, height: 80, borderRadius: '50%', background: 'rgba(56, 189, 248, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20, border: '2px solid rgba(56, 189, 248, 0.3)' }}>
          <Clock size={40} color="#38bdf8" />
        </div>
        <h2 style={{ fontSize: '1.6rem', fontWeight: 700, margin: '0 0 10px', color: '#f8fafc' }}>Waiting for Doctor to Join</h2>
        <p style={{ color: '#94a3b8', maxWidth: 460, lineHeight: 1.6, margin: '0 0 24px', fontSize: '0.95rem' }}>
          Your doctor has not started the consultation yet. Please stay on this screen — you will be connected automatically as soon as the doctor enters the room.
        </p>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#1e293b', padding: '12px 20px', borderRadius: 12, border: '1px solid #334155', color: '#38bdf8', fontSize: '0.875rem', fontWeight: 600, marginBottom: 28 }}>
          <Loader2 size={18} style={{ animation: 'spin 1.5s linear infinite' }} />
          <span>Auto-connecting when doctor arrives...</span>
        </div>

        <button 
          onClick={() => navigate(-1)}
          style={{ padding: '10px 20px', borderRadius: 8, background: 'transparent', color: '#94a3b8', border: '1px solid #475569', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem' }}
        >
          Leave Waiting Room
        </button>

        <style>{`@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }`}</style>
      </div>
    );
  }

  if (error || !videoConfig) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', height: '100vh', background: '#0f172a', color: '#ef4444', textAlign: 'center', padding: 20 }}>
        <h2 style={{ marginBottom: 12 }}>Access Denied</h2>
        <p style={{ color: '#94a3b8', maxWidth: 400, lineHeight: 1.5 }}>{error}</p>
        <button 
          onClick={() => navigate(-1)}
          style={{ marginTop: 24, padding: '10px 20px', borderRadius: 8, background: '#0057a0', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 600 }}
        >
          Go Back
        </button>
      </div>
    );
  }

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const role = localUser.role || localUser.data?.role || localStorage.getItem('userRole');

  if (role === 'DOCTOR') {
    return (
      <DoctorVideoRoom 
        roomName={videoConfig.roomName} 
        token={videoConfig.token} 
        serverUrl={videoConfig.serverUrl} 
        appointmentId={appointmentId} 
      />
    );
  }

  // Patient / Health Worker
  return (
    <PatientVideoRoom 
      roomName={videoConfig.roomName} 
      token={videoConfig.token} 
      serverUrl={videoConfig.serverUrl} 
    />
  );
};

export default VideoRoom;
