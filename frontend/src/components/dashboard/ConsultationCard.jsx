import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';
import { Stethoscope, Calendar, MapPin, FileText, Pill, Activity } from 'lucide-react';
import EmptyState from '../common/EmptyState';
import { CardSkeleton } from '../common/LoadingSkeleton';

const CardContainer = styled(motion.div)({
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.lg,
  boxShadow: theme.shadows.md,
  borderTop: `4px solid ${theme.colors.secondary.main}`,
  padding: theme.spacing.lg,
});

const Header = styled('div')({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'flex-start',
  marginBottom: theme.spacing.md,
  paddingBottom: theme.spacing.md,
  borderBottom: `1px dashed ${theme.colors.divider}`,
});

const DoctorInfo = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.md,
});

const Avatar = styled('div')({
  width: '50px',
  height: '50px',
  borderRadius: '50%',
  backgroundColor: theme.colors.secondary.light,
  color: theme.colors.primary.contrastText,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 'bold',
  fontSize: '20px',
});

const DocName = styled('h4')({
  margin: 0,
  color: theme.colors.primary.dark,
  fontSize: theme.typography.h6.fontSize,
});

const InfoText = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  color: theme.colors.text.secondary,
  fontSize: theme.typography.body2.fontSize,
  marginTop: '4px',
});

const StatusBadge = styled('div')({
  backgroundColor: `${theme.colors.success.main}1A`,
  color: theme.colors.success.main,
  padding: '4px 12px',
  borderRadius: theme.radius.round,
  fontSize: '12px',
  fontWeight: 'bold',
});

const Section = styled('div')({
  marginBottom: theme.spacing.md,
});

const SectionTitle = styled('h5')({
  margin: `0 0 ${theme.spacing.xs} 0`,
  color: theme.colors.text.primary,
  fontSize: theme.typography.subtitle2.fontSize,
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
});

const ContentText = styled('p')({
  margin: 0,
  color: theme.colors.text.secondary,
  fontSize: theme.typography.body2.fontSize,
  lineHeight: 1.5,
});

const ActionButton = styled('button')({
  width: '100%',
  padding: theme.spacing.md,
  backgroundColor: theme.colors.background.subtle,
  color: theme.colors.primary.main,
  border: `1px solid ${theme.colors.primary.main}33`,
  borderRadius: theme.radius.md,
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'all 0.2s',
  '&:hover': {
    backgroundColor: theme.colors.primary.main,
    color: theme.colors.primary.contrastText,
  }
});

const ConsultationCard = ({ consultation, loading }) => {
  if (loading) {
    return (
      <CardContainer>
        <CardSkeleton />
      </CardContainer>
    );
  }

  if (!consultation) {
    return (
      <CardContainer>
        <EmptyState 
          icon={<Stethoscope size={48} />}
          title="No consultation history available."
          message="You haven't had any consultations with our doctors yet."
        />
      </CardContainer>
    );
  }

  const diagnosis = consultation.diagnosis || consultation.primaryDiagnosis || consultation.secondaryDiagnosis || 'General clinical consultation';
  const notes = consultation.doctorNotes || consultation.patientVisibleNotes || consultation.observations || 'Consultation completed.';
  const prescSummary = consultation.prescriptionSummary || (consultation.prescriptionId ? 'Prescription attached' : 'No prescription recorded for this visit');
  const doctorName = consultation.doctorName || 'Attending Physician';
  const dateStr = (consultation.consultationDate || consultation.createdAt) 
    ? new Date(consultation.consultationDate || consultation.createdAt).toLocaleDateString() 
    : 'Recent';

  return (
    <CardContainer
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4 }}
    >
      <Header>
        <DoctorInfo>
          <Avatar>{doctorName ? doctorName.replace('Dr. ', '').charAt(0) : 'D'}</Avatar>
          <div>
            <DocName>{doctorName}</DocName>
            <InfoText><MapPin size={14} /> {consultation.hospital || 'Telehealth Department'}</InfoText>
            <InfoText><Calendar size={14} /> {dateStr}</InfoText>
          </div>
        </DoctorInfo>
        <StatusBadge>{consultation.status || 'Completed'}</StatusBadge>
      </Header>

      <Section>
        <SectionTitle><Activity size={16} color={theme.colors.secondary.main}/> Diagnosis</SectionTitle>
        <ContentText>{diagnosis}</ContentText>
      </Section>

      <Section>
        <SectionTitle><FileText size={16} color={theme.colors.accent.main}/> Doctor Notes</SectionTitle>
        <ContentText>{notes}</ContentText>
      </Section>

      <Section>
        <SectionTitle><Pill size={16} color={theme.colors.warning.main}/> Prescription Summary</SectionTitle>
        <ContentText>{prescSummary}</ContentText>
      </Section>
    </CardContainer>
  );
};

export default ConsultationCard;
