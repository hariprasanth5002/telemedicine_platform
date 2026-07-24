import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Users, Stethoscope, UserCheck, ShoppingBag, FileText, CheckCircle, XCircle } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getAdminStats, getPendingVerifications, updateVerificationStatus } from '../../services/adminService';

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [sRes, pRes] = await Promise.allSettled([
        getAdminStats(),
        getPendingVerifications(),
      ]);
      if (sRes.status === 'fulfilled') setStats(sRes.value?.data || {});
      if (pRes.status === 'fulfilled') setPendingUsers(pRes.value?.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (userId, status) => {
    setActionId(userId);
    try {
      await updateVerificationStatus(userId, status);
      setPendingUsers(prev => prev.filter(u => u.id !== userId));
      fetchData();
    } catch (e) {
      console.error(e);
    } finally {
      setActionId(null);
    }
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Admin System Command Center</h1>
          <p style={{ margin: 0, color: '#64748b' }}>Platform analytics, role verification console, and system audit logs.</p>
        </div>

        {/* Stats Grid */}
        {stats && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 16, marginBottom: 28 }}>
            <StatCard icon={Users} label="Total Patients" value={stats.patientsCount || 0} color="#0057a0" />
            <StatCard icon={Stethoscope} label="Verified Doctors" value={stats.doctorsCount || 0} color="#16a34a" />
            <StatCard icon={UserCheck} label="Health Workers" value={stats.healthWorkersCount || 0} color="#9333ea" />
            <StatCard icon={ShoppingBag} label="Pharmacies" value={stats.pharmaciesCount || 0} color="#d97706" />
            <StatCard icon={FileText} label="Total Appointments" value={stats.totalAppointments || 0} color="#0284c7" />
          </div>
        )}

        {/* Verification Console */}
        <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <h2 style={{ margin: '0 0 16px', color: '#0f172a', fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={22} color="#0057a0" /> Role Verification Console
          </h2>

          {loading ? (
            <p style={{ color: '#64748b' }}>Loading pending user verifications...</p>
          ) : pendingUsers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
              <CheckCircle size={48} color="#16a34a" style={{ marginBottom: 12 }} />
              <p>No pending account verifications. All provider profiles are up to date.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {pendingUsers.map(user => (
                <div key={user.id} style={{ padding: '16px 20px', borderRadius: 12, border: '1px solid #f1f5f9', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#1e293b' }}>{user.fullName} ({user.role})</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 2 }}>{user.email} | {user.mobile || 'No Mobile'}</div>
                    {user.roleSpecificDetails && (
                      <div style={{ fontSize: '0.8rem', color: '#0057a0', marginTop: 4 }}>
                        Registration / Reg No: {user.roleSpecificDetails.medicalRegistrationNumber || user.roleSpecificDetails.employeeId || 'N/A'}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button
                      disabled={actionId === user.id}
                      onClick={() => handleVerify(user.id, 'REJECTED')}
                      style={{ padding: '8px 16px', borderRadius: 8, border: '1.5px solid #fca5a5', background: '#fef2f2', color: '#dc2626', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <XCircle size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Reject
                    </button>
                    <button
                      disabled={actionId === user.id}
                      onClick={() => handleVerify(user.id, 'APPROVED')}
                      style={{ padding: '8px 16px', borderRadius: 8, border: 'none', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <CheckCircle size={14} style={{ verticalAlign: 'middle', marginRight: 4 }} /> Approve & Verify
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

const StatCard = ({ icon: Icon, label, value, color }) => (
  <div style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e8f0fe', display: 'flex', alignItems: 'center', gap: 16 }}>
    <div style={{ width: 48, height: 48, borderRadius: 12, background: `${color}15`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={24} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a' }}>{value}</div>
      <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{label}</div>
    </div>
  </div>
);

export default AdminDashboard;
