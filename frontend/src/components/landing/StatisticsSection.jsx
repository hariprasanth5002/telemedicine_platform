import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import SectionTitle from '../common/SectionTitle';
import StatCard from '../common/StatCard';
import { motion } from 'framer-motion';

const SectionWrapper = styled('section')({
  padding: `60px 0`, // Reduced padding
  backgroundColor: theme.colors.background.paper,
});

const Grid = styled(motion.div)({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: theme.spacing.lg,
  marginTop: theme.spacing.lg,
  [theme.breakpoints.tablet]: {
    gridTemplateColumns: 'repeat(2, 1fr)',
  },
  [theme.breakpoints.laptop]: {
    gridTemplateColumns: 'repeat(4, 1fr)',
  },
});

const stats = [
  { value: '5,000+', label: 'Healthcare Professionals' },
  { value: '25,000+', label: 'Healthcare Services' },
  { value: '1,200+', label: 'Community Support Teams' },
  { value: '100k+', label: 'Digital Health Records' },
];

const StatisticsSection = () => {
  return (
    <SectionWrapper>
      <Container>
        <SectionTitle 
          title="Platform Highlights" 
          subtitle="Empowering rural healthcare through extensive professional networks and digital infrastructure."
        />
        
        <Grid
          variants={theme.animations.staggerContainer}
          initial="initial"
          whileInView="whileInView"
          viewport={{ once: true, margin: '-50px' }}
        >
          {stats.map((stat, index) => (
            <motion.div key={index} variants={theme.animations.staggerItem}>
              <StatCard 
                value={stat.value} 
                label={stat.label} 
              />
            </motion.div>
          ))}
        </Grid>
      </Container>
    </SectionWrapper>
  );
};

export default StatisticsSection;
