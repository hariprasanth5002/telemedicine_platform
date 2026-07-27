import React, { useState, useEffect } from 'react';
import { styled } from '@mui/system';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft } from 'lucide-react';
import api from '../../services/api';

const Page = styled('div')({
  backgroundColor: '#f1f5f9',
  minHeight: '100vh',
  padding: '40px 20px',
  fontFamily: '"Inter", sans-serif',
  '@media print': {
    backgroundColor: '#fff',
    padding: 0,
    margin: 0
  }
});

const Paper = styled('div')({
  maxWidth: '800px',
  margin: '0 auto',
  backgroundColor: '#fff',
  padding: '40px',
  boxShadow: '0 10px 25px rgba(0,0,0,0.05)',
  borderRadius: '8px',
  '@media print': {
    boxShadow: 'none',
    borderRadius: 0,
    padding: '20px'
  }
});

const Header = styled('div')({
  display: 'flex',
  justifyContent: 'space-between',
  borderBottom: '2px solid #0057a0',
  paddingBottom: '20px',
  marginBottom: '30px'
});

const Section = styled('div')({
  marginBottom: '30px'
});

const NoPrint = styled('div')({
  maxWidth: '800px',
  margin: '0 auto 20px',
  display: 'flex',
  justifyContent: 'space-between',
  '@media print': {
    display: 'none'
  }
});

const Button = styled('button')(({ primary }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '10px 20px',
  borderRadius: '6px',
  border: primary ? 'none' : '1px solid #cbd5e1',
  backgroundColor: primary ? '#0057a0' : '#fff',
  color: primary ? '#fff' : '#334155',
  cursor: 'pointer',
  fontWeight: 600,
  '&:hover': {
    backgroundColor: primary ? '#00427a' : '#f8fafc'
  }
}));

const PrintablePrescription = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [prescription, setPrescription] = useState(null);
  const [patient, setPatient] = useState(null);

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const res = await api.get(`/prescriptions/${id}`);
      const rx = res.data.data;
      setPrescription(rx);
      
      if (rx.patientId) {
          // If the user has permission to view patient
          try {
             const pRes = await api.get(`/doctor/patients/${rx.patientId}`);
             setPatient(pRes.data.data);
          } catch(e) {
             // Maybe it's a patient viewing their own prescription, let's fetch from patient profile
             try {
                const patRes = await api.get(`/patient/profile`);
                setPatient(patRes.data.data);
             } catch(err) {
                 // Ignore
             }
          }
      }
    } catch (e) {
      console.error(e);
      alert('Failed to load prescription. Ensure backend has GET /api/v1/prescriptions/{id} endpoint.');
    }
  };

  if (!prescription) return <Page><Paper>Loading...</Paper></Page>;

  return (
    <Page>
      <NoPrint>
        <Button onClick={() => navigate(-1)}><ArrowLeft size={16} /> Back</Button>
        <Button primary onClick={() => window.print()}><Printer size={16} /> Print Prescription</Button>
      </NoPrint>

      <Paper>
        <Header>
          <div>
            <h1 style={{ margin: '0 0 8px 0', color: '#0057a0', fontSize: '24px' }}>Telemedicine Clinic</h1>
            <p style={{ margin: 0, color: '#64748b' }}>123 Health Ave, Wellness City</p>
            <p style={{ margin: 0, color: '#64748b' }}>Phone: +1 234 567 890</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '20px' }}>PRESCRIPTION</h2>
            <p style={{ margin: 0 }}><strong>Date:</strong> {new Date(prescription.prescriptionDate || prescription.createdAt).toLocaleDateString()}</p>
            <p style={{ margin: 0 }}><strong>Rx ID:</strong> {prescription.id}</p>
          </div>
        </Header>

        <Section style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', backgroundColor: '#f8fafc', padding: '20px', borderRadius: '8px' }}>
          <div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#64748b', textTransform: 'uppercase' }}>Patient Details</h3>
            <p style={{ margin: '0 0 4px' }}><strong>Name:</strong> {patient?.fullName || 'Patient ' + prescription.patientId.substring(0,6)}</p>
            <p style={{ margin: '0 0 4px' }}><strong>Patient ID:</strong> {prescription.patientId}</p>
          </div>
          <div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '14px', color: '#64748b', textTransform: 'uppercase' }}>Doctor Details</h3>
            <p style={{ margin: '0 0 4px' }}><strong>Name:</strong> {prescription.doctorSignature || 'Dr. ' + prescription.doctorId}</p>
            <p style={{ margin: '0 0 4px' }}><strong>Doctor ID:</strong> {prescription.doctorId}</p>
          </div>
        </Section>

        {prescription.diagnosis && (
          <Section>
            <h3 style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '8px' }}>Diagnosis</h3>
            <p>{prescription.diagnosis}</p>
          </Section>
        )}

        <Section>
          <h3 style={{ borderBottom: '1px solid #e2e8f0', paddingBottom: '8px', color: '#0057a0', display: 'flex', alignItems: 'center', gap: '8px' }}>
             <span style={{ fontSize: '24px', fontFamily: 'serif' }}>Rx</span> Medication
          </h3>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '16px' }}>
            <thead>
              <tr style={{ backgroundColor: '#f1f5f9', textAlign: 'left' }}>
                <th style={{ padding: '12px', borderBottom: '2px solid #cbd5e1' }}>Medicine</th>
                <th style={{ padding: '12px', borderBottom: '2px solid #cbd5e1' }}>Dosage</th>
                <th style={{ padding: '12px', borderBottom: '2px solid #cbd5e1' }}>Frequency</th>
                <th style={{ padding: '12px', borderBottom: '2px solid #cbd5e1' }}>Duration</th>
                <th style={{ padding: '12px', borderBottom: '2px solid #cbd5e1' }}>Instructions</th>
              </tr>
            </thead>
            <tbody>
              {prescription.medicines?.map((med, index) => (
                <tr key={index} style={{ borderBottom: '1px solid #e2e8f0' }}>
                  <td style={{ padding: '12px', fontWeight: 600 }}>{med.brandName || med.name}</td>
                  <td style={{ padding: '12px' }}>{med.dosage || med.strength}</td>
                  <td style={{ padding: '12px' }}>{med.morning ? '1' : '0'}-{med.afternoon ? '1' : '0'}-{med.night ? '1' : '0'}</td>
                  <td style={{ padding: '12px' }}>{med.durationDays ? med.durationDays + ' Days' : '-'}</td>
                  <td style={{ padding: '12px', color: '#64748b' }}>
                    {med.foodTiming && <div>{med.foodTiming.replace('_', ' ')}</div>}
                    {med.instructions && <div>{med.instructions}</div>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Section>

        <Section style={{ marginTop: '60px', display: 'flex', justifyContent: 'flex-end' }}>
          <div style={{ textAlign: 'center', width: '250px' }}>
            <div style={{ borderBottom: '1px solid #000', marginBottom: '8px', paddingBottom: '8px', minHeight: '40px', display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
              <span style={{ fontFamily: 'cursive', fontSize: '18px', color: '#0057a0' }}>{prescription.doctorSignature}</span>
            </div>
            <p style={{ margin: 0, fontWeight: 600 }}>Doctor's Signature</p>
          </div>
        </Section>

      </Paper>
    </Page>
  );
};

export default PrintablePrescription;
