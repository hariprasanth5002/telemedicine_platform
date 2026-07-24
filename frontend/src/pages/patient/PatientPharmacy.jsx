import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Search, MapPin, Phone, ShoppingBag, Package, Star, ExternalLink } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { discoverPharmacies } from '../../services/providersService';

const PatientPharmacy = () => {
  const [pharmacies, setPharmacies]     = useState([]);
  const [loading, setLoading]           = useState(true);
  const [searchQuery, setSearchQuery]   = useState('');
  const [districtFilter, setDistrictFilter] = useState('');
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchPharmacies();
  }, []);

  const fetchPharmacies = async () => {
    try {
      setLoading(true);
      const res = await discoverPharmacies({});
      setPharmacies(res.data || []);
    } catch (e) {
      console.error('Failed to fetch pharmacies:', e);
    } finally {
      setLoading(false);
    }
  };

  const allDistricts = [...new Set(pharmacies.map(p => p.roleSpecificDetails?.district).filter(Boolean))];

  const filtered = pharmacies.filter(p => {
    const q = searchQuery.toLowerCase();
    const matchesQuery = !q ||
      p.fullName?.toLowerCase().includes(q) ||
      p.roleSpecificDetails?.pharmacyName?.toLowerCase().includes(q) ||
      p.roleSpecificDetails?.district?.toLowerCase().includes(q);
    const matchesDistrict = !districtFilter || p.roleSpecificDetails?.district === districtFilter;
    return matchesQuery && matchesDistrict;
  });

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ margin: '0 0 8px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>
            Find a Pharmacy
          </h1>
          <p style={{ margin: 0, color: '#64748b' }}>
            Browse approved pharmacies near you. Your prescriptions are automatically sent when a doctor issues them.
          </p>
        </div>

        {/* Info Banner */}
        <div style={{ background: 'linear-gradient(135deg, #eff6ff, #dbeafe)', border: '1px solid #bfdbfe', borderRadius: 14, padding: '14px 20px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 12 }}>
          <Package size={20} color="#2563eb" />
          <p style={{ margin: 0, color: '#1e40af', fontSize: '0.9rem', fontWeight: 500 }}>
            When your doctor issues a prescription, it will be automatically dispatched to all approved pharmacies for dispensing.
          </p>
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
            <Search size={16} style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }} />
            <input
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search pharmacy name, district..."
              style={{ width: '100%', padding: '11px 14px 11px 40px', borderRadius: 12, border: '1px solid #e2e8f0', outline: 'none', fontSize: '0.9rem', boxSizing: 'border-box' }}
            />
          </div>
          <select
            value={districtFilter}
            onChange={e => setDistrictFilter(e.target.value)}
            style={{ padding: '11px 16px', borderRadius: 12, border: '1px solid #e2e8f0', outline: 'none', fontSize: '0.9rem', background: '#fff', cursor: 'pointer', minWidth: 160 }}
          >
            <option value="">All Districts</option>
            {allDistricts.map(d => <option key={d} value={d}>{d}</option>)}
          </select>
        </div>

        {/* Results Count */}
        {!loading && (
          <p style={{ margin: '0 0 16px', color: '#64748b', fontSize: '0.9rem' }}>
            Showing <strong>{filtered.length}</strong> of {pharmacies.length} pharmacies
          </p>
        )}

        {/* Grid */}
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {[1, 2, 3].map(i => (
              <div key={i} style={{ height: 200, borderRadius: 16, background: '#f0f4f8' }} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <ShoppingBag size={56} color="#c5d5e8" style={{ marginBottom: 16 }} />
            <h3 style={{ color: '#888', margin: '0 0 8px' }}>No pharmacies found</h3>
            <p style={{ color: '#aaa' }}>
              {searchQuery || districtFilter
                ? 'Try adjusting your search filters.'
                : 'Pharmacies will appear here once approved by admin.'}
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
            {filtered.map((pharmacy, idx) => {
              const d = pharmacy.roleSpecificDetails || {};
              return (
                <motion.div
                  key={pharmacy.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  whileHover={{ y: -4, boxShadow: '0 8px 24px rgba(0,87,160,0.12)' }}
                  style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 2px 10px rgba(0,0,0,0.05)', border: '1px solid #e8f0fe', transition: 'all 0.2s' }}
                >
                  {/* Header */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                    <div style={{ width: 52, height: 52, borderRadius: 14, background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                      <ShoppingBag size={24} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, color: '#1e293b', fontSize: '1.05rem' }}>
                        {d.pharmacyName || pharmacy.fullName}
                      </div>
                      <div style={{ fontSize: '0.78rem', color: '#0057a0', fontWeight: 600, marginTop: 2 }}>
                        License: {d.licenseNumber || 'Verified'}
                      </div>
                    </div>
                    <div style={{ marginLeft: 'auto' }}>
                      <span style={{ padding: '3px 10px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a', fontSize: '0.75rem', fontWeight: 700 }}>
                        ✓ Approved
                      </span>
                    </div>
                  </div>

                  {/* Details */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 }}>
                    {d.district && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#475569' }}>
                        <MapPin size={13} color="#64748b" />
                        <span>{d.district}</span>
                      </div>
                    )}
                    {pharmacy.mobile && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#475569' }}>
                        <Phone size={13} color="#64748b" />
                        <span>{pharmacy.mobile}</span>
                      </div>
                    )}
                    {pharmacy.email && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', color: '#475569' }}>
                        <ExternalLink size={13} color="#64748b" />
                        <span>{pharmacy.email}</span>
                      </div>
                    )}
                  </div>

                  {/* Info chip */}
                  <div style={{ background: '#f8fafc', borderRadius: 10, padding: '10px 14px', fontSize: '0.82rem', color: '#64748b', border: '1px solid #f1f5f9' }}>
                    <Package size={12} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                    Prescriptions are automatically forwarded to this pharmacy.
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PatientPharmacy;
