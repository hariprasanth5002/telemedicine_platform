import React from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { User, Settings, Shield, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const DropdownContainer = styled(motion.div)({
  position: 'absolute',
  top: '60px',
  right: '0',
  width: '240px',
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadows.lg,
  zIndex: 1001,
  overflow: 'hidden',
  border: `1px solid ${theme.colors.divider}`,
  display: 'flex',
  flexDirection: 'column',
});

const UserHeader = styled('div')({
  padding: theme.spacing.md,
  borderBottom: `1px solid ${theme.colors.divider}`,
  backgroundColor: theme.colors.background.subtle,
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
});

const AvatarPlaceholder = styled('div')({
  width: '40px',
  height: '40px',
  borderRadius: '50%',
  backgroundColor: theme.colors.primary.main,
  color: theme.colors.primary.contrastText,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 'bold',
  fontSize: '18px',
});

const UserInfo = styled('div')({
  display: 'flex',
  flexDirection: 'column',
});

const MenuItem = styled('button')({
  padding: theme.spacing.md,
  background: 'none',
  border: 'none',
  textAlign: 'left',
  width: '100%',
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  cursor: 'pointer',
  fontSize: theme.typography.body2.fontSize,
  color: theme.colors.text.primary,
  '&:hover': {
    backgroundColor: theme.colors.background.subtle,
    color: theme.colors.primary.main,
  }
});

const Divider = styled('div')({
  height: '1px',
  backgroundColor: theme.colors.divider,
});

const ProfileDropdown = ({ user, onLogout }) => {
  const navigate = useNavigate();

  const handleNavigation = (path) => {
    navigate(path);
  };

  const rolePrefix = {
    PATIENT: 'patient',
    DOCTOR: 'doctor',
    HEALTH_WORKER: 'health-worker',
    PHARMACY: 'pharmacy',
    ADMIN: 'admin',
  }[user?.role] || 'patient';

  const initial = user?.fullName ? user.fullName.charAt(0) : 'U';

  return (
    <AnimatePresence>
      <DropdownContainer
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
      >
        <UserHeader>
          <AvatarPlaceholder>{initial}</AvatarPlaceholder>
          <UserInfo>
            <span style={{ fontWeight: 600, color: theme.colors.text.primary }}>{user?.fullName || 'Patient'}</span>
            <span style={{ fontSize: '12px', color: theme.colors.text.secondary }}>{user?.email || 'patient@example.com'}</span>
          </UserInfo>
        </UserHeader>
        
        <MenuItem onClick={() => handleNavigation(`/${rolePrefix}/profile`)}>
          <User size={18} /> My Profile
        </MenuItem>
        <MenuItem onClick={() => handleNavigation(`/${rolePrefix}/profile`)}>
          <Settings size={18} /> Account Settings
        </MenuItem>
        <MenuItem onClick={() => handleNavigation(`/${rolePrefix}/profile`)}>
          <Shield size={18} /> Change Password
        </MenuItem>
        
        <Divider />
        
        <MenuItem onClick={onLogout} style={{ color: theme.colors.error.main }}>
          <LogOut size={18} /> Logout
        </MenuItem>
      </DropdownContainer>
    </AnimatePresence>
  );
};

export default ProfileDropdown;
