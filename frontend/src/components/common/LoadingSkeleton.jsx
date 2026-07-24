import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';

const SkeletonBase = styled(motion.div)(({ width, height, borderRadius, mb }) => ({
  backgroundColor: theme.colors.divider,
  width: width || '100%',
  height: height || '20px',
  borderRadius: borderRadius || theme.radius.sm,
  marginBottom: mb || 0,
}));

const pulseVariants = {
  initial: { opacity: 0.5 },
  animate: {
    opacity: 1,
    transition: {
      duration: 1,
      repeat: Infinity,
      repeatType: 'reverse',
    },
  },
};

const LoadingSkeleton = ({ width, height, borderRadius, mb }) => {
  return (
    <SkeletonBase
      width={width}
      height={height}
      borderRadius={borderRadius}
      mb={mb}
      variants={pulseVariants}
      initial="initial"
      animate="animate"
    />
  );
};

export const CardSkeleton = () => {
  return (
    <div style={{ padding: theme.spacing.md }}>
      <LoadingSkeleton height="30px" width="40%" mb={theme.spacing.md} />
      <LoadingSkeleton height="20px" width="100%" mb={theme.spacing.xs} />
      <LoadingSkeleton height="20px" width="80%" />
    </div>
  );
};

export const TableSkeleton = ({ rows = 3 }) => {
  return (
    <div style={{ width: '100%' }}>
      <LoadingSkeleton height="40px" width="100%" mb={theme.spacing.md} />
      {Array.from({ length: rows }).map((_, i) => (
        <LoadingSkeleton key={i} height="30px" width="100%" mb={theme.spacing.sm} />
      ))}
    </div>
  );
};

export default LoadingSkeleton;
