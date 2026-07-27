import React from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import AuthLayout from '../../components/layout/AuthLayout';
import { logout } from '../../utils/auth';

const PendingVerification = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <AuthLayout variant="login" title="Account Pending Verification" subtitle="Your documents are being reviewed">
      <div style={{ textAlign: 'center', color: 'rgba(255,255,255,0.85)', fontSize: 15, lineHeight: 1.6, padding: '20px 0' }}>
        <p style={{ marginBottom: 20 }}>
          Thank you for registering. Your account is currently under review by our administration team.
          This process usually takes 24-48 hours.
        </p>
        <p style={{ marginBottom: 30 }}>
          Once your credentials and certificates have been successfully verified, you will be granted full access to the platform.
        </p>

        <motion.button
          onClick={handleLogout}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          style={{
            padding: '12px 24px',
            borderRadius: 8,
            border: 'none',
            background: 'rgba(255,255,255,0.15)',
            color: '#fff',
            fontSize: 14,
            fontWeight: 600,
            cursor: 'pointer',
            transition: 'background 0.2s',
          }}
          onMouseEnter={e => e.target.style.background = 'rgba(255,255,255,0.25)'}
          onMouseLeave={e => e.target.style.background = 'rgba(255,255,255,0.15)'}
        >
          Return to Login
        </motion.button>
      </div>
    </AuthLayout>
  );
};

export default PendingVerification;
