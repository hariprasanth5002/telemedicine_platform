import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import AuthLayout from '../../components/layout/AuthLayout';
import { registerPatient } from '../../services/api';
import PatientBg from '../../assets/images/PatientBackground.jpeg';

/* ── shared field styles ─────────────────────────────────── */
const inputStyle = {
  width: '100%',
  padding: '11px 14px',
  borderRadius: 8,
  border: '1.5px solid #d1d5db',
  background: '#f9fafb',
  color: '#111827',
  fontSize: 14,
  outline: 'none',
  boxSizing: 'border-box',
  fontFamily: 'inherit',
  transition: 'border-color 0.2s, background 0.2s',
};

const labelStyle = {
  display: 'block',
  color: '#374151',
  fontSize: 12.5,
  fontWeight: 600,
  marginBottom: 5,
};

const errorStyle = { color: '#dc2626', fontSize: 11.5, margin: '3px 0 0' };

const Field = ({ label, children, error }) => (
  <div style={{ marginBottom: 4 }}>
    <label style={labelStyle}>{label}</label>
    {children}
    {error && <p style={errorStyle}>{error}</p>}
  </div>
);

const GENDER_OPTIONS = ['Male', 'Female', 'Other'];

const PatientRegistration = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    try {
      setError(null);
      setLoading(true);
      const response = await registerPatient(data);
      if (response.success) {
        setSuccess(true);
        setTimeout(() => navigate('/login'), 3000);
      } else {
        setError(response.message || 'Registration failed');
      }
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title="Patient Registration" subtitle="Create an account to consult with doctors" backgroundImage={PatientBg}>
      {success ? (
        <div style={{
          textAlign: 'center', padding: '24px 0',
          color: '#059669', fontSize: 16, fontWeight: 600,
        }}>
          ✅ Registration successful! Redirecting to login…
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)}>
          {error && (
            <div style={{
              background: '#fef2f2', border: '1px solid #fca5a5',
              borderRadius: 8, padding: '10px 14px', color: '#dc2626',
              fontSize: 13, marginBottom: 16,
            }}>{error}</div>
          )}

          <Field label="Full Name" error={errors.fullName?.message}>
            <input {...register('fullName', { required: 'Required' })} style={inputStyle} placeholder="Dr. Ravi Kumar" />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Email" error={errors.email?.message}>
              <input {...register('email', { required: 'Required', pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: 'Invalid email' } })} type="email" style={inputStyle} placeholder="you@example.com" />
            </Field>
            <Field label="Mobile Number" error={errors.mobile?.message}>
              <input {...register('mobile', { required: 'Required', pattern: { value: /^[0-9]{10}$/, message: 'Must be 10 digits' } })} style={inputStyle} placeholder="9876543210" />
            </Field>
          </div>

          <Field label="Password" error={errors.password?.message}>
            <input {...register('password', { required: 'Required', minLength: { value: 6, message: 'Min 6 chars' } })} type="password" style={inputStyle} placeholder="••••••••" />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            {/* ── Date of Birth: label always above, no overlap ── */}
            <Field label="Date of Birth" error={errors.dateOfBirth?.message}>
              <input
                {...register('dateOfBirth', { required: 'Required' })}
                type="date"
                style={inputStyle}
                max={new Date().toISOString().split('T')[0]}
              />
            </Field>

            <Field label="Gender" error={errors.gender?.message}>
              <select
                {...register('gender', { required: 'Required' })}
                style={{ ...inputStyle, cursor: 'pointer' }}
              >
                <option value="">Select gender</option>
                {GENDER_OPTIONS.map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </Field>
          </div>

          <Field label="Address" error={errors.address?.message}>
            <textarea
              {...register('address', { required: 'Required' })}
              style={{ ...inputStyle, resize: 'vertical', minHeight: 70 }}
              placeholder="Your full address"
            />
          </Field>

          <motion.button
            type="submit"
            disabled={loading}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            style={{
              width: '100%', marginTop: 8, padding: '13px',
              borderRadius: 10, border: 'none',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #0057a0, #00b4d8)',
              color: '#fff', fontSize: 15, fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(0,87,160,0.3)',
            }}
          >
            {loading ? 'Registering…' : 'Register as Patient'}
          </motion.button>

          <p style={{ textAlign: 'center', color: '#6b7280', fontSize: 13, marginTop: 16 }}>
            Already have an account?{' '}
            <RouterLink to="/login" style={{ color: '#0057a0', fontWeight: 600 }}>Sign In</RouterLink>
          </p>
        </form>
      )}
    </AuthLayout>
  );
};

export default PatientRegistration;
