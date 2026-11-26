import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Pill, Search, Download, Clock, Printer } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getPatientPrescriptions } from '../../services/prescriptionService';
import { useNavigate } from 'react-router-dom';

const PatientPrescriptions = () => {
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();

  useEffect(() => {
    fetchPrescriptions();
  }, []);

  const fetchPrescriptions = async () => {
    try {
      setLoading(true);
      const res = await getPatientPrescriptions(localUser.id);
      setPrescriptions(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Prescriptions</h1>
            <p style={{ margin: 0, color: '#666' }}>Your active and past medication history.</p>
          </div>
          <div style={{ position: 'relative' }}>
            <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#888' }} />
            <input
              placeholder="Search medicines..."
              style={{ padding: '9px 12px 9px 36px', borderRadius: 10, border: '1.5px solid #e0e0e0', outline: 'none', width: 220 }}
            />
          </div>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {[1, 2, 3].map(i => <div key={i} style={{ height: 180, borderRadius: 14, background: '#f0f0f0' }} />)}
          </div>
        ) : prescriptions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <Pill size={56} color="#c5d5e8" style={{ marginBottom: 16 }} />
            <h3 style={{ color: '#888', fontWeight: 600, margin: '0 0 8px' }}>No Prescriptions</h3>
            <p style={{ color: '#aaa' }}>You have no prescriptions on record.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {prescriptions.map((prescription) => (
              <motion.div
                key={prescription.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ background: '#fff', borderRadius: 16, border: '1px solid #f1f5f9', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', overflow: 'hidden' }}
              >
                {/* Header */}
                <div style={{ padding: '16px 24px', background: '#f8fafc', borderBottom: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: 0, color: '#0f172a', fontSize: '1.1rem' }}>Prescription for {prescription.diagnosis || 'General Consultation'}</h3>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                      Prescribed by {prescription.doctorSignature || prescription.doctorName || (prescription.doctorId ? `Doctor (${prescription.doctorId.substring(0, 6)})` : 'Doctor')} on {new Date(prescription.prescriptionDate || prescription.createdAt || Date.now()).toLocaleDateString()}
                    </div>
                  </div>
                  <button onClick={() => navigate(`/prescription/${prescription.id}/print`)} style={{ background: 'none', border: '1.5px solid #cbd5e1', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6, color: '#475569', fontWeight: 600, fontSize: '0.85rem' }}>
                    <Printer size={14} /> Print / View PDF
                  </button>
                </div>

                {/* Medicines List */}
                <div style={{ padding: 24 }}>
                  {prescription.medicines && prescription.medicines.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      {prescription.medicines.map((med, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 16px', background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ background: '#e0e7ff', padding: 8, borderRadius: 8, color: '#4f46e5' }}><Pill size={18} /></div>
                            <div>
                              <div style={{ fontWeight: 700, color: '#1e293b' }}>{med.brandName || med.genericName || med.medicineName || med.name || 'Medicine'}</div>
                              <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{med.dosage || med.strength || '-'} {med.foodTiming ? `(${med.foodTiming})` : ''}</div>
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 24, textAlign: 'right' }}>
                            <div>
                              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Timing</div>
                              <div style={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>
                                {[
                                  med.morning ? 'Morning' : null,
                                  med.afternoon ? 'Afternoon' : null,
                                  med.night ? 'Night' : null
                                ].filter(Boolean).join(' - ') || med.timing || 'As directed'}
                              </div>
                            </div>
                            <div>
                              <div style={{ fontSize: '0.75rem', color: '#94a3b8', textTransform: 'uppercase', fontWeight: 600 }}>Duration</div>
                              <div style={{ fontWeight: 600, color: '#475569', fontSize: '0.9rem' }}>{med.durationDays ? `${med.durationDays} days` : (med.duration || '-')}</div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p style={{ color: '#94a3b8', margin: 0, fontStyle: 'italic' }}>No medicines listed.</p>
                  )}

                  {prescription.notes && (
                    <div style={{ marginTop: 20, background: '#fffbeb', padding: '12px 16px', borderRadius: 8, borderLeft: '3px solid #f59e0b' }}>
                      <span style={{ fontWeight: 600, color: '#b45309', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}><Clock size={14} /> Doctor's Advice</span>
                      <p style={{ margin: 0, color: '#78350f', fontSize: '0.9rem' }}>{prescription.notes}</p>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PatientPrescriptions;
