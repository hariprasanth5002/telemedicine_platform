import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FileText, Download, CheckCircle, DollarSign } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getPatientInvoices } from '../../services/invoiceService';

const PatientInvoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);

  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  useEffect(() => {
    fetchInvoices();
  }, []);

  const fetchInvoices = async () => {
    try {
      setLoading(true);
      const res = await getPatientInvoices();
      setInvoices(res.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = (inv) => {
    const text = `=========================================
TELEMEDICINE PLATFORM INVOICE
=========================================
Invoice ID: ${inv.id}
Date: ${new Date(inv.issuedDate).toLocaleString()}
Patient ID: ${inv.patientId}
Pharmacy ID: ${inv.pharmacyId}

ITEMS DISPENSED:
${inv.items ? inv.items.map(i => `- ${i.medicineName} x ${i.quantity} @ ₹${i.unitPrice} = ₹${i.totalPrice}`).join('\n') : ''}

Subtotal: ₹${inv.subTotal?.toFixed(2)}
Tax (5%): ₹${inv.tax?.toFixed(2)}
Grand Total: ₹${inv.grandTotal?.toFixed(2)}
Status: ${inv.status}
=========================================`;

    const element = document.createElement("a");
    const file = new Blob([text], { type: 'text/plain' });
    element.href = URL.createObjectURL(file);
    element.download = `Invoice_${inv.id.substring(0, 8)}.txt`;
    document.body.appendChild(element);
    element.click();
  };

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 900, margin: '0 auto', padding: '32px 24px' }}>
        <div style={{ marginBottom: 28 }}>
          <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Invoices & Billing</h1>
          <p style={{ margin: 0, color: '#64748b' }}>View historic pharmacy bills and download receipts.</p>
        </div>

        {loading ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {[1, 2, 3].map(i => <div key={i} style={{ height: 100, borderRadius: 14, background: '#f0f0f0' }} />)}
          </div>
        ) : invoices.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '80px 20px', background: '#fff', borderRadius: 20, boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}>
            <FileText size={56} color="#c5d5e8" style={{ marginBottom: 16 }} />
            <h3 style={{ color: '#888', fontWeight: 600, margin: '0 0 8px' }}>No Bills or Invoices</h3>
            <p style={{ color: '#aaa' }}>When pharmacies dispense your prescribed medicines, invoices will appear here.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {invoices.map((inv) => (
              <motion.div
                key={inv.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <h3 style={{ margin: '0 0 4px', fontSize: '1.1rem', color: '#0f172a' }}>Invoice #{inv.id?.substring(0, 8)}</h3>
                    <div style={{ fontSize: '0.85rem', color: '#64748b' }}>Issued on: {new Date(inv.issuedDate).toLocaleDateString()}</div>
                  </div>
                  <button
                    onClick={() => handleDownloadInvoice(inv)}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1px solid #cbd5e1', background: '#fff', color: '#475569', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem' }}
                  >
                    <Download size={14} /> Download Receipt
                  </button>
                </div>

                <div style={{ marginTop: 16, background: '#f8fafc', padding: 12, borderRadius: 10 }}>
                  {inv.items && inv.items.map((item, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem', color: '#334155', marginBottom: 4 }}>
                      <span>{item.medicineName} x {item.quantity}</span>
                      <span style={{ fontWeight: 600 }}>₹{item.totalPrice?.toFixed(2)}</span>
                    </div>
                  ))}
                  <div style={{ borderTop: '1px solid #e2e8f0', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontWeight: 800, color: '#16a34a', fontSize: '1.05rem' }}>
                    <span>Grand Total</span>
                    <span>₹{inv.grandTotal?.toFixed(2)}</span>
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

export default PatientInvoices;
