import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Card from './Card';

const CardContent = styled('div')({
  display: 'flex',
  alignItems: 'flex-start',
  gap: theme.spacing.md,
});

const IconWrapper = styled('div')({
  color: theme.colors.secondary.main,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  width: '56px',
  height: '56px',
  borderRadius: theme.radius.round,
  backgroundColor: theme.colors.secondary.main + '1A', // 10% opacity
  flexShrink: 0,
});

const TextContent = styled('div')({
  display: 'flex',
  flexDirection: 'column',
});

const Title = styled('h3')({
  color: theme.colors.primary.dark,
  fontSize: theme.typography.h5.fontSize,
  fontWeight: theme.typography.h5.fontWeight,
  marginBottom: theme.spacing.xs,
});

const Description = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.body2.fontSize,
  lineHeight: 1.4,
  margin: 0,
});

const ServiceCard = ({ icon, title, description, ...props }) => {
  return (
    <Card interactive topBorder padding={theme.spacing.lg} {...props}>
      <CardContent>
        <IconWrapper>
          {icon}
        </IconWrapper>
        <TextContent>
          <Title>{title}</Title>
          <Description>{description}</Description>
        </TextContent>
      </CardContent>
    </Card>
  );
};

export default ServiceCard;
