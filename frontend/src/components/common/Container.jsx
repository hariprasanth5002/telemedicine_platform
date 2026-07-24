import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';

const StyledContainer = styled(motion.div)(({ maxWidth, paddingY }) => ({
  width: '100%',
  maxWidth: maxWidth || '1200px',
  margin: '0 auto',
  padding: `${paddingY ? paddingY : '0'} ${theme.spacing.lg}`,
  [theme.breakpoints.tablet]: {
    padding: `${paddingY ? paddingY : '0'} ${theme.spacing.xl}`,
  },
}));

const Container = ({ children, maxWidth, paddingY, ...props }) => {
  return (
    <StyledContainer maxWidth={maxWidth} paddingY={paddingY} {...props}>
      {children}
    </StyledContainer>
  );
};

export default Container;
