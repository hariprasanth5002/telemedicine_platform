import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';
import { ShieldCheck, Clock, Activity } from 'lucide-react';
import LoadingSkeleton from '../common/LoadingSkeleton';

const CardContainer = styled(motion.div)({
  backgroundColor: theme.colors.primary.main,
  borderRadius: theme.radius.xl,
  padding: theme.spacing.xl,
  color: theme.colors.primary.contrastText,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.lg,
  position: 'relative',
  overflow: 'hidden',
  boxShadow: theme.shadows.lg,
  [theme.breakpoints.tablet]: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  }
});

const BackgroundPattern = styled('div')({
  position: 'absolute',
  top: '-50%',
  right: '-10%',
  width: '300px',
  height: '300px',
  borderRadius: '50%',
  background: `linear-gradient(45deg, transparent, ${theme.colors.primary.light}40)`,
  zIndex: 0,
});

const Content = styled('div')({
  position: 'relative',
  zIndex: 1,
});

const Greeting = styled('h2')({
  margin: 0,
  fontSize: theme.typography.h3.fontSize,
  fontWeight: theme.typography.h3.fontWeight,
  marginBottom: theme.spacing.xs,
});

const SubGreeting = styled('p')({
  margin: 0,
  color: `${theme.colors.primary.contrastText}CC`, // 80% opacity
  fontSize: theme.typography.body1.fontSize,
});

const StatsContainer = styled('div')({
  display: 'flex',
  gap: theme.spacing.lg,
  position: 'relative',
  zIndex: 1,
  flexWrap: 'wrap',
});

const StatItem = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  backgroundColor: 'rgba(255, 255, 255, 0.1)',
  padding: `${theme.spacing.sm} ${theme.spacing.md}`,
  borderRadius: theme.radius.md,
  backdropFilter: 'blur(10px)',
});

const WelcomeCard = ({ summary, user, loading }) => {
  if (loading) {
    return (
      <div style={{ backgroundColor: theme.colors.background.paper, padding: theme.spacing.xl, borderRadius: theme.radius.xl }}>
         <LoadingSkeleton height="40px" width="50%" mb={theme.spacing.sm} />
         <LoadingSkeleton height="20px" width="30%" mb={theme.spacing.lg} />
         <div style={{ display: 'flex', gap: theme.spacing.md }}>
           <LoadingSkeleton height="40px" width="120px" borderRadius={theme.radius.md} />
           <LoadingSkeleton height="40px" width="120px" borderRadius={theme.radius.md} />
         </div>
      </div>
    );
  }

  // Prefer API summary, fall back to cached user from localStorage
  const patientName = summary?.patientName || user?.fullName || 'Patient';
  const accountStatus = summary?.accountStatus || 'Active';
  const verificationStatus = summary?.verificationStatus || 'Pending';
  const lastLogin = summary?.lastLogin || null;

  return (
    <CardContainer
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <BackgroundPattern />
      <Content>
        <Greeting>Welcome back, {patientName}!</Greeting>
        <SubGreeting>Here is your health summary for today.</SubGreeting>
      </Content>
      <StatsContainer>
        <StatItem>
          <Activity size={20} />
          <span>{accountStatus}</span>
        </StatItem>
        <StatItem>
          <ShieldCheck size={20} />
          <span>{verificationStatus}</span>
        </StatItem>
        {lastLogin && (
          <StatItem>
            <Clock size={20} />
            <span>Last Login: {new Date(lastLogin).toLocaleDateString()}</span>
          </StatItem>
        )}
      </StatsContainer>
    </CardContainer>
  );
};

export default WelcomeCard;
