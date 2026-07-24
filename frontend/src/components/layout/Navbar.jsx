import React, { useState, useEffect } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import Button from '../common/Button';
import { Menu, X, Activity } from 'lucide-react';

const NavContainer = styled(motion.nav)(({ scrolled }) => ({
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: `${theme.spacing.md} ${theme.spacing.xl}`,
  backgroundColor: scrolled ? theme.colors.background.paper : 'transparent',
  boxShadow: scrolled ? theme.shadows.nav : theme.shadows.none,
  transition: `all ${theme.animations.transition.duration}s ${theme.animations.transition.ease}`,
}));

const Logo = styled(Link)({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  fontSize: theme.typography.h5.fontSize,
  fontWeight: theme.typography.h5.fontWeight,
  color: theme.colors.primary.main,
});

const DesktopMenu = styled('div')({
  display: 'none',
  alignItems: 'center',
  gap: theme.spacing.lg,
  [theme.breakpoints.laptop]: {
    display: 'flex',
  },
});

const NavLink = styled('a')(({ scrolled }) => ({
  color: scrolled ? theme.colors.text.primary : theme.colors.primary.dark,
  fontWeight: theme.typography.subtitle2.fontWeight,
  fontSize: theme.typography.subtitle2.fontSize,
  transition: `color 0.2s`,
  '&:hover': {
    color: theme.colors.primary.main,
  },
}));

const ActionGroup = styled('div')({
  display: 'none',
  alignItems: 'center',
  gap: theme.spacing.md,
  [theme.breakpoints.laptop]: {
    display: 'flex',
  },
});

const MobileToggle = styled('button')({
  display: 'block',
  background: 'none',
  color: theme.colors.primary.main,
  [theme.breakpoints.laptop]: {
    display: 'none',
  },
});

const MobileMenu = styled(motion.div)({
  position: 'fixed',
  top: '72px',
  left: 0,
  right: 0,
  backgroundColor: theme.colors.background.paper,
  padding: theme.spacing.lg,
  boxShadow: theme.shadows.md,
  display: 'flex',
  flexDirection: 'column',
  gap: theme.spacing.md,
});

const Navbar = () => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '#home' },
    { name: 'About', href: '#about' },
    { name: 'Services', href: '#services' },
    { name: 'FAQ', href: '#faq' },
    { name: 'Contact', href: '#contact' },
  ];

  return (
    <NavContainer scrolled={scrolled} initial={{ y: -100 }} animate={{ y: 0 }} transition={{ duration: 0.5 }}>
      <Logo to="/">
        <Activity size={28} />
        TeleMed Rural
      </Logo>

      <DesktopMenu>
        {navLinks.map((link) => (
          <NavLink key={link.name} href={link.href} scrolled={scrolled}>
            {link.name}
          </NavLink>
        ))}
      </DesktopMenu>

      <ActionGroup>
        <Button variant="outlined" color="primary" onClick={() => navigate('/login')}>
          Login
        </Button>
        <Button variant="contained" color="primary" onClick={() => navigate('/get-started')}>
          Get Started
        </Button>
      </ActionGroup>

      <MobileToggle onClick={() => setMobileOpen(!mobileOpen)}>
        {mobileOpen ? <X size={28} /> : <Menu size={28} />}
      </MobileToggle>

      <AnimatePresence>
        {mobileOpen && (
          <MobileMenu
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            {navLinks.map((link) => (
              <NavLink 
                key={link.name} 
                href={link.href} 
                scrolled={true}
                onClick={() => setMobileOpen(false)}
              >
                {link.name}
              </NavLink>
            ))}
            <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.sm, marginTop: theme.spacing.md }}>
              <Button variant="outlined" onClick={() => navigate('/login')}>Login</Button>
              <Button variant="contained" onClick={() => navigate('/get-started')}>Get Started</Button>
            </div>
          </MobileMenu>
        )}
      </AnimatePresence>
    </NavContainer>
  );
};

export default Navbar;
