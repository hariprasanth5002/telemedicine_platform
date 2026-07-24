import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import SectionTitle from '../common/SectionTitle';
import FeatureCard from '../common/FeatureCard';
import { motion } from 'framer-motion';
import { ShieldCheck, UserCheck, Accessibility, Lock, HeartHandshake, Database, Smartphone, Headphones } from 'lucide-react';

const SectionWrapper = styled('section')({
  padding: `60px 0`, // Reduced padding
  backgroundColor: theme.colors.background.paper,
});

const Grid = styled(motion.div)({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: theme.spacing.lg,
  marginTop: theme.spacing.xl,
  [theme.breakpoints.tablet]: {
    gridTemplateColumns: 'repeat(2, 1fr)',
  },
  [theme.breakpoints.laptop]: {
    gridTemplateColumns: 'repeat(4, 1fr)', // 4x2 grid
  },
});

const features = [
  { icon: <ShieldCheck size={24} />, title: 'Trusted Healthcare' },
  { icon: <UserCheck size={24} />, title: 'Verified Professionals' },
  { icon: <Accessibility size={24} />, title: 'Accessible Care' },
  { icon: <Lock size={24} />, title: 'Secure Platform' },
  { icon: <HeartHandshake size={24} />, title: 'Community Healthcare' },
  { icon: <Database size={24} />, title: 'Digital Health Info' },
  { icon: <Smartphone size={24} />, title: 'Easy to Use' },
  { icon: <Headphones size={24} />, title: 'Reliable Support' },
];

const WhyChooseUs = () => {
  return (
    <SectionWrapper>
      <Container>
        <SectionTitle 
          title="Why Choose Us" 
          subtitle="A secure, user-friendly platform built to official standards to ensure you get the best possible care."
        />
        
        <Grid
          variants={theme.animations.staggerContainer}
          initial="initial"
          whileInView="whileInView"
          viewport={{ once: true, margin: '-50px' }}
        >
          {features.map((feature, index) => (
            <motion.div key={index} variants={theme.animations.staggerItem}>
              <FeatureCard 
                icon={feature.icon} 
                title={feature.title} 
              />
            </motion.div>
          ))}
        </Grid>
      </Container>
    </SectionWrapper>
  );
};

export default WhyChooseUs;
