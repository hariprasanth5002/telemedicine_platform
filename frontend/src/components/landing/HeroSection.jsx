import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import Button from '../common/Button';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import HeroImageSrc from '../../assets/images/HeroImage.jpeg';

const HeroWrapper = styled('section')({
  paddingTop: '100px', // Account for sticky navbar, slightly reduced
  paddingBottom: '60px',
  background: `linear-gradient(135deg, ${theme.colors.background.paper} 0%, ${theme.colors.background.subtle} 100%)`,
  minHeight: '70vh', // Reduced from 80vh to save vertical space
  display: 'flex',
  alignItems: 'center',
  position: 'relative',
  overflow: 'hidden',
});

const BackgroundBlob = styled('div')({
  position: 'absolute',
  top: '-10%',
  right: '-5%',
  width: '50vw',
  height: '50vw',
  background: `radial-gradient(circle, ${theme.colors.secondary.main}10 0%, transparent 70%)`,
  borderRadius: '50%',
  zIndex: 0,
});

const Grid = styled('div')({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: theme.spacing.xl,
  alignItems: 'center',
  position: 'relative',
  zIndex: 1,
  [theme.breakpoints.laptop]: {
    gridTemplateColumns: '1fr 1fr', // 50% width for each
  },
});

const Content = styled(motion.div)({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.lg,
  paddingRight: theme.spacing.md,
});

const Title = styled('h1')({
  color: theme.colors.primary.dark,
  fontSize: '2.5rem',
  fontWeight: 800, // Make it bolder for premium look
  lineHeight: 1.2,
  letterSpacing: '-0.02em',
  [theme.breakpoints.tablet]: {
    fontSize: '3rem',
  },
});

const Description = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: '1.125rem',
  lineHeight: 1.6,
  maxWidth: '540px',
});

const ActionGroup = styled('div')({
  display: 'flex',
  flexWrap: 'wrap',
  gap: theme.spacing.md,
  marginTop: theme.spacing.sm,
});

const ImageContainer = styled(motion.div)({
  width: '100%',
  display: 'flex',
  justifyContent: 'center',
});

const ImageWrapper = styled('div')({
  width: '100%',
  maxWidth: '600px',
  borderRadius: theme.radius.xl,
  overflow: 'hidden',
  boxShadow: '0 20px 40px rgba(13, 71, 161, 0.1)', // Premium soft shadow using medical blue
  border: `4px solid ${theme.colors.background.paper}`,
});

const ResponsiveImage = styled('img')({
  width: '100%',
  height: 'auto',
  display: 'block',
  objectFit: 'cover',
});

const HeroSection = () => {
  const navigate = useNavigate();

  return (
    <HeroWrapper id="home">
      <BackgroundBlob />
      <Container>
        <Grid>
          <Content
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          >
            <Title>Connecting Communities with Trusted Healthcare</Title>
            <Description>
              TeleMed Rural is a comprehensive platform designed to bridge the gap between rural patients and professional healthcare services. We seamlessly connect you with verified doctors, local health workers, and pharmacies to ensure reliable access to medical care anytime, anywhere.
            </Description>
            <ActionGroup>
              <Button size="large" onClick={() => navigate('/get-started')} style={{ boxShadow: '0 8px 16px rgba(13, 71, 161, 0.2)' }}>
                Get Started
              </Button>
              <Button size="large" variant="outlined" color="primary" onClick={() => navigate('/login')}>
                Login
              </Button>
            </ActionGroup>
          </Content>

          <ImageContainer
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2, ease: 'easeOut' }}
          >
            <ImageWrapper>
              <ResponsiveImage src={HeroImageSrc} alt="Healthcare professionals providing trusted care" />
            </ImageWrapper>
          </ImageContainer>
        </Grid>
      </Container>
    </HeroWrapper>
  );
};

export default HeroSection;
