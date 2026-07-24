import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import SectionTitle from '../common/SectionTitle';
import { motion } from 'framer-motion';

const SectionWrapper = styled('section')({
  padding: `${theme.spacing.section} 0`,
  backgroundColor: theme.colors.background.paper,
});

const ContentWrapper = styled(motion.div)({
  maxWidth: '800px',
  margin: '0 auto',
  textAlign: 'center',
});

const Paragraph = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.h6.fontSize,
  lineHeight: 1.8,
  fontWeight: 400,
});

const AboutSection = () => {
  return (
    <SectionWrapper id="about">
      <Container>
        <SectionTitle title="About The Platform" />
        <ContentWrapper
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-50px' }}
          transition={{ duration: 0.6 }}
        >
          <Paragraph>
            Our mission is to dramatically improve healthcare accessibility across rural communities. We provide a unified digital ecosystem connecting patients directly with verified medical professionals, supported on the ground by dedicated community health workers and local pharmacies. By leveraging secure technology and a comprehensive care network, we ensure reliable, continuous, and high-quality healthcare support reaches those who need it most.
          </Paragraph>
        </ContentWrapper>
      </Container>
    </SectionWrapper>
  );
};

export default AboutSection;
