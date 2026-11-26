import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Pill, FileText, CheckCircle, Plus, Search, DollarSign, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getPharmacyInventory, addPharmacyInventory, getPendingPrescriptions, dispensePrescription } from '../../services/pharmacyService';
import { getPharmacyInvoices } from '../../services/invoiceService';
import { useNavigate } from 'react-router-dom';
import { Printer } from 'lucide-react';

const PharmacyDashboard = () => {
  const [tab, setTab] = useState('prescriptions');
  const [pendingPrescriptions, setPendingPrescriptions] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dispensingId, setDispensingId] = useState(null);
  const [showAddStockModal, setShowAddStockModal] = useState(false);
  const navigate = useNavigate();

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [stockForm, setStockForm] = useState({
    medicineId: '', brandName: '', genericName: '', strength: '500mg', stockQuantity: 100, sellingPrice: 50.0, batchNumber: 'BATCH-01', expiryDate: '2027-12-31', lowStockThreshold: 10
  });

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [pRes, iRes, invRes] = await Promise.allSettled([
        getPendingPrescriptions(),
        getPharmacyInventory(),
        getPharmacyInvoices(),
      ]);
      if (pRes.status === 'fulfilled') setPendingPrescriptions(pRes.value?.data || []);
      if (iRes.status === 'fulfilled') setInventory(iRes.value?.data || []);
      if (invRes.status === 'fulfilled') setInvoices(invRes.value?.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDispense = async (prescriptionId) => {
    setDispensingId(prescriptionId);
    try {
      await dispensePrescription(prescriptionId);
      setPendingPrescriptions(prev => prev.filter(p => p.id !== prescriptionId));
      fetchAll();
    } catch (err) {
      console.error(err);
    } finally {
      setDispensingId(null);
    }
  };

  const handleAddStock = async (e) => {
    e.preventDefault();
    try {
      await addPharmacyInventory(stockForm);
      setShowAddStockModal(false);
      fetchAll();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Pharmacy Hub Dashboard</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Manage doctor prescription orders, medicine dispensing, and stock inventory.</p>
          </div>
          <button onClick={() => setShowAddStockModal(true)} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '11px 20px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}>
            <Plus size={16} /> Add Inventory Stock
          </button>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16, marginBottom: 28 }}>
          <StatCard icon={ShoppingBag} label="Pending Prescriptions" value={pendingPrescriptions.length} color="#d97706" />
          <StatCard icon={Pill} label="Total Inventory Items" value={inventory.length} color="#0057a0" />
          <StatCard icon={FileText} label="Dispensed Invoices" value={invoices.length} color="#16a34a" />
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '1px solid #e2e8f0', paddingBottom: 8 }}>
          <button style={tabStyle(tab === 'prescriptions')} onClick={() => setTab('prescriptions')}>
            <ShoppingBag size={16} /> Pending Prescriptions ({pendingPrescriptions.length})
          </button>
          <button style={tabStyle(tab === 'inventory')} onClick={() => setTab('inventory')}>
            <Pill size={16} /> Medicine Stock ({inventory.length})
          </button>
          <button style={tabStyle(tab === 'invoices')} onClick={() => setTab('invoices')}>
            <FileText size={16} /> Invoices & Billing ({invoices.length})
          </button>
        </div>

        {/* Tab 1: Prescriptions */}
        {tab === 'prescriptions' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {pendingPrescriptions.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16 }}>
                <CheckCircle size={48} color="#16a34a" style={{ marginBottom: 12 }} />
                <h3>No pending prescriptions!</h3>
                <p style={{ color: '#94a3b8' }}>All doctor prescriptions have been dispensed.</p>
              </div>
            ) : (
              pendingPrescriptions.map(p => (
                <div key={p.id} style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h3 style={{ margin: '0 0 6px', color: '#0f172a', fontSize: '1.1rem' }}>
                      Prescription for Patient: {p.patientName ? `${p.patientName} (${p.displayPatientId || p.patientId})` : (p.displayPatientId || p.patientId)}
                    </h3>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginBottom: 10 }}>Issued on: {new Date(p.prescriptionDate || p.createdAt).toLocaleDateString()}</div>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {p.medicines && p.medicines.map((m, idx) => (
                        <span key={idx} style={{ padding: '4px 10px', background: '#e0e7ff', color: '#4f46e5', borderRadius: 20, fontSize: '0.8rem', fontWeight: 600 }}>
                          {m.brandName || m.genericName || m.name} ({m.strength || m.dosage})
                        </span>
                      ))}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                    <button
                      onClick={() => navigate(`/prescription/${p.id}/print`)}
                      style={{ padding: '10px 16px', borderRadius: 10, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}
                    >
                      <Printer size={16} /> View/Print Rx
                    </button>
                    <button
                      disabled={dispensingId === p.id}
                      onClick={() => handleDispense(p.id)}
                      style={{ padding: '12px 24px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #16a34a, #22c55e)', color: '#fff', fontWeight: 700, cursor: 'pointer' }}
                    >
                      {dispensingId === p.id ? 'Dispensing...' : 'Dispense & Generate Invoice'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Tab 2: Inventory */}
        {tab === 'inventory' && (
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
            <h3 style={{ margin: '0 0 16px', color: '#0f172a' }}>Pharmacy Inventory Stock</h3>
            {inventory.length === 0 ? (
              <p style={{ color: '#94a3b8' }}>No medicine stock added yet. Click "Add Inventory Stock" above.</p>
            ) : (
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.9rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', borderBottom: '2px solid #e2e8f0' }}>
                    <th style={{ padding: 12 }}>Medicine Brand</th>
                    <th style={{ padding: 12 }}>Generic Name</th>
                    <th style={{ padding: 12 }}>Strength</th>
                    <th style={{ padding: 12 }}>Stock Quantity</th>
                    <th style={{ padding: 12 }}>Selling Price</th>
                    <th style={{ padding: 12 }}>Batch No</th>
                  </tr>
                </thead>
                <tbody>
                  {inventory.map(item => (
                    <tr key={item.id} style={{ borderBottom: '1px solid #f1f5f9' }}>
                      <td style={{ padding: 12, fontWeight: 700, color: '#1e293b' }}>{item.brandName || item.medicineId}</td>
                      <td style={{ padding: 12, color: '#64748b' }}>{item.genericName || 'N/A'}</td>
                      <td style={{ padding: 12, color: '#64748b' }}>{item.strength}</td>
                      <td style={{ padding: 12, fontWeight: 700, color: item.stockQuantity < 10 ? '#dc2626' : '#16a34a' }}>{item.stockQuantity}</td>
                      <td style={{ padding: 12, fontWeight: 600 }}>₹{item.sellingPrice}</td>
                      <td style={{ padding: 12, color: '#64748b' }}>{item.batchNumber}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Tab 3: Invoices */}
        {tab === 'invoices' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {invoices.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 20px', background: '#fff', borderRadius: 16 }}>
                <FileText size={48} color="#cbd5e1" style={{ marginBottom: 12 }} />
                <p>No historic invoices found.</p>
              </div>
            ) : (
              invoices.map(inv => (
                <div key={inv.id} style={{ background: '#fff', borderRadius: 14, padding: '16px 20px', border: '1px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#0f172a' }}>Invoice #{inv.id?.substring(0, 8)}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 2 }}>
                      Issued: {new Date(inv.issuedDate).toLocaleDateString()} | Patient: {inv.patientName ? `${inv.patientName} (${inv.displayPatientId || inv.patientId})` : (inv.displayPatientId || inv.patientId)}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#16a34a' }}>₹{inv.grandTotal?.toFixed(2)}</div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#16a34a', background: '#f0fdf4', padding: '2px 8px', borderRadius: 20 }}>PAID</span>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Add Stock Modal */}
        <AnimatePresence>
          {showAddStockModal && (
            <div style={overlayStyle}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} style={modalStyle}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <h2 style={{ margin: 0 }}>Add Medicine Inventory Stock</h2>
                  <button onClick={() => setShowAddStockModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                </div>
                <form onSubmit={handleAddStock} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div><label style={labelStyle}>Brand Name *</label><input required value={stockForm.brandName} onChange={e => setStockForm({ ...stockForm, brandName: e.target.value })} style={inputStyle} placeholder="e.g. Dolo 650" /></div>
                  <div><label style={labelStyle}>Generic Name</label><input value={stockForm.genericName} onChange={e => setStockForm({ ...stockForm, genericName: e.target.value })} style={inputStyle} placeholder="e.g. Paracetamol" /></div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div><label style={labelStyle}>Stock Quantity</label><input type="number" value={stockForm.stockQuantity} onChange={e => setStockForm({ ...stockForm, stockQuantity: Number(e.target.value) })} style={inputStyle} /></div>
                    <div><label style={labelStyle}>Selling Price (₹)</label><input type="number" value={stockForm.sellingPrice} onChange={e => setStockForm({ ...stockForm, sellingPrice: Number(e.target.value) })} style={inputStyle} /></div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div><label style={labelStyle}>Batch Number</label><input value={stockForm.batchNumber} onChange={e => setStockForm({ ...stockForm, batchNumber: e.target.value })} style={inputStyle} /></div>
                    <div><label style={labelStyle}>Expiry Date</label><input type="date" value={stockForm.expiryDate} onChange={e => setStockForm({ ...stockForm, expiryDate: e.target.value })} style={inputStyle} /></div>
                  </div>
                  <button type="submit" style={{ padding: 12, borderRadius: 10, border: 'none', background: '#0057a0', color: '#fff', fontWeight: 700, cursor: 'pointer', marginTop: 10 }}>Save Inventory Stock</button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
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

const tabStyle = (active) => ({
  padding: '10px 18px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem',
  background: active ? '#0057a0' : 'transparent', color: active ? '#fff' : '#64748b', display: 'flex', alignItems: 'center', gap: 6, transition: 'all 0.2s'
});

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 };
const modalStyle = { background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 500, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box', fontSize: '0.9rem' };
const labelStyle = { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: 4 };

export default PharmacyDashboard;
