import React, { useState, useRef, useEffect } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Activity, Bell } from 'lucide-react';
import NotificationDropdown from '../dashboard/NotificationDropdown';
import ProfileDropdown from '../dashboard/ProfileDropdown';
import SyncStatusIndicator from '../common/SyncStatusIndicator';
import api from '../../services/api';

const NavContainer = styled('nav')({
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  zIndex: 1000,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: `0 ${theme.spacing.xl}`,
  height: '70px',
  backgroundColor: theme.colors.background.paper,
  boxShadow: theme.shadows.sm,
});

const LeftSection = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.xl,
});

const Logo = styled(Link)({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  fontSize: theme.typography.h5.fontSize,
  fontWeight: theme.typography.h5.fontWeight,
  color: theme.colors.primary.main,
  textDecoration: 'none',
});

const NavLinks = styled('div')({
  display: 'none',
  alignItems: 'center',
  gap: theme.spacing.lg,
  [theme.breakpoints.laptop]: {
    display: 'flex',
  },
});

const StyledNavLink = styled(Link)(({ active }) => ({
  color: active ? theme.colors.primary.main : theme.colors.text.secondary,
  fontWeight: active ? 600 : theme.typography.subtitle2.fontWeight,
  fontSize: theme.typography.subtitle2.fontSize,
  textDecoration: 'none',
  padding: `${theme.spacing.sm} 0`,
  borderBottom: active ? `2px solid ${theme.colors.primary.main}` : '2px solid transparent',
  transition: 'all 0.2s',
  '&:hover': {
    color: theme.colors.primary.main,
  },
}));

const RightSection = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.lg,
});

const IconButton = styled('button')({
  background: 'none',
  border: 'none',
  color: theme.colors.text.secondary,
  cursor: 'pointer',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing.xs,
  borderRadius: '50%',
  transition: 'background-color 0.2s',
  '&:hover': {
    backgroundColor: theme.colors.background.subtle,
    color: theme.colors.primary.main,
  }
});

const Badge = styled('div')({
  position: 'absolute',
  top: '0',
  right: '0',
  width: '18px',
  height: '18px',
  borderRadius: '50%',
  backgroundColor: theme.colors.error.main,
  color: theme.colors.error.contrastText,
  fontSize: '10px',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 'bold',
});

const ProfileToggle = styled('button')({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.sm,
  background: 'none',
  border: 'none',
  cursor: 'pointer',
  padding: theme.spacing.xs,
  borderRadius: theme.radius.md,
  transition: 'background-color 0.2s',
  '&:hover': {
    backgroundColor: theme.colors.background.subtle,
  }
});

const Avatar = styled('div')({
  width: '36px',
  height: '36px',
  borderRadius: '50%',
  backgroundColor: theme.colors.primary.light,
  color: theme.colors.primary.contrastText,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontWeight: 'bold',
  fontSize: '16px',
});

const ProfileName = styled('span')({
  fontWeight: 600,
  color: theme.colors.text.primary,
  display: 'none',
  [theme.breakpoints.tablet]: {
    display: 'block',
  }
});

const TopNavbar = ({ user }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const response = await api.get('/notifications');
        if (response && response.data) {
          const raw = Array.isArray(response.data) ? response.data : (response.data.data || []);
          if (Array.isArray(raw)) {
            const formatted = raw.map(n => ({
              id: n.id,
              title: n.title,
              message: n.message,
              unread: !n.read,
              time: n.createdAt ? new Date(n.createdAt).toLocaleString() : '',
            }));
            setNotifications(formatted);
            setUnreadCount(formatted.filter(n => n.unread).length);
          }
        }
      } catch (error) {
        console.error('Failed to fetch notifications', error);
      }
    };
    fetchNotifications();

    const handleSingleRead = (e) => {
      const { id } = e.detail;
      setNotifications(prev => {
        const updated = prev.map(n => n.id === id ? { ...n, unread: false } : n);
        setUnreadCount(updated.filter(n => n.unread).length);
        return updated;
      });
    };
    const handleAllRead = () => {
      setNotifications(prev => {
        const updated = prev.map(n => ({ ...n, unread: false }));
        setUnreadCount(0);
        return updated;
      });
    };

    window.addEventListener('notification-read', handleSingleRead);
    window.addEventListener('notifications-read-all', handleAllRead);

    return () => {
      window.removeEventListener('notification-read', handleSingleRead);
      window.removeEventListener('notifications-read-all', handleAllRead);
    };
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    navigate('/login');
  };

  const role = user?.role || localStorage.getItem('userRole') || 'PATIENT';
  let navItems = [];

  if (role === 'DOCTOR') {
    navItems = [
      { name: 'Dashboard',    path: '/doctor/dashboard'    },
      { name: 'My Patients',  path: '/doctor/dashboard'    },
      { name: 'Appointments', path: '/doctor/appointments' },
      { name: 'Schedule',     path: '/doctor/schedule'     },
      { name: 'Audit Logs',   path: '/doctor/audit-logs'   },
    ];
  } else if (role === 'HEALTH_WORKER') {
    navItems = [
      { name: 'Dashboard',     path: '/health-worker/dashboard'      },
      { name: 'Visit Requests',path: '/health-worker/visit-requests'  },
      { name: 'Daily Planner', path: '/health-worker/daily-planner'   },
    ];
  } else if (role === 'PHARMACY') {
    navItems = [
      { name: 'Dashboard', path: '/pharmacy/dashboard' },
    ];
  } else if (role === 'ADMIN') {
    navItems = [
      { name: 'Dashboard', path: '/admin/dashboard' },
    ];
  } else {
    // PATIENT
    navItems = [
      { name: 'Dashboard',      path: '/patient/dashboard'     },
      { name: 'Health Records', path: '/patient/health-records' },
      { name: 'Wearables',      path: '/patient/wearables' },
      { name: 'Appointments',   path: '/patient/appointments'   },
      { name: 'Consultations',  path: '/patient/consultations'  },
      { name: 'Prescriptions',  path: '/patient/prescriptions'  },
      { name: 'Health Worker',  path: '/patient/health-worker'  },
      { name: 'Pharmacy',       path: '/patient/pharmacy'       },
      { name: 'Notifications',  path: '/patient/notifications'  },
    ];
  }

  const logoPath = {
    DOCTOR: '/doctor/dashboard',
    HEALTH_WORKER: '/health-worker/dashboard',
    PHARMACY: '/pharmacy/dashboard',
    ADMIN: '/admin/dashboard',
  }[role] || '/patient/dashboard';

  const currentPath = location.pathname;

  return (
    <NavContainer>
      <LeftSection>
        <Logo to={logoPath}>
          <Activity size={28} />
          TeleMed
        </Logo>
        <NavLinks>
          {navItems.map((item) => (
            <StyledNavLink 
              key={item.name} 
              to={item.path} 
              active={currentPath === item.path ? 1 : 0}
            >
              {item.name}
            </StyledNavLink>
          ))}
        </NavLinks>
      </LeftSection>

      <RightSection>
        <SyncStatusIndicator />

        <div style={{ position: 'relative' }} ref={notifRef}>
          <IconButton onClick={() => {
            setShowNotifications(!showNotifications);
            setShowProfile(false);
          }}>
            <Bell size={24} />
            {unreadCount > 0 && <Badge>{unreadCount}</Badge>}
          </IconButton>
          {showNotifications && (
            <NotificationDropdown 
              notifications={notifications.filter(n => n.unread)} 
              onClose={() => setShowNotifications(false)}
              onMarkAllRead={async () => {
                try {
                  await api.put('/notifications/read-all');
                  setNotifications(notifications.map(n => ({...n, unread: false})));
                  setUnreadCount(0);
                  window.dispatchEvent(new Event('notifications-read-all'));
                } catch (err) {
                  console.error(err);
                }
              }}
              onMarkRead={async (id) => {
                try {
                  await api.put(`/notifications/${id}/read`);
                  setNotifications(notifications.map(n => n.id === id ? {...n, unread: false} : n));
                  setUnreadCount(prev => prev > 0 ? prev - 1 : 0);
                  window.dispatchEvent(new CustomEvent('notification-read', { detail: { id } }));
                } catch (err) {
                  console.error(err);
                }
              }}
            />
          )}
        </div>

        <div style={{ position: 'relative' }} ref={profileRef}>
          <ProfileToggle onClick={() => {
            setShowProfile(!showProfile);
            setShowNotifications(false);
          }}>
            <Avatar>{user?.fullName ? user.fullName.charAt(0) : 'U'}</Avatar>
            <ProfileName>{user?.fullName || 'Patient'}</ProfileName>
          </ProfileToggle>
          {showProfile && (
            <ProfileDropdown user={user} onLogout={handleLogout} />
          )}
        </div>
      </RightSection>
    </NavContainer>
  );
};

export default TopNavbar;
