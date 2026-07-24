import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Card from './Card';
import { motion } from 'framer-motion';

const Value = styled('div')({
  color: theme.colors.primary.main,
  fontSize: '2rem',
  fontWeight: 700,
  marginBottom: theme.spacing.xs,
});

const Label = styled('div')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.subtitle2.fontSize,
  fontWeight: theme.typography.subtitle2.fontWeight,
});

const StatCard = ({ value, label, ...props }) => {
  return (
    <Card 
      interactive 
      style={{ textAlign: 'center', backgroundColor: theme.colors.background.subtle }} 
      padding={theme.spacing.md}
      {...props}
    >
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        whileInView={{ scale: 1, opacity: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
      >
        <Value>{value}</Value>
        <Label>{label}</Label>
      </motion.div>
    </Card>
  );
};

export default StatCard;
