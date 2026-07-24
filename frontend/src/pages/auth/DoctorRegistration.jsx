import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import AuthLayout from '../../components/layout/AuthLayout';
import { registerDoctor } from '../../services/api';
import DoctorBg from '../../assets/images/DoctorBackground.jpeg';

const inputStyle = {
  width: '100%', padding: '11px 14px', borderRadius: 8,
  border: '1.5px solid #d1d5db', background: '#f9fafb',
  color: '#111827', fontSize: 14, outline: 'none',
  boxSizing: 'border-box', fontFamily: 'inherit',
  transition: 'border-color 0.2s',
};
const labelStyle = { display: 'block', color: '#374151', fontSize: 12.5, fontWeight: 600, marginBottom: 5 };
const errorStyle = { color: '#dc2626', fontSize: 11.5, margin: '3px 0 0' };

const Field = ({ label, children, error }) => (
  <div style={{ marginBottom: 4 }}>
    <label style={labelStyle}>{label}</label>
    {children}
    {error && <p style={errorStyle}>{error}</p>}
  </div>
);

const DoctorRegistration = () => {
  const { register, handleSubmit, formState: { errors } } = useForm();
  const [file, setFile] = useState(null);
  const [fileError, setFileError] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    if (!file) { setFileError('Please upload your Medical Certificate (PDF)'); return; }
    setFileError('');
    try {
      setError(null); setLoading(true);
      const response = await registerDoctor(data, file);
      if (response.success) { setSuccess(true); setTimeout(() => navigate('/login'), 3000); }
      else setError(response.message || 'Registration failed');
    } catch (err) {
      setError(err.response?.data?.message || 'An error occurred');
    } finally { setLoading(false); }
  };

  return (
    <AuthLayout title="Doctor Registration" subtitle="Join our network of healthcare professionals" backgroundImage={DoctorBg}>
      {success ? (
        <div style={{ textAlign: 'center', padding: '24px 0', color: '#059669', fontSize: 16, fontWeight: 600 }}>
          ✅ Registered! Your credentials are being verified. Redirecting…
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)}>
          {error && (
            <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 14px', color: '#dc2626', fontSize: 13, marginBottom: 16 }}>{error}</div>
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
            <Field label="Medical Reg. Number" error={errors.medicalRegistrationNumber?.message}>
              <input {...register('medicalRegistrationNumber', { required: 'Required' })} style={inputStyle} placeholder="MCI/12345" />
            </Field>
            <Field label="Medical Council" error={errors.medicalCouncil?.message}>
              <input {...register('medicalCouncil', { required: 'Required' })} style={inputStyle} placeholder="Tamil Nadu MC" />
            </Field>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <Field label="Specialization" error={errors.specialization?.message}>
              <input {...register('specialization', { required: 'Required' })} style={inputStyle} placeholder="Cardiology" />
            </Field>
            <Field label="Hospital / Clinic" error={errors.hospital?.message}>
              <input {...register('hospital', { required: 'Required' })} style={inputStyle} placeholder="Apollo Chennai" />
            </Field>
          </div>

          <Field label="Years of Experience" error={errors.experience?.message}>
            <input {...register('experience', { required: 'Required' })} type="number" min="0" max="60" style={inputStyle} placeholder="5" />
          </Field>

          {/* PDF Upload */}
          <div style={{ marginBottom: 4 }}>
            <label style={labelStyle}>Medical Registration Certificate (PDF)</label>
            <label style={{
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '11px 14px', borderRadius: 8, cursor: 'pointer',
              border: `1.5px dashed ${fileError ? '#dc2626' : '#60a5fa'}`,
              background: '#eff6ff', color: '#1d4ed8', fontSize: 13.5, fontWeight: 500,
            }}>
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
              {file ? file.name : 'Click to upload PDF'}
              <input type="file" accept="application/pdf" hidden onChange={e => { setFile(e.target.files[0] || null); setFileError(''); }} />
            </label>
            {fileError && <p style={errorStyle}>{fileError}</p>}
          </div>

          <motion.button type="submit" disabled={loading} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
            style={{
              width: '100%', marginTop: 12, padding: '13px', borderRadius: 10, border: 'none',
              background: loading ? '#9ca3af' : 'linear-gradient(135deg, #0057a0, #00b4d8)',
              color: '#fff', fontSize: 15, fontWeight: 700,
              cursor: loading ? 'not-allowed' : 'pointer',
              fontFamily: 'inherit', boxShadow: '0 4px 14px rgba(0,87,160,0.3)',
            }}>
            {loading ? 'Submitting for Verification…' : 'Register as Doctor'}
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

export default DoctorRegistration;
