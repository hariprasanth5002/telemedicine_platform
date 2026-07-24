import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, Star, MapPin, Clock, Stethoscope, BookOpen, ChevronDown, X, Calendar } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { discoverDoctors, getDoctorProfile } from '../../services/doctorService';
import { bookConsultationRequest } from '../../services/consultationService';
import { theme } from '../../theme/constants';

const SPECIALIZATIONS = ['General Medicine', 'Cardiology', 'Dermatology', 'Orthopedics', 'Pediatrics', 'Gynecology', 'Neurology', 'ENT', 'Ophthalmology', 'Psychiatry', 'Dentistry'];
const REQUEST_TYPES = ['IN_CLINIC', 'VIDEO', 'HOME_VISIT'];

const DoctorCard = ({ doctor, onViewProfile, onBook }) => {
  const d = doctor.roleSpecificDetails || {};
  const initial = doctor.fullName?.charAt(0) || 'D';

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      style={{
        background: '#fff',
        borderRadius: '16px',
        padding: '24px',
        boxShadow: '0 2px 12px rgba(0,0,0,0.08)',
        border: '1px solid #e8f0fe',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px',
        transition: 'box-shadow 0.2s, transform 0.2s',
      }}
      whileHover={{ y: -4, boxShadow: '0 8px 24px rgba(0,87,160,0.15)' }}
    >
      {/* Doctor Avatar + Info */}
      <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
        <div style={{
          width: 64, height: 64, borderRadius: '50%',
          background: 'linear-gradient(135deg, #0057a0, #00b4d8)',
          color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: '1.5rem', fontWeight: 700, flexShrink: 0,
        }}>
          {initial}
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <h3 style={{ margin: '0 0 4px', color: '#1a1a2e', fontSize: '1.05rem', fontWeight: 700 }}>
            Dr. {doctor.fullName}
          </h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#0057a0', fontSize: '0.875rem', fontWeight: 600, marginBottom: 4 }}>
            <Stethoscope size={14} />
            {d.specialization || 'General Medicine'}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: 6 }}>
            {d.hospital && (
              <span style={{ fontSize: '0.78rem', color: '#555', display: 'flex', alignItems: 'center', gap: 4 }}>
                <MapPin size={12} /> {d.hospital}
              </span>
            )}
            {d.district && (
              <span style={{ fontSize: '0.78rem', color: '#555' }}>• {d.district}</span>
            )}
          </div>
        </div>
      </div>

      {/* Chips row */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {d.experience && (
          <span style={{ padding: '3px 10px', borderRadius: 20, background: '#e8f4fd', color: '#0057a0', fontSize: '0.78rem', fontWeight: 600 }}>
            {d.experience} yrs exp
          </span>
        )}
        {d.languages && (
          <span style={{ padding: '3px 10px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a', fontSize: '0.78rem', fontWeight: 600 }}>
            {d.languages}
          </span>
        )}
        {d.availability && (
          <span style={{ padding: '3px 10px', borderRadius: 20, background: '#fef3c7', color: '#d97706', fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Clock size={11} /> {d.availability}
          </span>
        )}
      </div>

      {/* Buttons */}
      <div style={{ display: 'flex', gap: 10, marginTop: 4 }}>
        <button
          onClick={() => onViewProfile(doctor)}
          style={{
            flex: 1, padding: '9px', borderRadius: 10, border: '1.5px solid #0057a0',
            background: 'transparent', color: '#0057a0', fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
          }}
        >
          View Profile
        </button>
        <button
          onClick={() => onBook(doctor)}
          style={{
            flex: 1, padding: '9px', borderRadius: 10, border: 'none',
            background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff',
            fontWeight: 600, fontSize: '0.875rem', cursor: 'pointer',
          }}
        >
          Book Consultation
        </button>
      </div>
    </motion.div>
  );
};

const BookingModal = ({ doctor, onClose, onSuccess }) => {
  const [form, setForm] = useState({ chiefComplaint: '', symptoms: [], preferredDate: '', requestType: 'IN_CLINIC' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const symptomOptions = ['Fever', 'Cough', 'Cold', 'Headache', 'Chest Pain', 'Breathing Difficulty', 'Fatigue', 'Vomiting', 'Diarrhea', 'Pain'];

  const toggleSymptom = (s) => {
    setForm(f => ({ ...f, symptoms: f.symptoms.includes(s) ? f.symptoms.filter(x => x !== s) : [...f.symptoms, s] }));
  };

  const handleSubmit = async () => {
    if (!form.chiefComplaint) { setError('Please describe your chief complaint.'); return; }
    try {
      setLoading(true);
      await bookConsultationRequest({ ...form, doctorId: doctor.id });
      onSuccess();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to book consultation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
        style={{ background: '#fff', borderRadius: 20, padding: 32, width: '100%', maxWidth: 560, maxHeight: '90vh', overflowY: 'auto' }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h2 style={{ margin: 0, color: '#1a1a2e' }}>Book Consultation</h2>
            <p style={{ margin: '4px 0 0', color: '#666', fontSize: '0.9rem' }}>with Dr. {doctor?.fullName}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888' }}><X size={22} /></button>
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10, padding: '10px 14px', color: '#dc2626', marginBottom: 16, fontSize: '0.875rem' }}>{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <label style={labelStyle}>Chief Complaint *</label>
            <textarea
              value={form.chiefComplaint}
              onChange={e => setForm(f => ({ ...f, chiefComplaint: e.target.value }))}
              rows={3}
              placeholder="Briefly describe your main health concern..."
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={labelStyle}>Symptoms (select all that apply)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {symptomOptions.map(s => (
                <button
                  key={s}
                  onClick={() => toggleSymptom(s)}
                  style={{
                    padding: '5px 14px', borderRadius: 20, fontSize: '0.82rem', cursor: 'pointer',
                    border: form.symptoms.includes(s) ? '1.5px solid #0057a0' : '1.5px solid #e0e0e0',
                    background: form.symptoms.includes(s) ? '#e8f4fd' : '#f9f9f9',
                    color: form.symptoms.includes(s) ? '#0057a0' : '#555', fontWeight: form.symptoms.includes(s) ? 600 : 400,
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label style={labelStyle}>Preferred Date</label>
            <input type="date" value={form.preferredDate} onChange={e => setForm(f => ({ ...f, preferredDate: e.target.value }))} style={inputStyle} />
          </div>

          <div>
            <label style={labelStyle}>Consultation Type</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {REQUEST_TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => setForm(f => ({ ...f, requestType: t }))}
                  style={{
                    flex: 1, padding: '8px', borderRadius: 10, cursor: 'pointer', fontSize: '0.82rem', fontWeight: 600,
                    border: form.requestType === t ? '2px solid #0057a0' : '1.5px solid #e0e0e0',
                    background: form.requestType === t ? '#e8f4fd' : '#f9f9f9',
                    color: form.requestType === t ? '#0057a0' : '#555',
                  }}
                >
                  {t.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              padding: '13px', borderRadius: 12, border: 'none',
              background: loading ? '#ccc' : 'linear-gradient(135deg, #0057a0, #00b4d8)',
              color: '#fff', fontWeight: 700, fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer', marginTop: 8,
            }}
          >
            {loading ? 'Booking...' : 'Confirm Booking'}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const inputStyle = { width: '100%', padding: '11px 14px', borderRadius: 10, border: '1.5px solid #e0e0e0', fontSize: '0.9rem', boxSizing: 'border-box', outline: 'none', fontFamily: 'inherit', transition: 'border-color 0.2s' };
const labelStyle = { display: 'block', fontSize: '0.83rem', fontWeight: 600, color: '#444', marginBottom: 6 };

const PatientDoctorDiscovery = () => {
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ query: '', specialization: '', hospital: '', district: '' });
  const [showFilters, setShowFilters] = useState(false);
  const [bookingDoctor, setBookingDoctor] = useState(null);
  const [profileDoctor, setProfileDoctor] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchDoctors();
  }, []);

  const fetchDoctors = async (appliedFilters = filters) => {
    setLoading(true);
    try {
      const res = await discoverDoctors(appliedFilters);
      setDoctors(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchDoctors(filters);
  };

  const handleBookingSuccess = () => {
    setBookingDoctor(null);
    setBookingSuccess(true);
    setTimeout(() => setBookingSuccess(false), 4000);
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>

        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ margin: '0 0 8px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Find a Doctor</h1>
          <p style={{ margin: 0, color: '#666' }}>Browse verified doctors and book your consultation instantly.</p>
        </div>

        {/* Success Banner */}
        <AnimatePresence>
          {bookingSuccess && (
            <motion.div
              initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }}
              style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: '12px 20px', marginBottom: 20, color: '#16a34a', fontWeight: 600 }}
            >
              ✅ Consultation request sent successfully! The doctor will respond shortly.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Search + Filters */}
        <form onSubmit={handleSearch} style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 12 }}>
            <div style={{ flex: 1, position: 'relative' }}>
              <Search size={18} style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
              <input
                value={filters.query}
                onChange={e => setFilters(f => ({ ...f, query: e.target.value }))}
                placeholder="Search by name or specialization..."
                style={{ ...inputStyle, paddingLeft: 46, fontSize: '0.95rem' }}
              />
            </div>
            <button
              type="button"
              onClick={() => setShowFilters(v => !v)}
              style={{ padding: '11px 20px', borderRadius: 10, border: '1.5px solid #e0e0e0', background: showFilters ? '#e8f4fd' : '#fff', color: showFilters ? '#0057a0' : '#444', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}
            >
              <Filter size={16} /> Filters
            </button>
            <button
              type="submit"
              style={{ padding: '11px 24px', borderRadius: 10, border: 'none', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
            >
              Search
            </button>
          </div>

          <AnimatePresence>
            {showFilters && (
              <motion.div
                initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, padding: '16px 0' }}>
                  <div>
                    <label style={labelStyle}>Specialization</label>
                    <select value={filters.specialization} onChange={e => setFilters(f => ({ ...f, specialization: e.target.value }))} style={inputStyle}>
                      <option value="">All</option>
                      {SPECIALIZATIONS.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label style={labelStyle}>Hospital</label>
                    <input value={filters.hospital} onChange={e => setFilters(f => ({ ...f, hospital: e.target.value }))} placeholder="e.g. City Hospital" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>District</label>
                    <input value={filters.district} onChange={e => setFilters(f => ({ ...f, district: e.target.value }))} placeholder="e.g. Chennai" style={inputStyle} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </form>

        {/* Results count */}
        <p style={{ color: '#666', marginBottom: 20, fontSize: '0.9rem' }}>
          {loading ? 'Loading doctors...' : `${doctors.length} verified doctor${doctors.length !== 1 ? 's' : ''} found`}
        </p>

        {/* Doctor Grid */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ height: 220, borderRadius: 16, background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)', backgroundSize: '200% 100%', animation: 'shimmer 1.5s infinite' }} />
            ))}
          </div>
        ) : doctors.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px' }}>
            <Stethoscope size={48} color="#ccc" style={{ marginBottom: 16 }} />
            <h3 style={{ color: '#888', fontWeight: 600 }}>No doctors found</h3>
            <p style={{ color: '#aaa' }}>Try adjusting your search filters.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 20 }}>
            {doctors.map(doctor => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                onViewProfile={setProfileDoctor}
                onBook={setBookingDoctor}
              />
            ))}
          </div>
        )}
      </div>

      {/* Booking Modal */}
      {bookingDoctor && (
        <BookingModal
          doctor={bookingDoctor}
          onClose={() => setBookingDoctor(null)}
          onSuccess={handleBookingSuccess}
        />
      )}
    </DashboardLayout>
  );
};

export default PatientDoctorDiscovery;
