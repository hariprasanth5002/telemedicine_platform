import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

const Card = styled(motion.button)({
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.lg,
  padding: theme.spacing.lg,
  boxShadow: theme.shadows.sm,
  border: `1px solid ${theme.colors.divider}`,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  gap: theme.spacing.md,
  cursor: 'pointer',
  transition: 'all 0.2s',
  width: '100%',
  textAlign: 'center',
  '&:hover': {
    boxShadow: theme.shadows.md,
    borderColor: theme.colors.primary.light,
    transform: 'translateY(-2px)',
    '& .icon-wrapper': {
      backgroundColor: theme.colors.primary.main,
      color: theme.colors.primary.contrastText,
    }
  }
});

const IconWrapper = styled('div')({
  width: '48px',
  height: '48px',
  borderRadius: '50%',
  backgroundColor: theme.colors.background.subtle,
  color: theme.colors.primary.main,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  transition: 'all 0.3s',
});

const Title = styled('span')({
  color: theme.colors.text.primary,
  fontWeight: 600,
  fontSize: theme.typography.body2.fontSize,
});

const QuickServiceCard = ({ icon, title, path }) => {
  const navigate = useNavigate();

  return (
    <Card onClick={() => navigate(path)} whileTap={{ scale: 0.98 }}>
      <IconWrapper className="icon-wrapper">
        {icon}
      </IconWrapper>
      <Title>{title}</Title>
    </Card>
  );
};

export default QuickServiceCard;
