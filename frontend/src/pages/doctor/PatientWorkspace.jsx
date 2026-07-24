import React, { useState, useEffect } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, FileText, Stethoscope, Pill, Plus } from 'lucide-react';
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
  
  // Data states
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [records, setRecords] = useState([]);
  
  // Modals
  const [showConsultModal, setShowConsultModal] = useState(false);
  const [showPrescriptModal, setShowPrescriptModal] = useState(false);
  const [showRecordModal, setShowRecordModal] = useState(false);

  // Form states
  const [consultForm, setConsultForm] = useState({ diagnosis: '', observations: '', doctorNotes: '', notes: '' });
  const [prescriptForm, setPrescriptForm] = useState({ notes: '', medicines: [] });
  const [newMed, setNewMed] = useState({ name: '', dosage: '', morning: false, afternoon: false, night: false, instructions: '', durationDays: 1 });
  const [recordForm, setRecordForm] = useState({ type: 'LAB_RESULT', description: '' });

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
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateConsultation = async (e) => {
    e.preventDefault();
    try {
      await createConsultation(id, {
        primaryDiagnosis: consultForm.diagnosis,
        observations: consultForm.observations,
        doctorNotes: consultForm.doctorNotes,
        notes: consultForm.notes,
      });
      setShowConsultModal(false);
      setConsultForm({ diagnosis: '', observations: '', doctorNotes: '', notes: '' });
      fetchData();
    } catch (err) {
      console.error(err);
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
    try {
      await api.post('/health-records', { ...recordForm, patientId: id, recordDate: new Date() });
      setShowRecordModal(false);
      setRecordForm({ type: 'LAB_RESULT', description: '' });
      fetchData();
    } catch (err) {
      console.error(err);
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
          <Tab active={activeTab === 'records'} onClick={() => setActiveTab('records')}><FileText size={18}/> Health Records</Tab>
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
                  <Button onClick={() => setShowConsultModal(true)} style={{ width: '100%', marginBottom: '10px' }}><Plus size={16}/> New Consultation</Button>
                  <Button onClick={() => setShowPrescriptModal(true)} style={{ width: '100%', marginBottom: '10px' }}><Plus size={16}/> Write Prescription</Button>
                  <Button onClick={() => setShowRecordModal(true)} style={{ width: '100%' }}><Plus size={16}/> Upload Record</Button>
                </div>
              </div>
            </ContentArea>
          )}

          {activeTab === 'consultations' && (
            <ContentArea key="consultations" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <ActionHeader>
                <h2>Consultation History</h2>
                <Button onClick={() => setShowConsultModal(true)}><Plus size={16}/> New Consultation</Button>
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
                <h2>Prescriptions</h2>
                <Button onClick={() => setShowPrescriptModal(true)}><Plus size={16}/> Write Prescription</Button>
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
                <h2>Health Records</h2>
                <Button onClick={() => setShowRecordModal(true)}><Plus size={16}/> Upload Record</Button>
              </ActionHeader>
              {records.length === 0 ? <p>No health records found.</p> : (
                records.map(r => (
                  <div key={r.id} style={{ borderBottom: '1px solid #eee', padding: '15px 0' }}>
                    <strong>{r.type}</strong> - {new Date(r.recordDate || r.createdAt).toLocaleDateString()}
                    <p style={{ color: '#666', fontSize: '0.9rem', margin: '5px 0' }}>{r.description}</p>
                  </div>
                ))
              )}
            </ContentArea>
          )}
        </AnimatePresence>

        {/* Modals */}
        {showConsultModal && (
          <ModalOverlay onClick={() => setShowConsultModal(false)}>
            <ModalContent onClick={e => e.stopPropagation()}>
              <h2>New Consultation</h2>
              <form onSubmit={handleCreateConsultation}>
                <FormGroup>
                  <Label>Diagnosis</Label>
                  <Input required value={consultForm.diagnosis} onChange={e => setConsultForm({...consultForm, diagnosis: e.target.value})} />
                </FormGroup>
                <FormGroup>
                  <Label>Observations</Label>
                  <Textarea value={consultForm.observations} onChange={e => setConsultForm({...consultForm, observations: e.target.value})} />
                </FormGroup>
                <FormGroup>
                  <Label>Doctor Notes (Internal)</Label>
                  <Textarea value={consultForm.doctorNotes} onChange={e => setConsultForm({...consultForm, doctorNotes: e.target.value})} />
                </FormGroup>
                <Button type="submit">Save Consultation</Button>
              </form>
            </ModalContent>
          </ModalOverlay>
        )}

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
              <h2>Add Health Record</h2>
              <form onSubmit={handleCreateRecord}>
                <FormGroup>
                  <Label>Record Type</Label>
                  <select value={recordForm.type} onChange={e => setRecordForm({...recordForm, type: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}>
                    <option value="LAB_RESULT">Lab Result</option>
                    <option value="SCAN">Scan (X-Ray/MRI)</option>
                    <option value="VITAL_SIGNS">Vital Signs</option>
                    <option value="CLINICAL_NOTE">Clinical Note</option>
                  </select>
                </FormGroup>
                <FormGroup>
                  <Label>Description</Label>
                  <Textarea value={recordForm.description} onChange={e => setRecordForm({...recordForm, description: e.target.value})} />
                </FormGroup>
                <Button type="submit">Save Record</Button>
              </form>
            </ModalContent>
          </ModalOverlay>
        )}

      </Container>
    </DashboardLayout>
  );
};

export default PatientWorkspace;
