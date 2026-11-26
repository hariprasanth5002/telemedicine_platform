import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import AuthLayout from '../../components/layout/AuthLayout';
import { loginUser } from '../../services/api';
import { ROLE_HOME } from '../../utils/auth';

const inputStyle = {
  width: '100%',
  padding: '13px 16px',
  borderRadius: 10,
  border: '1.5px solid rgba(255,255,255,0.35)',
  background: 'rgba(255,255,255,0.18)',
  color: '#fff',
  fontSize: 14.5,
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s, background 0.2s',
  fontFamily: 'inherit',
};

const labelStyle = {
  display: 'block',
  color: 'rgba(255,255,255,0.80)',
  fontSize: 12.5,
  fontWeight: 600,
  marginBottom: 6,
  letterSpacing: 0.3,
};

const tabButtonStyle = (active) => ({
  flex: 1,
  padding: '10px 14px',
  borderRadius: 8,
  border: active ? '1.5px solid rgba(255,255,255,0.6)' : '1.5px solid rgba(255,255,255,0.2)',
  background: active ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.08)',
  color: active ? '#fff' : 'rgba(255,255,255,0.7)',
  fontWeight: active ? 700 : 500,
  fontSize: 13,
  cursor: 'pointer',
  transition: 'all 0.2s',
  fontFamily: 'inherit',
});

const Login = () => {
  const { register, handleSubmit, setValue, formState: { errors } } = useForm();
  const [loginMethod, setLoginMethod] = useState('email'); // 'email' | 'patientId'
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleMethodChange = (method) => {
    setLoginMethod(method);
    setError(null);
    setValue('identifier', '');
    setValue('password', '');
  };

  // Auto-uppercase Patient ID as user types
  const handlePatientIdChange = (e) => {
    const upper = e.target.value.toUpperCase();
    setValue('identifier', upper);
  };

  const onSubmit = async (data) => {
    try {
      setError(null);
      setLoading(true);
      
      const payload = {
        identifier: data.identifier?.trim(),
        password: loginMethod === 'patientId' ? undefined : data.password,
      };

      const response = await loginUser(payload);
      if (response.success) {
        const { token, role, id, fullName, email, status, patientId } = response.data;
        localStorage.setItem('token', token);
        localStorage.setItem('userRole', role);
        localStorage.setItem('userStatus', status);
        localStorage.setItem('user', JSON.stringify({ userId: id, fullName, email, role, status, patientId }));
        
        if (status === 'PENDING_VERIFICATION') {
          navigate('/pending-verification');
        } else {
          navigate(ROLE_HOME[role] || '/');
        }
      } else {
        setError(response.message || 'Login failed');
      }
    } catch (err) {
      if (loginMethod === 'patientId') {
        setError(err.response?.data?.message || 'Patient ID not found. Please verify your Patient ID or ask your health worker.');
      } else {
        setError(err.response?.data?.message || 'Invalid credentials. Please verify your email and password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout variant="login" title="Welcome Back" subtitle="Sign in to continue to AI Telemedicine">
      {/* Login Mode Selector: Email/Mobile vs Permanent Patient ID */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
        <button
          type="button"
          onClick={() => handleMethodChange('email')}
          style={tabButtonStyle(loginMethod === 'email')}
        >
          ✉️ Email / Mobile
        </button>
        <button
          type="button"
          onClick={() => handleMethodChange('patientId')}
          style={tabButtonStyle(loginMethod === 'patientId')}
        >
          🆔 Patient ID (No Password)
        </button>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {error && (
          <div style={{
            background: 'rgba(220,38,38,0.25)', border: '1px solid rgba(252,165,165,0.4)',
            borderRadius: 8, padding: '10px 14px', color: '#fecaca', fontSize: 13,
          }}>
            {error}
          </div>
        )}

        <div>
          <label style={labelStyle}>
            {loginMethod === 'patientId' ? 'Patient ID' : 'Email Address or Mobile'}
          </label>
          <input
            {...register('identifier', {
              required: loginMethod === 'patientId' ? 'Patient ID is required' : 'Email or Mobile is required',
              validate: loginMethod === 'patientId'
                ? (v) => /^PAT-[A-Z0-9]{6,12}$/i.test((v || '').trim())
                    || 'Invalid format. Patient ID looks like PAT-XXXXXXXX (e.g. PAT-7K4M9X2Q)'
                : undefined,
            })}
            style={inputStyle}
            placeholder={loginMethod === 'patientId' ? 'e.g. PAT-7K4M9X2Q' : 'Enter email or mobile'}
            autoComplete="off"
            autoCapitalize={loginMethod === 'patientId' ? 'characters' : 'none'}
            spellCheck={false}
            {...(loginMethod === 'patientId' ? { onChange: handlePatientIdChange } : {})}
            onFocus={e => e.target.style.borderColor = 'rgba(255,255,255,0.75)'}
            onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.35)'}
          />
          {errors.identifier && (
            <p style={{ color: '#fca5a5', fontSize: 12, margin: '4px 0 0' }}>{errors.identifier.message}</p>
          )}
          {loginMethod === 'patientId' && (
            <div style={{
              marginTop: 8,
              padding: '8px 12px',
              borderRadius: 8,
              background: 'rgba(56, 189, 248, 0.15)',
              border: '1px solid rgba(56, 189, 248, 0.3)',
              fontSize: '0.8rem',
              color: '#bae6fd',
              display: 'flex',
              alignItems: 'center',
              gap: 6
            }}>
              <span>💡</span>
              <span><strong>Passwordless Access:</strong> Enter your 8-character Patient ID (issued at registration) to sign in directly without a password.</span>
            </div>
          )}
        </div>

        {/* Password input shown ONLY for Email / Mobile login */}
        {loginMethod === 'email' && (
          <div>
            <label style={labelStyle}>Password</label>
            <input
              {...register('password', { required: 'Password is required' })}
              type="password"
              style={inputStyle}
              placeholder="Enter your password"
              autoComplete="current-password"
              onFocus={e => e.target.style.borderColor = 'rgba(255,255,255,0.75)'}
              onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.35)'}
            />
            {errors.password && (
              <p style={{ color: '#fca5a5', fontSize: 12, margin: '4px 0 0' }}>{errors.password.message}</p>
            )}
          </div>
        )}

        <motion.button
          type="submit"
          disabled={loading}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.98 }}
          style={{
            marginTop: 4,
            padding: '14px',
            borderRadius: 10,
            border: 'none',
            background: loading
              ? 'rgba(255,255,255,0.3)'
              : 'linear-gradient(135deg, #0057a0, #00b4d8)',
            color: '#fff',
            fontSize: 15,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            letterSpacing: 0.5,
            boxShadow: '0 4px 16px rgba(0,87,160,0.5)',
            transition: 'background 0.2s',
            fontFamily: 'inherit',
          }}
        >
          {loading ? 'Signing in…' : (loginMethod === 'patientId' ? 'Sign In with Patient ID →' : 'Sign In with Email / Mobile')}
        </motion.button>

        <p style={{ textAlign: 'center', color: 'rgba(255,255,255,0.70)', fontSize: 13.5, margin: 0 }}>
          Don't have an account?{' '}
          <RouterLink to="/get-started" style={{ color: '#7dd3fc', fontWeight: 600, textDecoration: 'none' }}>
            Register here
          </RouterLink>
        </p>
      </form>
    </AuthLayout>
  );
};

export default Login;
