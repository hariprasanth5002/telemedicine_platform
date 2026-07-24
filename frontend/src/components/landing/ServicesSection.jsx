import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import SectionTitle from '../common/SectionTitle';
import ServiceCard from '../common/ServiceCard';
import { motion } from 'framer-motion';
import { HeartPulse, Stethoscope, Users, FileText, Pill, Map } from 'lucide-react';

const SectionWrapper = styled('section')({
  padding: `60px 0`, // Reduced padding
  backgroundColor: theme.colors.background.subtle,
});

const Grid = styled(motion.div)({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: theme.spacing.xl,
  marginTop: theme.spacing.xl,
  [theme.breakpoints.tablet]: {
    gridTemplateColumns: 'repeat(2, 1fr)',
  },
  [theme.breakpoints.laptop]: {
    gridTemplateColumns: 'repeat(3, 1fr)',
  },
});

const services = [
  {
    icon: <HeartPulse size={24} />,
    title: 'Primary Healthcare',
    description: 'Comprehensive initial consultation and general medical support.',
  },
  {
    icon: <Stethoscope size={24} />,
    title: 'Verified Professionals',
    description: 'Connect with certified doctors and healthcare specialists.',
  },
  {
    icon: <Users size={24} />,
    title: 'Community Support',
    description: 'Assistance from dedicated local health workers on the ground.',
  },
  {
    icon: <FileText size={24} />,
    title: 'Digital Health Records',
    description: 'Secure, centralized storage of your medical history.',
  },
  {
    icon: <Pill size={24} />,
    title: 'Pharmacy Assistance',
    description: 'Easy prescription fulfillment through registered local pharmacies.',
  },
  {
    icon: <Map size={24} />,
    title: 'Rural Accessibility',
    description: 'Designed specifically to bridge distance and resource barriers.',
  },
];

const ServicesSection = () => {
  return (
    <SectionWrapper id="services">
      <Container>
        <SectionTitle 
          title="Healthcare Services" 
          subtitle="A complete ecosystem designed to deliver professional healthcare directly to your community."
        />
        
        <Grid
          variants={theme.animations.staggerContainer}
          initial="initial"
          whileInView="whileInView"
          viewport={{ once: true, margin: '-50px' }}
        >
          {services.map((service, index) => (
            <motion.div key={index} variants={theme.animations.staggerItem}>
              <ServiceCard 
                icon={service.icon} 
                title={service.title} 
                description={service.description} 
              />
            </motion.div>
          ))}
        </Grid>
      </Container>
    </SectionWrapper>
  );
};

export default ServicesSection;
