import React from 'react';
import { motion } from 'framer-motion';

/* ─────────────────────────────────────────────────────────────
   REGISTRATION LAYOUT
   • Full-viewport, no body scroll
   • Left: image fills entire height (fixed)
   • Right: form panel scrolls independently
──────────────────────────────────────────────────────────────*/
const RegistrationLayout = ({ children, title, subtitle, backgroundImage }) => (
  <div style={{
    display: 'flex',
    height: '100vh',
    width: '100vw',
    overflow: 'hidden',
    position: 'fixed',
    top: 0,
    left: 0,
  }}>
    {/* Left – fixed image panel */}
    <div style={{
      flex: '0 0 42%',
      backgroundImage: `url(${backgroundImage})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center top',
      position: 'relative',
    }}>
      {/* dark overlay */}
      <div style={{
        position: 'absolute', inset: 0,
        background: 'linear-gradient(135deg, rgba(0,87,160,0.55) 0%, rgba(0,0,0,0.35) 100%)',
      }} />
      {/* branding on image */}
      <div style={{
        position: 'absolute', bottom: 40, left: 36, right: 36, color: '#fff',
      }}>
        <div style={{ fontSize: 13, fontWeight: 600, letterSpacing: 3, textTransform: 'uppercase', opacity: 0.75, marginBottom: 8 }}>
          AI Telemedicine
        </div>
        <div style={{ fontSize: 28, fontWeight: 700, lineHeight: 1.3 }}>
          Healthcare for<br />Every Corner of India
        </div>
      </div>
    </div>

    {/* Right – scrollable form panel */}
    <div style={{
      flex: 1,
      overflowY: 'auto',
      backgroundColor: '#f4f7fb',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      padding: '48px 24px',
    }}>
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        style={{ width: '100%', maxWidth: 520 }}
      >
        {/* Header */}
        <div style={{ marginBottom: 28, textAlign: 'center' }}>
          <h1 style={{
            margin: 0, fontSize: 28, fontWeight: 800,
            color: '#0057a0', letterSpacing: -0.5,
          }}>{title}</h1>
          {subtitle && (
            <p style={{ margin: '8px 0 0', fontSize: 14, color: '#6b7280' }}>{subtitle}</p>
          )}
        </div>

        {/* Card */}
        <div style={{
          background: '#ffffff',
          borderRadius: 16,
          boxShadow: '0 4px 32px rgba(0,87,160,0.10)',
          padding: '32px 32px 28px',
        }}>
          {children}
        </div>
      </motion.div>
    </div>
  </div>
);

/* ─────────────────────────────────────────────────────────────
   LOGIN LAYOUT
   • Full-viewport background image
   • Centered blurred glassmorphism floating card + animation
──────────────────────────────────────────────────────────────*/
import LoginBg from '../../assets/images/LoginBackground.jpeg';

const floatAnim = {
  animate: {
    y: [0, -10, 0],
    transition: { duration: 3.5, repeat: Infinity, ease: 'easeInOut' },
  },
};

const LoginLayout = ({ children, title, subtitle }) => (
  <div style={{
    minHeight: '100vh',
    width: '100vw',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundImage: `url(${LoginBg})`,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    position: 'relative',
  }}>
    {/* full-page overlay */}
    <div style={{
      position: 'absolute', inset: 0,
      background: 'linear-gradient(135deg, rgba(0,60,130,0.60) 0%, rgba(0,0,0,0.45) 100%)',
    }} />

    {/* Floating glass card */}
    <motion.div
      initial={{ opacity: 0, scale: 0.92, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      style={{ position: 'relative', zIndex: 10, width: '100%', maxWidth: 440, margin: '0 16px' }}
    >
      <motion.div
        variants={floatAnim}
        animate="animate"
        style={{
          background: 'rgba(255,255,255,0.15)',
          backdropFilter: 'blur(22px)',
          WebkitBackdropFilter: 'blur(22px)',
          borderRadius: 24,
          border: '1px solid rgba(255,255,255,0.28)',
          boxShadow: '0 20px 60px rgba(0,0,0,0.35), 0 0 0 1px rgba(255,255,255,0.1) inset',
          padding: '44px 40px 36px',
        }}
      >
        {/* Logo mark */}
        <div style={{ textAlign: 'center', marginBottom: 28 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 56, height: 56, borderRadius: '50%',
            background: 'linear-gradient(135deg, #0057a0, #00b4d8)',
            boxShadow: '0 8px 20px rgba(0,87,160,0.4)',
            marginBottom: 16,
          }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
          </div>
          <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, color: '#fff', letterSpacing: -0.3 }}>
            {title}
          </h1>
          {subtitle && (
            <p style={{ margin: '8px 0 0', fontSize: 13.5, color: 'rgba(255,255,255,0.72)' }}>
              {subtitle}
            </p>
          )}
        </div>

        {children}
      </motion.div>
    </motion.div>
  </div>
);

/* ─────────────────────────────────────────────────────────────
   EXPORTED WRAPPER – chooses layout by `variant` prop
──────────────────────────────────────────────────────────────*/
const AuthLayout = ({ children, title, subtitle, variant = 'registration', backgroundImage }) => {
  if (variant === 'login') {
    return <LoginLayout title={title} subtitle={subtitle}>{children}</LoginLayout>;
  }
  return <RegistrationLayout title={title} subtitle={subtitle} backgroundImage={backgroundImage}>{children}</RegistrationLayout>;
};

export default AuthLayout;
