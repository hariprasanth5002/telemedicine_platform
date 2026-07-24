import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';

const StyledCard = styled(motion.div)(({ padding, noShadow, interactive, topBorder }) => ({
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.lg,
  padding: padding || theme.spacing.lg,
  boxShadow: noShadow ? theme.shadows.none : theme.shadows.md,
  borderTop: topBorder ? `4px solid ${theme.colors.secondary.main}` : 'none',
  transition: `all ${theme.animations.transition.duration}s ${theme.animations.transition.ease}`,
  ...(interactive && {
    cursor: 'pointer',
    '&:hover': {
      boxShadow: theme.shadows.xl,
      transform: 'translateY(-4px)',
    },
  }),
}));

const Card = ({ children, padding, noShadow, interactive, topBorder, ...props }) => {
  return (
    <StyledCard
      padding={padding}
      noShadow={noShadow}
      interactive={interactive}
      topBorder={topBorder}
      {...props}
    >
      {children}
    </StyledCard>
  );
};

export default Card;
