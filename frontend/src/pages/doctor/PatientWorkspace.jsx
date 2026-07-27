import React, { useState, useEffect } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, FileText, Stethoscope, Pill, Plus, Eye, Download, Upload } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';
import { createConsultation } from '../../services/consultationService';

const Container = styled('div')({
  maxWidth: '1200px',
  margin: '0 auto',
  padding: theme.spacing.xl,
});

const BackButton = styled('button')({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  background: 'none',
  border: 'none',
  color: theme.colors.text.secondary,
  fontSize: '1rem',
  cursor: 'pointer',
  marginBottom: theme.spacing.lg,
  padding: 0,
  '&:hover': {
    color: theme.colors.primary.main,
  }
});

const HeaderCard = styled('div')({
  backgroundColor: theme.colors.background.paper,
  padding: theme.spacing.xl,
  borderRadius: theme.radius.xl,
  boxShadow: theme.shadows.sm,
  marginBottom: theme.spacing.xl,
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
});

const Tabs = styled('div')({
  display: 'flex',
  gap: theme.spacing.sm,
  marginBottom: theme.spacing.xl,
  borderBottom: `1px solid ${theme.colors.divider}`,
});

const Tab = styled('button')(({ active }) => ({
  padding: '12px 24px',
  background: 'none',
  border: 'none',
  fontSize: '1rem',
  fontWeight: active ? 600 : 500,
  color: active ? theme.colors.primary.main : theme.colors.text.secondary,
  cursor: 'pointer',
  position: 'relative',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  '&::after': {
    content: '""',
    position: 'absolute',
    bottom: '-1px',
    left: 0,
    right: 0,
    height: '3px',
    backgroundColor: theme.colors.primary.main,
    borderRadius: '3px 3px 0 0',
    opacity: active ? 1 : 0,
    transition: 'opacity 0.2s',
  }
}));

const ContentArea = styled(motion.div)({
  backgroundColor: theme.colors.background.paper,
  padding: theme.spacing.xl,
  borderRadius: theme.radius.xl,
  boxShadow: theme.shadows.sm,
  minHeight: '400px',
});

const ActionHeader = styled('div')({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  marginBottom: theme.spacing.xl,
});

const Button = styled('button')({
  padding: '10px 20px',
  backgroundColor: theme.colors.primary.main,
  color: '#fff',
  border: 'none',
  borderRadius: theme.radius.md,
  fontWeight: 600,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  '&:hover': {
    backgroundColor: theme.colors.primary.dark,
  }
});

// Modal Styles
const ModalOverlay = styled('div')({
  position: 'fixed',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  backgroundColor: 'rgba(0,0,0,0.5)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 2000,
});

const ModalContent = styled('div')({
  backgroundColor: '#fff',
  padding: '30px',
  borderRadius: theme.radius.xl,
  width: '100%',
  maxWidth: '600px',
  maxHeight: '90vh',
  overflowY: 'auto',
});

const FormGroup = styled('div')({
  marginBottom: '15px',
});

const Label = styled('label')({
  display: 'block',
  marginBottom: '5px',
  fontWeight: 600,
  fontSize: '0.9rem',
});

const Input = styled('input')({
  width: '100%',
  padding: '10px',
  borderRadius: '8px',
  border: '1px solid #ddd',
  fontSize: '1rem',
});

const Textarea = styled('textarea')({
  width: '100%',
  padding: '10px',
  borderRadius: '8px',
  border: '1px solid #ddd',
  fontSize: '1rem',
  minHeight: '100px',
  fontFamily: 'inherit',
});

const PatientWorkspace = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [hasActiveAppointment, setHasActiveAppointment] = useState(false);
  
  // Data states
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [records, setRecords] = useState([]);
  
  // Modals
  const [showPrescriptModal, setShowPrescriptModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);

  // Form states
  const [prescriptForm, setPrescriptForm] = useState({ notes: '', medicines: [] });
  const [newMed, setNewMed] = useState({ name: '', dosage: '', morning: false, afternoon: false, night: false, instructions: '', durationDays: 1 });
  const [recordForm, setRecordForm] = useState({ category: 'Lab Report', file: null });
  const [uploading, setUploading] = useState(false);
  const DOC_CATEGORIES = ['Lab Report', 'Blood Test', 'Prescription', 'MRI', 'CT Scan', 'X-Ray', 'ECG', 'Ultrasound', 'Doctor Notes'];

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    try {
      const pRes = await api.get(`/doctor/patients/${id}`);
      setPatient(pRes.data.data);
      
      const cRes = await api.get(`/consultations/patient/${id}`);
      setConsultations(cRes.data.data);

      const prRes = await api.get(`/prescriptions/patient/${id}`);
      setPrescriptions(prRes.data.data);

      const rRes = await api.get(`/health-records/patient/${id}`);
      setRecords(rRes.data.data);

      const apptRes = await api.get(`/appointments/doctor/my`);
      const doctorAppointments = apptRes.data?.data || [];
      setHasActiveAppointment(doctorAppointments.some(a => a.patientId === id && a.status === 'ACTIVE'));
    } catch (err) {
      console.error(err);
    }
  };

  const handleStartConsultation = async () => {
    try {
      const apptRes = await api.get(`/appointments/doctor/my`);
      const activeAppt = apptRes.data?.data?.find(a => a.patientId === id && a.status === 'ACTIVE');

      const res = await api.post(`/consultations/patient/${id}`, {
         appointmentId: activeAppt ? activeAppt.id : null
      });
      const newConsultation = res.data.data;
      navigate(`/doctor/consultation/${newConsultation.id}`, { state: { patientId: id } });
    } catch (e) {
      console.error(e);
      alert('Failed to start consultation');
    }
  };

  const handleAddMedicine = () => {
    if (!newMed.name) return;
    setPrescriptForm({
      ...prescriptForm,
      medicines: [...prescriptForm.medicines, newMed]
    });
    setNewMed({ name: '', dosage: '', morning: false, afternoon: false, night: false, instructions: '', durationDays: 1 });
  };

  const handleCreatePrescription = async (e) => {
    e.preventDefault();
    try {
      const consultationId = consultations.length > 0 ? consultations[0].id : null; // Link to latest consult
      await api.post('/prescriptions', { ...prescriptForm, patientId: id, consultationId });
      setShowPrescriptModal(false);
      setPrescriptForm({ notes: '', medicines: [] });
      fetchData();
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    if (!recordForm.file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', recordForm.file);
      formData.append('patientId', id);
      formData.append('category', recordForm.category);
      
      const apptRes = await api.get(`/appointments/doctor/my`);
      const activeAppt = apptRes.data?.data?.find(a => a.patientId === id && a.status === 'ACTIVE');
      if (activeAppt) {
        // Link to consultation if one exists for this appt
        const consultationId = consultations.length > 0 ? consultations[0].id : null; 
        if (consultationId) {
            formData.append('consultationId', consultationId);
        }
      }

      await api.post('/health-records/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setShowRecordModal(false);
      setRecordForm({ category: 'Lab Report', file: null });
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const localUser = JSON.parse(localStorage.getItem('user'));

  if (!patient) return <DashboardLayout user={localUser}><Container>Loading patient data...</Container></DashboardLayout>;

  return (
    <DashboardLayout user={localUser}>
      <Container>
        <BackButton onClick={() => navigate('/doctor/dashboard')}>
          <ArrowLeft size={18} /> Back to Search
        </BackButton>

        <HeaderCard>
          <div>
            <h1 style={{ margin: '0 0 8px 0', fontSize: '2rem' }}>{patient.fullName}</h1>
            <p style={{ color: theme.colors.text.secondary, margin: 0 }}>{patient.mobile} | {patient.email}</p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ display: 'inline-block', padding: '6px 12px', backgroundColor: `${theme.colors.success.main}20`, color: theme.colors.success.main, borderRadius: '20px', fontWeight: 600 }}>Active Patient</span>
          </div>
        </HeaderCard>

        <Tabs>
          <Tab active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}><Activity size={18}/> Overview</Tab>
          <Tab active={activeTab === 'consultations'} onClick={() => setActiveTab('consultations')}><Stethoscope size={18}/> Consultations</Tab>
          <Tab active={activeTab === 'prescriptions'} onClick={() => setActiveTab('prescriptions')}><Pill size={18}/> Prescriptions</Tab>
          <Tab active={activeTab === 'records'} onClick={() => setActiveTab('records')}><FileText size={18}/> Medical Documents</Tab>
        </Tabs>

        <AnimatePresence mode="wait">
          {activeTab === 'overview' && (
            <ContentArea key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <h2>Patient Overview</h2>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginTop: '20px' }}>
                <div style={{ padding: '20px', backgroundColor: theme.colors.background.subtle, borderRadius: '12px' }}>
                  <h3 style={{ margin: '0 0 10px 0' }}>Latest Vitals</h3>
                  <p>Not recorded yet</p>
                </div>
                <div style={{ padding: '20px', backgroundColor: theme.colors.background.subtle, borderRadius: '12px' }}>
                  <h3 style={{ margin: '0 0 10px 0' }}>Quick Actions</h3>
                  {!hasActiveAppointment && (
                    <div style={{ marginBottom: '16px', padding: '10px 14px', background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: '8px', color: '#dc2626', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Activity size={16} /> No active appointment. Modifications are disabled.
                    </div>
                  )}
                  <Button disabled={!hasActiveAppointment} onClick={handleStartConsultation} style={{ width: '100%', marginBottom: '10px', opacity: hasActiveAppointment ? 1 : 0.6 }}><Plus size={16}/> New Consultation</Button>
                  <Button disabled={!hasActiveAppointment} onClick={() => setShowPrescriptModal(true)} style={{ width: '100%', marginBottom: '10px', opacity: hasActiveAppointment ? 1 : 0.6 }}><Plus size={16}/> Write Prescription</Button>
                  <Button disabled={!hasActiveAppointment} onClick={() => setShowRecordModal(true)} style={{ width: '100%', opacity: hasActiveAppointment ? 1 : 0.6 }}><Plus size={16}/> Upload Record</Button>
                </div>
              </div>
            </ContentArea>
          )}

          {activeTab === 'consultations' && (
            <ContentArea key="consultations" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ActionHeader>
                <div>
                  <h2>Consultation History</h2>
                  {!hasActiveAppointment && <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '0.85rem', fontWeight: 600 }}>No active appointment. Modifications are disabled.</p>}
                </div>
                <Button disabled={!hasActiveAppointment} onClick={handleStartConsultation} style={{ opacity: hasActiveAppointment ? 1 : 0.6 }}><Plus size={16}/> New Consultation</Button>
              </ActionHeader>
              {consultations.length === 0 ? <p>No consultations found.</p> : (
                consultations.map(c => (
                  <div key={c.id} style={{ borderBottom: '1px solid #eee', padding: '15px 0' }}>
                    <strong>{new Date(c.consultationDate || c.createdAt).toLocaleDateString()}</strong> - {c.diagnosis}
                    <p style={{ color: '#666', fontSize: '0.9rem', margin: '5px 0' }}>{c.observations}</p>
                  </div>
                ))
              )}
            </ContentArea>
          )}

          {activeTab === 'prescriptions' && (
            <ContentArea key="prescriptions" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ActionHeader>
                <div>
                  <h2>Prescriptions</h2>
                  {!hasActiveAppointment && <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '0.85rem', fontWeight: 600 }}>No active appointment. Modifications are disabled.</p>}
                </div>
                <Button disabled={!hasActiveAppointment} onClick={() => setShowPrescriptModal(true)} style={{ opacity: hasActiveAppointment ? 1 : 0.6 }}><Plus size={16}/> Write Prescription</Button>
              </ActionHeader>
              {prescriptions.length === 0 ? <p>No prescriptions found.</p> : (
                prescriptions.map(p => (
                  <div key={p.id} style={{ borderBottom: '1px solid #eee', padding: '15px 0' }}>
                    <strong>{new Date(p.prescriptionDate || p.createdAt).toLocaleDateString()}</strong>
                    <ul>
                      {p.medicines && p.medicines.map((m, i) => (
                        <li key={i}>{m.name} - {m.dosage} ({m.instructions})</li>
                      ))}
                    </ul>
                  </div>
                ))
              )}
            </ContentArea>
          )}

          {activeTab === 'records' && (
            <ContentArea key="records" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ActionHeader>
                <div>
                  <h2>Medical Documents</h2>
                  {!hasActiveAppointment && <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '0.85rem', fontWeight: 600 }}>No active appointment. Modifications are disabled.</p>}
                </div>
                <Button disabled={!hasActiveAppointment} onClick={() => setShowRecordModal(true)} style={{ opacity: hasActiveAppointment ? 1 : 0.6 }}><Plus size={16}/> Upload Document</Button>
              </ActionHeader>
              {records.filter(r => r.type === 'UPLOAD').length === 0 ? <p>No documents found.</p> : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {records.filter(r => r.type === 'UPLOAD').map(doc => (
                    <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: '1px solid #e2e8f0', padding: '12px 16px', borderRadius: 10 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ background: '#e0e7ff', padding: 10, borderRadius: 8, color: '#4f46e5' }}><FileText size={20} /></div>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{doc.fileName || doc.category}</div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
                            {doc.category} • Uploaded by {doc.uploaderName || doc.uploaderId} on {new Date(doc.recordDate || doc.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <a href={api.defaults.baseURL.replace('/api/v1', '') + doc.fileUrl} target="_blank" rel="noreferrer" style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', color: '#475569', display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600, background: '#fff' }}>
                          <Eye size={14} /> Preview
                        </a>
                        <a href={api.defaults.baseURL.replace('/api/v1', '') + doc.fileUrl} download style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', color: '#475569', display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600, background: '#f8fafc' }}>
                          <Download size={14} /> Download
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </ContentArea>
          )}
        </AnimatePresence>

        {/* Modals */}

        {showPrescriptModal && (
          <ModalOverlay onClick={() => setShowPrescriptModal(false)}>
            <ModalContent onClick={e => e.stopPropagation()}>
              <h2>Write Prescription</h2>
              <form onSubmit={handleCreatePrescription}>
                <div style={{ padding: '15px', backgroundColor: '#f9f9f9', borderRadius: '8px', marginBottom: '20px' }}>
                  <h4>Add Medicine</h4>
                  <Input placeholder="Medicine Name" value={newMed.name} onChange={e => setNewMed({...newMed, name: e.target.value})} style={{ marginBottom: '10px' }}/>
                  <Input placeholder="Dosage (e.g. 500mg)" value={newMed.dosage} onChange={e => setNewMed({...newMed, dosage: e.target.value})} style={{ marginBottom: '10px' }}/>
                  <Input placeholder="Instructions" value={newMed.instructions} onChange={e => setNewMed({...newMed, instructions: e.target.value})} style={{ marginBottom: '10px' }}/>
                  <button type="button" onClick={handleAddMedicine} style={{ padding: '8px', background: '#ddd', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Add to List</button>
                </div>
                
                {prescriptForm.medicines.length > 0 && (
                  <div style={{ marginBottom: '20px' }}>
                    <h4>Current List:</h4>
                    <ul>
                      {prescriptForm.medicines.map((m, i) => <li key={i}>{m.name} - {m.dosage}</li>)}
                    </ul>
                  </div>
                )}
                <Button type="submit" disabled={prescriptForm.medicines.length === 0}>Save Prescription</Button>
              </form>
            </ModalContent>
          </ModalOverlay>
        )}

        {showRecordModal && (
          <ModalOverlay onClick={() => setShowRecordModal(false)}>
            <ModalContent onClick={e => e.stopPropagation()}>
              <h2>Upload Medical Document</h2>
              <form onSubmit={handleCreateRecord}>
                <FormGroup>
                  <Label>Category</Label>
                  <select value={recordForm.category} onChange={e => setRecordForm({...recordForm, category: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}>
                    {DOC_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </FormGroup>
                <FormGroup>
                  <Label>Select File</Label>
                  <Input type="file" onChange={e => setRecordForm({...recordForm, file: e.target.files[0]})} required />
                </FormGroup>
                <Button type="submit" disabled={uploading || !recordForm.file}>
                  {uploading ? 'Uploading...' : 'Upload Document'}
                </Button>
              </form>
            </ModalContent>
          </ModalOverlay>
        )}

      </Container>
    </DashboardLayout>
  );
};

export default PatientWorkspace;
