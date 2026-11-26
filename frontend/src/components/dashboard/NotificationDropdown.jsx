import React, { useState } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Check, Trash2 } from 'lucide-react';
import EmptyState from '../common/EmptyState';

const DropdownContainer = styled(motion.div)({
  position: 'absolute',
  top: '60px',
  right: '0',
  width: '320px',
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.md,
  boxShadow: theme.shadows.lg,
  zIndex: 1001,
  overflow: 'hidden',
  border: `1px solid ${theme.colors.divider}`,
});

const Header = styled('div')({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: theme.spacing.md,
  borderBottom: `1px solid ${theme.colors.divider}`,
  backgroundColor: theme.colors.background.subtle,
});

const Title = styled('h4')({
  margin: 0,
  fontSize: theme.typography.subtitle1.fontSize,
  fontWeight: theme.typography.subtitle1.fontWeight,
  color: theme.colors.primary.dark,
});

const ActionButton = styled('button')({
  background: 'none',
  border: 'none',
  color: theme.colors.primary.main,
  fontSize: theme.typography.caption.fontSize,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '4px',
  '&:hover': {
    textDecoration: 'underline',
  }
});

const NotificationList = styled('div')({
  maxHeight: '300px',
  overflowY: 'auto',
  display: 'flex',
  flexDirection: 'column',
});

const NotificationItem = styled('div')(({ unread }) => ({
  padding: theme.spacing.md,
  borderBottom: `1px solid ${theme.colors.divider}`,
  backgroundColor: unread ? `${theme.colors.primary.main}0A` : 'transparent',
  display: 'flex',
  gap: theme.spacing.sm,
  cursor: 'pointer',
  '&:hover': {
    backgroundColor: theme.colors.background.subtle,
  },
  '&:last-child': {
    borderBottom: 'none',
  }
}));

const NotificationDropdown = ({ notifications = [], onClose, onMarkAllRead, onMarkRead }) => {
  return (
    <AnimatePresence>
      <DropdownContainer
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -10 }}
      >
        <Header>
          <Title>Notifications</Title>
          {notifications.length > 0 && (
            <ActionButton onClick={onMarkAllRead}>
              <Check size={14} /> Mark all read
            </ActionButton>
          )}
        </Header>
        <NotificationList>
          {notifications.length === 0 ? (
            <div style={{ padding: theme.spacing.md }}>
              <EmptyState 
                icon={<Bell size={32} />} 
                title="All caught up!" 
                message="No new notifications at the moment." 
              />
            </div>
          ) : (
            notifications.map((notif) => (
              <NotificationItem key={notif.id} unread={notif.unread}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ fontWeight: 600, fontSize: theme.typography.body2.fontSize, color: theme.colors.text.primary }}>
                      {notif.title}
                    </div>
                    {notif.unread && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); onMarkRead && onMarkRead(notif.id); }}
                        style={{ background: 'none', border: 'none', color: theme.colors.primary.main, fontSize: '0.75rem', cursor: 'pointer', padding: '2px 4px', display: 'flex', alignItems: 'center', gap: '2px' }}
                        title="Mark as read"
                      >
                        <Check size={14} /> Read
                      </button>
                    )}
                  </div>
                  <div style={{ fontSize: theme.typography.caption.fontSize, color: theme.colors.text.secondary, marginTop: '4px' }}>
                    {notif.message}
                  </div>
                  <div style={{ fontSize: '11px', color: theme.colors.text.disabled, marginTop: '8px' }}>
                    {notif.time}
                  </div>
                </div>
              </NotificationItem>
            ))
          )}
        </NotificationList>
      </DropdownContainer>
    </AnimatePresence>
  );
};

export default NotificationDropdown;
