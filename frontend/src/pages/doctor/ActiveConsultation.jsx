import React from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { styled } from '@mui/system';
import ActiveConsultationWizard from '../../components/doctor/ActiveConsultationWizard';
import MedicalAssistantModal from '../../components/ai/MedicalAssistantModal';

const PageContainer = styled('div')({
  maxWidth: '1000px',
  margin: '0 auto',
  padding: '40px 24px',
  minHeight: '100vh',
  backgroundColor: '#f8fafc'
});

const ActiveConsultation = () => {
  const { consultationId } = useParams();
  const location = useLocation();
  const patientId = location.state?.patientId;

  return (
    <PageContainer>
      <ActiveConsultationWizard 
        consultationId={consultationId} 
        patientId={patientId} 
      />
      <MedicalAssistantModal patientId={patientId} />
    </PageContainer>
  );
};

export default ActiveConsultation;
