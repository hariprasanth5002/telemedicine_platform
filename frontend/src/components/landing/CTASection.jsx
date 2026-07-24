import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import Button from '../common/Button';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const SectionWrapper = styled('section')({
  padding: `${theme.spacing.section} 0`,
  backgroundColor: theme.colors.primary.main,
  color: theme.colors.primary.contrastText,
  textAlign: 'center',
});

const ContentWrapper = styled(motion.div)({
  maxWidth: '700px',
  margin: '0 auto',
});

const Title = styled('h2')({
  fontSize: theme.typography.h2.fontSize,
  fontWeight: theme.typography.h2.fontWeight,
  marginBottom: theme.spacing.md,
});

const Description = styled('p')({
  fontSize: theme.typography.h6.fontSize,
  fontWeight: 400,
  marginBottom: theme.spacing.xl,
  opacity: 0.9,
});

const ActionGroup = styled('div')({
  display: 'flex',
  justifyContent: 'center',
  flexWrap: 'wrap',
  gap: theme.spacing.md,
});

const StyledButtonOutlined = styled(Button)({
  borderColor: theme.colors.primary.contrastText,
  color: theme.colors.primary.contrastText,
  '&:hover': {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderColor: theme.colors.primary.contrastText,
  },
});

const StyledButtonContained = styled(Button)({
  backgroundColor: theme.colors.primary.contrastText,
  color: theme.colors.primary.main,
  '&:hover': {
    backgroundColor: theme.colors.background.default,
  },
});

const CTASection = () => {
  const navigate = useNavigate();

  return (
    <SectionWrapper>
      <Container>
        <ContentWrapper
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <Title>Ready to Begin Your Healthcare Journey?</Title>
          <Description>
            Join our platform today to access trusted healthcare services or offer your professional support to the community.
          </Description>
          <ActionGroup>
            <StyledButtonContained size="large" onClick={() => navigate('/get-started')}>
              Get Started
            </StyledButtonContained>
            <StyledButtonOutlined size="large" variant="outlined" onClick={() => navigate('/login')}>
              Login
            </StyledButtonOutlined>
          </ActionGroup>
        </ContentWrapper>
      </Container>
    </SectionWrapper>
  );
};

export default CTASection;
