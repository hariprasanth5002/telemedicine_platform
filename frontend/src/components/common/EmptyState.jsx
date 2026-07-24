import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';

const EmptyContainer = styled(motion.div)({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing.xl,
  textAlign: 'center',
  backgroundColor: theme.colors.background.subtle,
  borderRadius: theme.radius.lg,
  border: `1px dashed ${theme.colors.divider}`,
  minHeight: '200px',
});

const IconWrapper = styled('div')({
  color: theme.colors.primary.light,
  marginBottom: theme.spacing.md,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '64px',
  height: '64px',
  borderRadius: '50%',
  backgroundColor: theme.colors.background.paper,
  boxShadow: theme.shadows.sm,
});

const Title = styled('h4')({
  color: theme.colors.primary.dark,
  fontSize: theme.typography.h6.fontSize,
  fontWeight: theme.typography.h6.fontWeight,
  marginBottom: theme.spacing.xs,
});

const Message = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.body1.fontSize,
  maxWidth: '300px',
});

const EmptyState = ({ icon, title, message }) => {
  return (
    <EmptyContainer
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      {icon && <IconWrapper>{icon}</IconWrapper>}
      {title && <Title>{title}</Title>}
      <Message>{message}</Message>
    </EmptyContainer>
  );
};

export default EmptyState;
