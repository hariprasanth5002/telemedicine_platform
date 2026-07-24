import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../theme/constants';
import Container from '../components/common/Container';
import SectionTitle from '../components/common/SectionTitle';
import Card from '../components/common/Card';
import { motion } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { User, Stethoscope, HeartHandshake, Pill, ArrowLeft } from 'lucide-react';
import Navbar from '../components/layout/Navbar'; // Optionally include Navbar or a simpler header

const PageWrapper = styled('div')({
  minHeight: '100vh',
  backgroundColor: theme.colors.background.default,
  display: 'flex',
  flexDirection: 'column',
});

const ContentWrapper = styled('main')({
  flexGrow: 1,
  display: 'flex',
  alignItems: 'center',
  paddingTop: '80px', // spacing from top
  paddingBottom: theme.spacing.section,
});

const Grid = styled(motion.div)({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: theme.spacing.xl,
  marginTop: theme.spacing.xl,
  maxWidth: '900px',
  margin: '0 auto',
  [theme.breakpoints.tablet]: {
    gridTemplateColumns: 'repeat(2, 1fr)',
  },
});

const RoleCard = styled(Card)({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  textAlign: 'center',
  textDecoration: 'none',
  padding: theme.spacing.xxl,
});

const IconWrapper = styled('div')({
  color: theme.colors.primary.main,
  marginBottom: theme.spacing.lg,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '72px',
  height: '72px',
  borderRadius: theme.radius.round,
  backgroundColor: theme.colors.background.subtle,
  transition: 'all 0.3s ease',
  [`${RoleCard}:hover &`]: {
    backgroundColor: theme.colors.primary.main,
    color: theme.colors.primary.contrastText,
  }
});

const RoleTitle = styled('h3')({
  color: theme.colors.primary.dark,
  fontSize: theme.typography.h4.fontSize,
  fontWeight: theme.typography.h4.fontWeight,
  marginBottom: theme.spacing.sm,
});

const RoleDescription = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.body1.fontSize,
});

const BackLink = styled(Link)({
  display: 'inline-flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  color: theme.colors.text.secondary,
  fontSize: theme.typography.subtitle2.fontSize,
  fontWeight: theme.typography.subtitle2.fontWeight,
  textDecoration: 'none',
  marginTop: theme.spacing.lg,
  transition: 'color 0.2s',
  '&:hover': {
    color: theme.colors.primary.main,
  }
});

const roles = [
  {
    id: 'patient',
    title: 'Patient',
    description: 'Access healthcare services.',
    icon: <User size={32} />
  },
  {
    id: 'doctor',
    title: 'Doctor',
    description: 'Provide healthcare consultation.',
    icon: <Stethoscope size={32} />
  },
  {
    id: 'healthworker',
    title: 'Health Worker',
    description: 'Support community healthcare.',
    icon: <HeartHandshake size={32} />
  },
  {
    id: 'pharmacy',
    title: 'Pharmacy',
    description: 'Provide medicine-related services.',
    icon: <Pill size={32} />
  }
];

const RoleSelection = () => {
  const navigate = useNavigate();

  return (
    <PageWrapper>
      <ContentWrapper>
        <Container>
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <SectionTitle 
              title="Choose Your Role" 
              subtitle="Select your role to continue."
            />
          </motion.div>
          
          <Grid
            variants={theme.animations.staggerContainer}
            initial="initial"
            animate="whileInView"
          >
            {roles.map((role, index) => (
              <motion.div key={role.id} variants={theme.animations.staggerItem}>
                <RoleCard 
                  interactive 
                  as="a" // Use anchor for navigation behavior styling if needed
                  onClick={(e) => {
                    e.preventDefault();
                    navigate(`/register/${role.id}`);
                  }}
                  whileTap={{ scale: 0.95 }}
                >
                  <IconWrapper className="icon-wrapper">
                    {role.icon}
                  </IconWrapper>
                  <RoleTitle>{role.title}</RoleTitle>
                  <RoleDescription>{role.description}</RoleDescription>
                </RoleCard>
              </motion.div>
            ))}
          </Grid>

          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            transition={{ delay: 0.6 }}
            style={{ textAlign: 'center', marginTop: theme.spacing.xxl }}
          >
            <BackLink to="/">
              <ArrowLeft size={16} />
              Return to Home
            </BackLink>
          </motion.div>

        </Container>
      </ContentWrapper>
    </PageWrapper>
  );
};

export default RoleSelection;
