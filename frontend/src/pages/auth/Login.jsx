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

const Login = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    try {
      setError(null);
      setLoading(true);
      const response = await loginUser(data);
      if (response.success) {
        const { token, role, id, fullName, email, status } = response.data;
        localStorage.setItem('token', token);
        localStorage.setItem('userRole', role);
        localStorage.setItem('userStatus', status);
        localStorage.setItem('user', JSON.stringify({ userId: id, fullName, email, role, status }));
        
        if (status === 'PENDING_VERIFICATION') {
          navigate('/pending-verification');
        } else {
          navigate(ROLE_HOME[role] || '/');
        }
      } else {
        setError(response.message || 'Login failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid credentials. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout variant="login" title="Welcome Back" subtitle="Sign in to continue to AI Telemedicine">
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
          <label style={labelStyle}>Email or Mobile</label>
          <input
            {...register('identifier', { required: 'This field is required' })}
            style={inputStyle}
            placeholder="Enter email or mobile"
            autoComplete="username"
            onFocus={e => e.target.style.borderColor = 'rgba(255,255,255,0.75)'}
            onBlur={e => e.target.style.borderColor = 'rgba(255,255,255,0.35)'}
          />
          {errors.identifier && (
            <p style={{ color: '#fca5a5', fontSize: 12, margin: '4px 0 0' }}>{errors.identifier.message}</p>
          )}
        </div>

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
          {loading ? 'Signing in…' : 'Sign In'}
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
