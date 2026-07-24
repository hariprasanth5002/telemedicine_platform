import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Card from './Card';

const ContentWrapper = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.md,
});

const IconWrapper = styled('div')({
  color: theme.colors.primary.main,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '40px',
  height: '40px',
  borderRadius: theme.radius.md,
  backgroundColor: theme.colors.background.subtle,
  flexShrink: 0,
});

const Title = styled('h4')({
  color: theme.colors.primary.dark,
  fontSize: theme.typography.subtitle1.fontSize,
  fontWeight: theme.typography.subtitle1.fontWeight,
  margin: 0,
});

const FeatureCard = ({ icon, title, ...props }) => {
  return (
    <Card interactive padding={theme.spacing.md} {...props}>
      <ContentWrapper>
        <IconWrapper>
          {icon}
        </IconWrapper>
        <Title>{title}</Title>
      </ContentWrapper>
    </Card>
  );
};

export default FeatureCard;

