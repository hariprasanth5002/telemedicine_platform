import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';

const TitleWrapper = styled(motion.div)(({ align }) => ({
  textAlign: align || 'center',
  marginBottom: theme.spacing.xl,
}));

const Title = styled('h2')({
  color: theme.colors.primary.dark,
  fontSize: theme.typography.h2.fontSize,
  fontWeight: theme.typography.h2.fontWeight,
  marginBottom: theme.spacing.sm,
});

const Subtitle = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.subtitle1.fontSize,
  maxWidth: '600px',
  margin: '0 auto',
});

const SectionTitle = ({ title, subtitle, align = 'center', ...props }) => {
  return (
    <TitleWrapper align={align} {...theme.animations.staggerItem} {...props}>
      <Title>{title}</Title>
      {subtitle && <Subtitle>{subtitle}</Subtitle>}
    </TitleWrapper>
  );
};

export default SectionTitle;
