import React from 'react';
import { useNavigate } from 'react-router-dom';
import VideoConsultation from '../../components/video/VideoConsultation';
import { PhoneOff } from 'lucide-react';

const PatientVideoRoom = ({ roomName, token, serverUrl }) => {
  const navigate = useNavigate();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', background: '#0f172a' }}>
      {/* Header */}
      <div style={{ 
        height: 60, padding: '0 24px', display: 'flex', justifyContent: 'space-between', 
        alignItems: 'center', background: '#1e293b', borderBottom: '1px solid #334155' 
      }}>
        <div style={{ color: '#f8fafc', fontWeight: 600, fontSize: '1.1rem' }}>
          Video Consultation
        </div>
        <button 
          onClick={() => navigate('/patient/dashboard')}
          style={{ 
            display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', 
            borderRadius: 8, background: '#ef4444', color: '#fff', border: 'none', 
            fontWeight: 600, cursor: 'pointer' 
          }}
        >
          <PhoneOff size={16} /> Leave
        </button>
      </div>

      {/* Video Area */}
      <div style={{ flex: 1, padding: 20 }}>
        <VideoConsultation 
          token={token}
          serverUrl={serverUrl}
          height="100%"
          onReadyToClose={() => navigate('/patient/dashboard')}
        />
      </div>
    </div>
  );
};

export default PatientVideoRoom;
