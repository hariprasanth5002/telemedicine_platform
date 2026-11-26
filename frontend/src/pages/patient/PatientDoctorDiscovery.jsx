import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, Star, MapPin, Clock, Stethoscope, BookOpen, ChevronDown, X, Calendar, MapPin as MapPinIcon } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { discoverDoctors, getDoctorProfile } from '../../services/doctorService';
import { requestAppointment } from '../../services/appointmentService';
import { getHomeLocation } from '../../services/locationService';
import LocationPicker from '../../components/location/LocationPicker';
import { theme } from '../../theme/constants';

const SPECIALIZATIONS = ['General Medicine', 'Cardiology', 'Dermatology', 'Orthopedics', 'Pediatrics', 'Gynecology', 'Neurology', 'ENT', 'Ophthalmology', 'Psychiatry', 'Dentistry'];

const CONSULTATION_TYPES = [
  { value: 'CLINIC_VISIT',       label: 'Clinic Visit' },
  { value: 'VIDEO_CONSULTATION', label: 'Video Consultation' },
  { value: 'HOME_VISIT',         label: 'Home Visit' },
];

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
  const [form, setForm] = useState({
    consultationType: 'CLINIC_VISIT',
    reasonForConsultation: '',
    preferredDate: '',
    patientNotes: '',
  });
  
  // Home Visit Location State
  const [patientHomeLoc, setPatientHomeLoc] = useState(null);
  const [customLoc, setCustomLoc] = useState(null);
  const [useCustomLoc, setUseCustomLoc] = useState(false);
  const [loadingLoc, setLoadingLoc] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Load patient's saved home location when modal opens
  useEffect(() => {
    let active = true;
    const fetchLoc = async () => {
      setLoadingLoc(true);
      const loc = await getHomeLocation();
      if (active && loc) setPatientHomeLoc(loc);
      if (active) setLoadingLoc(false);
    };
    fetchLoc();
    return () => { active = false; };
  }, []);

  const handleSubmit = async () => {
    if (!form.reasonForConsultation.trim()) {
      setError('Please describe your reason for consultation.');
      return;
    }
    
    // Validate location for Home Visit
    if (form.consultationType === 'HOME_VISIT') {
      if (useCustomLoc && (!customLoc || !customLoc.fullAddress)) {
        setError('Please provide a valid address for the custom location.');
        return;
      }
      if (!useCustomLoc && !patientHomeLoc) {
        setError('You do not have a saved home location. Please use a custom address or update your profile.');
        return;
      }
    }

    try {
      setLoading(true);
      const payload = {
        doctorId: doctor.id,
        consultationType: form.consultationType,
        reasonForConsultation: form.reasonForConsultation,
        preferredDate: form.preferredDate || null,
        patientNotes: form.patientNotes,
      };

      if (form.consultationType === 'HOME_VISIT') {
        payload.isCustomLocation = useCustomLoc;
        payload.visitLocation = useCustomLoc ? customLoc : patientHomeLoc;
      }

      await requestAppointment(payload);
      onSuccess();
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to submit appointment request.');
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
            <h2 style={{ margin: 0, color: '#1a1a2e' }}>Request Appointment</h2>
            <p style={{ margin: '4px 0 0', color: '#666', fontSize: '0.9rem' }}>with Dr. {doctor?.fullName}</p>
          </div>
          <button onClick={onClose} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#888' }}><X size={22} /></button>
        </div>

        <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 12, padding: '12px 14px', marginBottom: 20, fontSize: '0.85rem', color: '#0369a1' }}>
          Your request will be reviewed by the doctor who will schedule a suitable time for you.
        </div>

        {error && <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 10, padding: '10px 14px', color: '#dc2626', marginBottom: 16, fontSize: '0.875rem' }}>{error}</div>}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div>
            <label style={labelStyle}>Consultation Type *</label>
            <div style={{ display: 'flex', gap: 10 }}>
              {CONSULTATION_TYPES.map(t => (
                <button key={t.value} onClick={() => setForm(f => ({ ...f, consultationType: t.value }))}
                  style={{
                    flex: 1, padding: '9px 8px', borderRadius: 10, cursor: 'pointer',
                    fontSize: '0.82rem', fontWeight: 600, transition: 'all 0.15s',
                    border: form.consultationType === t.value ? '2px solid #0057a0' : '1.5px solid #e0e0e0',
                    background: form.consultationType === t.value ? '#e8f4fd' : '#f9f9f9',
                    color: form.consultationType === t.value ? '#0057a0' : '#555',
                  }}>
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Home Visit Location Section */}
          <AnimatePresence>
            {form.consultationType === 'HOME_VISIT' && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                style={{ overflow: 'hidden' }}
              >
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginTop: 4 }}>
                  <label style={{ ...labelStyle, marginBottom: 12 }}>Visit Location *</label>
                  
                  {loadingLoc ? (
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Loading saved location...</div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', gap: 16, marginBottom: 16 }}>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer' }}>
                          <input type="radio" checked={!useCustomLoc} onChange={() => setUseCustomLoc(false)} disabled={!patientHomeLoc} />
                          Use Saved Home Location {patientHomeLoc ? '' : '(Not set)'}
                        </label>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer' }}>
                          <input type="radio" checked={useCustomLoc} onChange={() => setUseCustomLoc(true)} />
                          Use Different Address
                        </label>
                      </div>

                      {!useCustomLoc && patientHomeLoc ? (
                        <LocationPicker value={patientHomeLoc} readOnly compact />
                      ) : useCustomLoc ? (
                        <LocationPicker value={customLoc} onChange={setCustomLoc} compact />
                      ) : null}
                    </>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div>
            <label style={labelStyle}>Reason for Consultation *</label>
            <textarea
              value={form.reasonForConsultation}
              onChange={e => setForm(f => ({ ...f, reasonForConsultation: e.target.value }))}
              rows={3}
              placeholder="Describe your main health concern or reason for this appointment…"
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <div>
            <label style={labelStyle}>Preferred Date <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional — doctor will confirm)</span></label>
            <input type="date" value={form.preferredDate}
              min={new Date().toISOString().split('T')[0]}
              onChange={e => setForm(f => ({ ...f, preferredDate: e.target.value }))}
              style={inputStyle} />
          </div>

          <div>
            <label style={labelStyle}>Additional Notes / Symptoms <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
            <textarea
              value={form.patientNotes}
              onChange={e => setForm(f => ({ ...f, patientNotes: e.target.value }))}
              rows={2}
              placeholder="Any symptoms, ongoing medications, or context for the doctor…"
              style={{ ...inputStyle, resize: 'vertical' }}
            />
          </div>

          <button onClick={handleSubmit} disabled={loading}
            style={{
              padding: '13px', borderRadius: 12, border: 'none',
              background: loading ? '#ccc' : 'linear-gradient(135deg, #0057a0, #00b4d8)',
              color: '#fff', fontWeight: 700, fontSize: '1rem',
              cursor: loading ? 'not-allowed' : 'pointer', marginTop: 4,
            }}>
            {loading ? 'Submitting…' : 'Submit Appointment Request'}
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
              ✅ Appointment request submitted! The doctor will schedule a time and notify you to confirm.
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
