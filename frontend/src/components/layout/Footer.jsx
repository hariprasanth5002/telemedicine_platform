import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import Container from '../common/Container';
import { Link } from 'react-router-dom';
import { Activity, Globe } from 'lucide-react';

const FooterWrapper = styled('footer')({
  backgroundColor: theme.colors.background.paper,
  padding: `${theme.spacing.xl} 0 ${theme.spacing.lg}`,
  borderTop: `1px solid ${theme.colors.divider}`,
});

const Grid = styled('div')({
  display: 'grid',
  gridTemplateColumns: '1fr',
  gap: theme.spacing.lg,
  marginBottom: theme.spacing.xl,
  [theme.breakpoints.tablet]: {
    gridTemplateColumns: '1fr 1fr 1fr',
  },
  [theme.breakpoints.laptop]: {
    gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr',
  },
});

const LogoArea = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.md,
});

const Logo = styled(Link)({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  fontSize: theme.typography.h5.fontSize,
  fontWeight: theme.typography.h5.fontWeight,
  color: theme.colors.primary.main,
});

const LogoText = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.body2.fontSize,
  maxWidth: '280px',
  margin: 0,
});

const LinkGroup = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.sm,
  borderLeft: `1px solid transparent`,
  [theme.breakpoints.laptop]: {
    borderLeft: `1px solid ${theme.colors.divider}`,
    paddingLeft: theme.spacing.lg,
  },
});

const GroupTitle = styled('h4')({
  color: theme.colors.primary.dark,
  fontSize: theme.typography.subtitle2.fontSize,
  fontWeight: theme.typography.subtitle2.fontWeight,
  marginBottom: theme.spacing.xs,
});

const FooterLink = styled('a')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.caption.fontSize,
  transition: 'color 0.2s',
  '&:hover': {
    color: theme.colors.primary.main,
  },
});

const SocialIcons = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.xs,
  marginTop: theme.spacing.sm,
});

const SocialLink = styled('a')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.caption.fontSize,
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.xs,
  transition: 'color 0.2s',
  '&:hover': {
    color: theme.colors.primary.main,
  },
});

const BottomBar = styled('div')({
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  borderTop: `1px solid ${theme.colors.divider}`,
  paddingTop: theme.spacing.md,
});

const Copyright = styled('p')({
  color: theme.colors.text.secondary,
  fontSize: theme.typography.caption.fontSize,
  margin: 0,
});

const Footer = () => {
  return (
    <FooterWrapper>
      <Container>
        <Grid>
          <LogoArea>
            <Logo to="/">
              <Activity size={24} />
              TeleMed Rural
            </Logo>
            <LogoText>
              An official initiative connecting rural communities with trusted healthcare professionals.
            </LogoText>
          </LogoArea>
          
          <LinkGroup>
            <GroupTitle>Quick Links</GroupTitle>
            <FooterLink href="#home">Home</FooterLink>
            <FooterLink href="#about">About Platform</FooterLink>
            <FooterLink href="#services">Healthcare Services</FooterLink>
            <FooterLink href="#faq">FAQ</FooterLink>
          </LinkGroup>

          <LinkGroup>
            <GroupTitle>Services</GroupTitle>
            <FooterLink href="#patients">For Patients</FooterLink>
            <FooterLink href="#doctors">For Doctors</FooterLink>
            <FooterLink href="#pharmacies">For Pharmacies</FooterLink>
            <FooterLink href="#workers">For Health Workers</FooterLink>
          </LinkGroup>

          <LinkGroup>
            <GroupTitle>Contact</GroupTitle>
            <FooterLink href="mailto:support@telemedrural.gov">support@telemedrural.gov</FooterLink>
            <FooterLink href="tel:+18001234567">1-800-123-4567</FooterLink>
            <FooterLink href="#privacy">Privacy Policy</FooterLink>
            <FooterLink href="#terms">Terms of Service</FooterLink>
          </LinkGroup>

          <LinkGroup>
            <GroupTitle>Follow Us</GroupTitle>
            <SocialIcons>
              <SocialLink href="#"><Globe size={14} /> Facebook</SocialLink>
              <SocialLink href="#"><Globe size={14} /> Twitter</SocialLink>
              <SocialLink href="#"><Globe size={14} /> Instagram</SocialLink>
            </SocialIcons>
          </LinkGroup>
        </Grid>

        <BottomBar>
          <Copyright>
            &copy; {new Date().getFullYear()} TeleMed Rural Healthcare Platform. All rights reserved.
          </Copyright>
        </BottomBar>
      </Container>
    </FooterWrapper>
  );
};

export default Footer;

