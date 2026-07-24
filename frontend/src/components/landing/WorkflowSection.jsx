import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import SectionTitle from '../common/SectionTitle';
import { motion } from 'framer-motion';
import { User, Stethoscope, ClipboardList, Pill, HeartHandshake, ArrowRight, ArrowDown } from 'lucide-react';

const SectionWrapper = styled('section')({
  padding: `60px 0`, // Reduced padding
  backgroundColor: theme.colors.background.subtle,
});

const WorkflowContainer = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing.lg,
  marginTop: theme.spacing.xl,
  position: 'relative',
  [theme.breakpoints.laptop]: {
    flexDirection: 'row',
    gap: 0,
    justifyContent: 'space-between',
  },
});

const StepWrapper = styled(motion.div)({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  width: '140px', // Fixed width for horizontal alignment
  zIndex: 1,
});

const IconCircle = styled('div')({
  width: '70px',
  height: '70px',
  borderRadius: theme.radius.round,
  backgroundColor: theme.colors.background.paper,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  color: theme.colors.primary.main,
  boxShadow: '0 8px 16px rgba(13, 71, 161, 0.1)',
  marginBottom: theme.spacing.sm,
  border: `2px solid ${theme.colors.background.subtle}`,
  transition: 'transform 0.3s ease',
  '&:hover': {
    transform: 'scale(1.1)',
    color: theme.colors.secondary.main,
    borderColor: theme.colors.secondary.light,
  },
});

const StepTitle = styled('h5')({
  color: theme.colors.primary.dark,
  fontSize: theme.typography.subtitle2.fontSize,
  fontWeight: 600,
  lineHeight: 1.3,
});

const ConnectingLine = styled('div')({
  display: 'none',
  [theme.breakpoints.laptop]: {
    display: 'block',
    position: 'absolute',
    top: '35px', // Half of IconCircle height
    left: '70px',
    right: '70px',
    height: '2px',
    background: `linear-gradient(90deg, ${theme.colors.primary.main}40 0%, ${theme.colors.secondary.main}40 100%)`,
    zIndex: 0,
  },
});

const ArrowWrapper = styled(motion.div)({
  color: theme.colors.primary.light,
  display: 'none',
  [theme.breakpoints.laptop]: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '40px',
    zIndex: 1,
  },
});

const ArrowDownWrapper = styled(motion.div)({
  color: theme.colors.primary.light,
  display: 'block',
  [theme.breakpoints.laptop]: {
    display: 'none',
  },
});

const steps = [
  { icon: <User size={28} />, title: 'Patient' },
  { icon: <Stethoscope size={28} />, title: 'Healthcare Professional' },
  { icon: <ClipboardList size={28} />, title: 'Medical Guidance' },
  { icon: <Pill size={28} />, title: 'Pharmacy' },
  { icon: <HeartHandshake size={28} />, title: 'Community Follow-up' },
];

const WorkflowSection = () => {
  return (
    <SectionWrapper>
      <Container>
        <SectionTitle 
          title="How It Works" 
          subtitle="A seamless and integrated healthcare journey."
        />
        
        <WorkflowContainer>
          <ConnectingLine />
          {steps.map((step, index) => (
            <React.Fragment key={index}>
              <StepWrapper
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <IconCircle>{step.icon}</IconCircle>
                <StepTitle>{step.title}</StepTitle>
              </StepWrapper>
              
              {index < steps.length - 1 && (
                <>
                  <ArrowWrapper
                    initial={{ opacity: 0, scale: 0 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: index * 0.1 + 0.2 }}
                  >
                    <ArrowRight size={24} />
                  </ArrowWrapper>
                  <ArrowDownWrapper
                    initial={{ opacity: 0, y: -10 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: index * 0.1 + 0.2 }}
                  >
                    <ArrowDown size={24} />
                  </ArrowDownWrapper>
                </>
              )}
            </React.Fragment>
          ))}
        </WorkflowContainer>
      </Container>
    </SectionWrapper>
  );
};

export default WorkflowSection;
