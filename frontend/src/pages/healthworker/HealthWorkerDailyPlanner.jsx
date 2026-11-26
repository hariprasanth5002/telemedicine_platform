import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, Clock, MapPin, CheckCircle, Navigation, Play, AlertCircle, 
  ChevronLeft, ChevronRight, Map, ArrowLeft, RefreshCw, UserCheck, XCircle
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getHwDaySchedule, markEnRoute, markArrived, startVisit, completeVisit, markPatientNotAvailable } from '../../services/healthWorkerService';

const HealthWorkerDailyPlanner = () => {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [visits, setVisits]             = useState([]);
  const [loading, setLoading]           = useState(true);
  const [updatingId, setUpdatingId]     = useState(null);
  const localUser                       = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate                        = useNavigate();

  useEffect(() => {
    fetchDayPlan();
  }, [selectedDate]);

  const fetchDayPlan = async () => {
    try {
      setLoading(true);
      const res = await getHwDaySchedule(selectedDate);
      setVisits(res.data || []);
    } catch (e) {
      console.error('Failed to fetch day plan:', e);
    } finally {
      setLoading(false);
    }
  };

  const handleDateShift = (days) => {
    const d = new Date(selectedDate);
    d.setDate(d.getDate() + days);
    setSelectedDate(d.toISOString().split('T')[0]);
  };

  const handleStatusChange = async (visitId, newStatus) => {
    try {
      setUpdatingId(visitId);
      // Call dedicated endpoints instead of a generic status update
      if (newStatus === 'EN_ROUTE')            await markEnRoute(visitId);
      else if (newStatus === 'ARRIVED')        await markArrived(visitId);
      else if (newStatus === 'IN_PROGRESS')    await startVisit(visitId);
      else if (newStatus === 'COMPLETED')      await completeVisit(visitId, '');
      else if (newStatus === 'PATIENT_NOT_AVAILABLE') await markPatientNotAvailable(visitId);
      fetchDayPlan();
    } catch (e) {
      alert(e.response?.data?.message || 'Failed to update visit status.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {/* Top Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <button
            onClick={() => navigate('/health-worker/dashboard')}
            style={{ display: 'flex', alignItems: 'center', gap: 6, border: 'none', background: 'none', color: '#64748b', fontWeight: 600, cursor: 'pointer', fontSize: '0.9rem' }}
          >
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
          <button
            onClick={() => navigate('/health-worker/visit-requests')}
            style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 700, cursor: 'pointer' }}
          >
            <Calendar size={16} /> Manage Visit Requests
          </button>
        </div>

        {/* Date Selector Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16, marginBottom: 28, background: '#fff', padding: '20px 24px', borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div>
            <h1 style={{ margin: '0 0 4px', color: '#1a1a2e', fontSize: '1.75rem', fontWeight: 800 }}>
              Daily Visit Planner
            </h1>
            <p style={{ margin: 0, color: '#64748b', fontSize: '0.9rem' }}>
              Chronologically ordered visit route for field execution.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              onClick={() => handleDateShift(-1)}
              style={{ padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'flex' }}
            >
              <ChevronLeft size={18} />
            </button>

            <input
              type="date"
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              style={{ padding: '8px 14px', borderRadius: 10, border: '1px solid #0057a0', outline: 'none', fontWeight: 700, color: '#0057a0', fontSize: '0.95rem' }}
            />

            <button
              onClick={() => handleDateShift(1)}
              style={{ padding: 8, borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', cursor: 'pointer', display: 'flex' }}
            >
              <ChevronRight size={18} />
            </button>

            <button
              onClick={() => setSelectedDate(new Date().toISOString().split('T')[0])}
              style={{ padding: '8px 14px', borderRadius: 10, border: 'none', background: '#e0f2fe', color: '#0369a1', fontWeight: 700, cursor: 'pointer', fontSize: '0.88rem' }}
            >
              Today
            </button>
          </div>
        </div>

        {/* Route Optimization Map Placeholder */}
        <div style={{ background: 'linear-gradient(135deg, #0f172a, #1e293b)', color: '#fff', borderRadius: 16, padding: '20px 24px', marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div style={{ padding: 12, borderRadius: 12, background: 'rgba(255,255,255,0.1)' }}>
              <Map size={28} color="#38bdf8" />
            </div>
            <div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#f8fafc' }}>
                Route Optimization & Maps Integration
              </div>
              <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: 2 }}>
                Visits ordered chronologically for optimized GPS field traversal ({visits.length} stops)
              </div>
            </div>
          </div>
          <span style={{ padding: '6px 14px', borderRadius: 20, background: 'rgba(56, 189, 248, 0.15)', color: '#38bdf8', fontSize: '0.8rem', fontWeight: 700, border: '1px solid rgba(56, 189, 248, 0.3)' }}>
            Future-Ready GPS Mode
          </span>
        </div>

        {/* Chronological Visit Cards */}
        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[1, 2, 3].map(i => <div key={i} style={{ height: 120, borderRadius: 16, background: '#f0f4f8' }} />)}
          </div>
        ) : visits.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 10px rgba(0,0,0,0.04)' }}>
            <Clock size={52} color="#cbd5e1" style={{ marginBottom: 12 }} />
            <h3 style={{ color: '#64748b', margin: '0 0 6px' }}>No visits planned for {selectedDate}</h3>
            <p style={{ color: '#94a3b8' }}>Visits scheduled for this date will appear here ordered chronologically.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {visits.map((visit, idx) => (
              <motion.div
                key={visit.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05 }}
                style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}
              >
                {/* Time Badge */}
                <div style={{ padding: '12px 18px', borderRadius: 14, background: '#e0f2fe', color: '#0369a1', textAlign: 'center', minWidth: 100 }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase' }}>STOP {idx + 1}</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, marginTop: 2 }}>
                    {visit.scheduledTime || 'TBD'}
                  </div>
                </div>

                {/* Main Content */}
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                        <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0f172a', fontWeight: 800 }}>
                          {visit.visitType?.replace(/_/g, ' ')}
                        </h3>
                        <span style={{
                          background: '#e0f2fe',
                          color: '#0284c7',
                          border: '1px solid #bae6fd',
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontSize: '0.78rem',
                          fontWeight: 700
                        }}>
                          Patient ID: {visit.patientId ? (visit.patientId.startsWith('PAT-') ? visit.patientId : `PAT-${visit.patientId.substring(0, Math.min(8, visit.patientId.length())).toUpperCase()}`) : 'N/A'}
                        </span>
                      </div>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: '#64748b' }}>
                        Reason: {visit.reasonForVisit}
                      </p>
                    </div>

                    <span style={{ padding: '6px 14px', borderRadius: 20, background: getStatusBg(visit.status), color: getStatusColor(visit.status), fontSize: '0.8rem', fontWeight: 700 }}>
                      {visit.status?.replace(/_/g, ' ')}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, background: '#f8fafc', padding: 12, borderRadius: 12, margin: '10px 0' }}>
                    <div style={{ fontSize: '0.88rem', color: '#334155', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <MapPin size={14} color="#0057a0" /> Address: <strong>{visit.patientAddress}</strong>
                    </div>
                    {visit.hwInstructions && (
                      <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                        Instructions: {visit.hwInstructions}
                      </div>
                    )}
                  </div>

                  {/* Dynamic Action Button Progression */}
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 14 }}>
                    {visit.status === 'CONFIRMED' && (
                      <button
                        onClick={() => handleStatusChange(visit.id, 'EN_ROUTE')}
                        disabled={updatingId === visit.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, border: 'none', background: '#9333ea', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem' }}
                      >
                        <Navigation size={14} /> Start Route (En-Route)
                      </button>
                    )}

                    {visit.status === 'EN_ROUTE' && (
                      <button
                        onClick={() => handleStatusChange(visit.id, 'ARRIVED')}
                        disabled={updatingId === visit.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, border: 'none', background: '#2563eb', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem' }}
                      >
                        <MapPin size={14} /> Mark Arrived
                      </button>
                    )}

                    {(visit.status === 'ARRIVED' || visit.status === 'CONFIRMED') && (
                      <button
                        onClick={() => handleStatusChange(visit.id, 'IN_PROGRESS')}
                        disabled={updatingId === visit.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, border: 'none', background: '#0284c7', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem' }}
                      >
                        <Play size={14} /> Start Visit Session
                      </button>
                    )}

                    {visit.status === 'IN_PROGRESS' && (
                      <button
                        onClick={() => handleStatusChange(visit.id, 'COMPLETED')}
                        disabled={updatingId === visit.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 16px', borderRadius: 10, border: 'none', background: '#16a34a', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem' }}
                      >
                        <CheckCircle size={14} /> Mark Visit Completed
                      </button>
                    )}

                    {['CONFIRMED', 'EN_ROUTE', 'ARRIVED'].includes(visit.status) && (
                      <button
                        onClick={() => handleStatusChange(visit.id, 'PATIENT_NOT_AVAILABLE')}
                        disabled={updatingId === visit.id}
                        style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', color: '#64748b', fontWeight: 600, cursor: 'pointer', fontSize: '0.82rem' }}
                      >
                        <XCircle size={14} /> Patient Not Available
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

const getStatusBg = (st) => {
  if (st === 'COMPLETED') return '#dcfce7';
  if (st === 'CONFIRMED') return '#f0fdf4';
  if (st === 'IN_PROGRESS' || st === 'EN_ROUTE') return '#f3e8ff';
  if (st === 'ARRIVED') return '#eff6ff';
  return '#fef3c7';
};

const getStatusColor = (st) => {
  if (st === 'COMPLETED') return '#15803d';
  if (st === 'CONFIRMED') return '#16a34a';
  if (st === 'IN_PROGRESS' || st === 'EN_ROUTE') return '#9333ea';
  if (st === 'ARRIVED') return '#2563eb';
  return '#d97706';
};

export default HealthWorkerDailyPlanner;