import React from 'react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import MedicalAssistantChat from '../../components/ai/MedicalAssistantChat';

const PatientAiAssistant = () => {
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: '1000px', margin: '0 auto', padding: '32px 24px', height: 'calc(100vh - 120px)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ marginBottom: '20px' }}>
          <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '1.8rem', fontWeight: 800 }}>
            AI Medical Assistant
          </h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Ask questions about symptoms, medications, nutrition, mental health, and wellness. Powered by Groq AI.
          </p>
        </div>

        <div style={{ flex: 1, minHeight: 0 }}>
          <MedicalAssistantChat fullHeight={true} />
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientAiAssistant;
