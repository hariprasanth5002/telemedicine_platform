import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../theme/constants';
import { motion } from 'framer-motion';
import { useNavigate, useLocation } from 'react-router-dom';
import { Construction, ArrowLeft, Clock } from 'lucide-react';

const PageContainer = styled('div')({
  minHeight: '100vh',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: theme.colors.background.default,
  padding: theme.spacing.xl,
});

const Card = styled(motion.div)({
  backgroundColor: theme.colors.background.paper,
  borderRadius: '24px',
  padding: '60px 48px',
  textAlign: 'center',
  maxWidth: '520px',
  width: '100%',
  boxShadow: theme.shadows.xl,
  border: `1px solid ${theme.colors.divider}`,
});

const IconRing = styled(motion.div)({
  width: '100px',
  height: '100px',
  borderRadius: '50%',
  background: `linear-gradient(135deg, ${theme.colors.primary.light}22, ${theme.colors.secondary.light}33)`,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  margin: '0 auto 32px',
  border: `3px solid ${theme.colors.primary.main}22`,
});

const Title = styled('h1')({
  fontSize: '2rem',
  fontWeight: 700,
  color: theme.colors.primary.dark,
  margin: '0 0 12px',
  lineHeight: 1.2,
});

const Subtitle = styled('p')({
  fontSize: theme.typography.body1.fontSize,
  color: theme.colors.text.secondary,
  margin: '0 0 40px',
  lineHeight: 1.7,
});

const StatusBadge = styled('div')({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  backgroundColor: `${theme.colors.warning.main}15`,
  color: theme.colors.warning.main,
  border: `1px solid ${theme.colors.warning.main}33`,
  padding: '8px 18px',
  borderRadius: '999px',
  fontSize: '13px',
  fontWeight: 600,
  marginBottom: '36px',
});

const Dot = styled('span')({
  width: '8px',
  height: '8px',
  borderRadius: '50%',
  backgroundColor: theme.colors.warning.main,
  display: 'inline-block',
  animation: 'pulse 1.5s ease-in-out infinite',
  '@keyframes pulse': {
    '0%, 100%': { opacity: 1 },
    '50%': { opacity: 0.3 },
  },
});

const BackButton = styled('button')({
  display: 'inline-flex',
  alignItems: 'center',
  gap: '8px',
  backgroundColor: theme.colors.primary.main,
  color: '#fff',
  border: 'none',
  padding: '14px 28px',
  borderRadius: '12px',
  fontSize: '15px',
  fontWeight: 600,
  cursor: 'pointer',
  transition: 'all 0.2s',
  '&:hover': {
    backgroundColor: theme.colors.primary.dark,
    transform: 'translateY(-1px)',
    boxShadow: `0 8px 24px ${theme.colors.primary.main}44`,
  },
});

const ProgressBar = styled('div')({
  width: '100%',
  height: '4px',
  backgroundColor: `${theme.colors.primary.main}15`,
  borderRadius: '999px',
  margin: '32px 0 8px',
  overflow: 'hidden',
  '& .fill': {
    height: '100%',
    width: '45%',
    background: `linear-gradient(90deg, ${theme.colors.primary.main}, ${theme.colors.secondary.main})`,
    borderRadius: '999px',
    animation: 'shimmer 2s ease-in-out infinite',
    '@keyframes shimmer': {
      '0%': { transform: 'translateX(-100%)' },
      '100%': { transform: 'translateX(300%)' },
    },
  },
});

const ComingSoon = () => {
  const navigate = useNavigate();
  const location = useLocation();

  // Derive service name from path
  const pathMap = {
    '/patient/health-records': 'Digital Health Records',
    '/patient/consultations': 'Doctor Consultation',
    '/patient/ai-assistant': 'AI Health Assistant',
    '/patient/health-worker': 'Health Worker Services',
    '/patient/pharmacy': 'Pharmacy Services',
    '/patient/emergency': 'Emergency Assistance',
    '/dashboard/records': 'Health Records',
    '/dashboard/consultations': 'Doctor Consultation',
    '/dashboard/ai': 'AI Health Assistant',
    '/dashboard/health-worker': 'Health Worker',
    '/dashboard/pharmacy': 'Pharmacy',
    '/dashboard/emergency': 'Emergency Assistance',
    '/dashboard/centers': 'Nearby Healthcare Centers',
  };

  const serviceName = pathMap[location.pathname] || 'This Feature';

  return (
    <PageContainer>
      <Card
        initial={{ opacity: 0, y: 40, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        <IconRing
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.5, type: 'spring', stiffness: 180 }}
        >
          <Construction size={44} color={theme.colors.primary.main} strokeWidth={1.5} />
        </IconRing>

        <StatusBadge>
          <Dot /> Under Development
        </StatusBadge>

        <Title>{serviceName}</Title>
        <Subtitle>
          We're working hard to bring this feature to you.
          This module is currently under development and will be available soon.
        </Subtitle>

        <ProgressBar>
          <div className="fill" />
        </ProgressBar>
        <p style={{ fontSize: '12px', color: theme.colors.text.disabled, margin: '0 0 32px', textAlign: 'left' }}>
          Development in progress…
        </p>

        <BackButton onClick={() => navigate('/dashboard/patient')}>
          <ArrowLeft size={18} />
          Back to Dashboard
        </BackButton>
      </Card>
    </PageContainer>
  );
};

export default ComingSoon;
