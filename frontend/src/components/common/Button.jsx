import React from 'react';
import { Button as MuiButton } from '@mui/material';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';

const StyledButton = styled(MuiButton)(({ variant, color }) => ({
  borderRadius: theme.radius.md,
  padding: `${theme.spacing.sm} ${theme.spacing.xl}`,
  fontWeight: theme.typography.button.fontWeight,
  fontSize: theme.typography.button.fontSize,
  textTransform: theme.typography.button.textTransform,
  boxShadow: variant === 'contained' ? theme.shadows.md : theme.shadows.none,
  transition: `all ${theme.animations.transition.duration}s ${theme.animations.transition.ease}`,
  
  ...(color === 'primary' && variant === 'contained' && {
    backgroundColor: theme.colors.primary.main,
    color: theme.colors.primary.contrastText,
    '&:hover': {
      backgroundColor: theme.colors.primary.dark,
      boxShadow: theme.shadows.lg,
    },
  }),
  
  ...(color === 'primary' && variant === 'outlined' && {
    borderColor: theme.colors.primary.main,
    color: theme.colors.primary.main,
    '&:hover': {
      backgroundColor: theme.colors.primary.light + '1A', // 10% opacity
      borderColor: theme.colors.primary.dark,
    },
  }),
  
  ...(color === 'secondary' && variant === 'contained' && {
    backgroundColor: theme.colors.secondary.main,
    color: theme.colors.secondary.contrastText,
    '&:hover': {
      backgroundColor: theme.colors.secondary.dark,
      boxShadow: theme.shadows.lg,
    },
  }),
}));

const MotionButton = motion.create(StyledButton);

const Button = ({ children, variant = 'contained', color = 'primary', ...props }) => {
  return (
    <MotionButton
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      variant={variant}
      color={color}
      {...props}
    >
      {children}
    </MotionButton>
  );
};

export default Button;
