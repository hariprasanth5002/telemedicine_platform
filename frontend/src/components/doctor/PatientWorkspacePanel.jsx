import React, { useState, useEffect } from 'react';
import { styled } from '@mui/system';
import { theme } from '../../theme/constants';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Activity, FileText, Stethoscope, Pill, Plus, Eye, Download, Upload, Bot, Edit2, Check, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';
import { createConsultation } from '../../services/consultationService';
import { createPrescription, updatePrescription, deletePrescription } from '../../services/prescriptionService';
import { getPatientHealthRecords, createHealthRecord, updateHealthRecord } from '../../services/healthRecordService';
import { getPatientById } from '../../offline/patientOfflineService';
import { getDisplayPatientId, normalizePatient } from '../../utils/patientNormalizer';
import { Printer, Trash2 } from 'lucide-react';
import MedicalAssistantChat from '../../components/ai/MedicalAssistantChat';


const Container = styled('div')({
  width: '100%',
  height: '100%',
  display: 'flex',
  flexDirection: 'column',
  overflowY: 'auto'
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

const Card = styled('div')({
  backgroundColor: theme.colors.background.paper,
  borderRadius: theme.radius.lg,
  padding: theme.spacing.xl,
  boxShadow: theme.shadows.sm,
  border: `1px solid ${theme.colors.divider}`,
});

const Header = styled('div')({
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: `${theme.spacing.lg} ${theme.spacing.xl}`,
  borderBottom: `1px solid ${theme.colors.divider}`,
  backgroundColor: theme.colors.background.paper,
});

const PatientMeta = styled('div')({
  display: 'flex',
  alignItems: 'center',
  gap: theme.spacing.lg,
});

const Avatar = styled('div')({
  width: 52,
  height: 52,
  borderRadius: '50%',
  backgroundColor: theme.colors.primary.main,
  color: '#fff',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '1.4rem',
  fontWeight: 700,
});

const PatientInfo = styled('div')({
  '& h1': { margin: 0, fontSize: '1.3rem', color: theme.colors.primary.dark },
  '& .meta': { display: 'flex', gap: 12, marginTop: 4, color: theme.colors.text.secondary, fontSize: '0.85rem' },
});

const Badge = styled('span')({
  padding: '4px 14px',
  borderRadius: 20,
  backgroundColor: `${theme.colors.success.main}20`,
  color: theme.colors.success.main,
  fontWeight: 700,
  fontSize: '0.85rem',
});

const TabContainer = styled('div')({
  display: 'flex',
  borderBottom: `1px solid ${theme.colors.divider}`,
  backgroundColor: theme.colors.background.paper,
});

const SectionTitle = styled('h2')({
  margin: 0,
  fontSize: '1.1rem',
  fontWeight: 700,
  color: theme.colors.primary.dark,
});

const PatientWorkspacePanel = ({ patientId }) => {
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [activeTab, setActiveTab] = useState('overview');
  const [workspaceState, setWorkspaceState] = useState('READ_ONLY'); // UPCOMING, READY_TO_START, ONGOING, EDITING_WINDOW, READ_ONLY
  const [timeRemaining, setTimeRemaining] = useState(0); // seconds
  const [activeAppointmentId, setActiveAppointmentId] = useState(null);
  
  // Data states
  const [consultations, setConsultations] = useState([]);
  const [prescriptions, setPrescriptions] = useState([]);
  const [records, setRecords] = useState([]);
  
  const [showPrescriptModal, setShowPrescriptModal] = useState(false);
  const [showNotesModal, setShowNotesModal] = useState(false);

  const [editingPrescriptionId, setEditingPrescriptionId] = useState(null);
  const [prescriptForm, setPrescriptForm] = useState({ diagnosis: '', notes: '', medicines: [] });
  const [newMed, setNewMed] = useState({ 
    name: '', dosage: '', morning: false, afternoon: false, night: false, 
    foodTiming: 'AFTER_FOOD', durationDays: 1, instructions: '' 
  });
  
  const [notesForm, setNotesForm] = useState({ clinicalNotes: '', primaryDiagnosis: '', severity: 'MILD' });
  const [savingNotes, setSavingNotes] = useState(false);

  const [editingField, setEditingField] = useState(null);
  const [editingValue, setEditingValue] = useState('');
  const [isSavingField, setIsSavingField] = useState(false);
  const [fieldSaveError, setFieldSaveError] = useState('');

  const openCreatePrescription = () => {
    setEditingPrescriptionId(null);
    setPrescriptForm({ diagnosis: latestRecord?.primaryDiagnosis || '', notes: '', medicines: [] });
    setNewMed({ name: '', dosage: '', morning: false, afternoon: false, night: false, foodTiming: 'AFTER_FOOD', durationDays: 1, instructions: '' });
    setShowPrescriptModal(true);
  };

  const openEditPrescription = (prescription) => {
    setEditingPrescriptionId(prescription.id);
    const existingMeds = (prescription.medicines || []).map(m => ({
      name: m.brandName || m.genericName || m.medicineName || m.name || '',
      brandName: m.brandName || m.genericName || m.medicineName || m.name || '',
      genericName: m.genericName || '',
      dosage: m.dosage || m.strength || '',
      morning: m.morning || false,
      afternoon: m.afternoon || false,
      night: m.night || false,
      foodTiming: m.foodTiming || 'AFTER_FOOD',
      durationDays: m.durationDays || 1,
      instructions: m.instructions || ''
    }));
    setPrescriptForm({
      diagnosis: prescription.diagnosis || '',
      notes: prescription.notes || '',
      medicines: existingMeds
    });
    setNewMed({ name: '', dosage: '', morning: false, afternoon: false, night: false, foodTiming: 'AFTER_FOOD', durationDays: 1, instructions: '' });
    setShowPrescriptModal(true);
  };

  const handleEditClick = (field, currentValue) => {
    setEditingField(field);
    setEditingValue(currentValue || '');
    setFieldSaveError('');
  };

  const handleAddMedicine = () => {
    if (!newMed.name || !newMed.dosage) return;
    setPrescriptForm(prev => ({
      ...prev,
      medicines: [...prev.medicines, { ...newMed, brandName: newMed.name }]
    }));
    setNewMed({ name: '', dosage: '', morning: false, afternoon: false, night: false, foodTiming: 'AFTER_FOOD', durationDays: 1, instructions: '' });
  };

  const handleRemoveMedicine = (index) => {
    setPrescriptForm(prev => ({
      ...prev,
      medicines: prev.medicines.filter((_, i) => i !== index)
    }));
  };

  const handleSavePrescription = async (e) => {
    e.preventDefault();
    try {
      let finalMedicines = [...prescriptForm.medicines];
      if (newMed.name && newMed.dosage) {
        finalMedicines.push({ ...newMed, brandName: newMed.name });
      }

      if (finalMedicines.length === 0) {
        alert('Please add at least one medicine to the prescription.');
        return;
      }

      if (editingPrescriptionId) {
        await updatePrescription(editingPrescriptionId, {
          patientId,
          diagnosis: prescriptForm.diagnosis,
          notes: prescriptForm.notes,
          medicines: finalMedicines
        });
      } else {
        await createPrescription({
          patientId,
          diagnosis: prescriptForm.diagnosis,
          notes: prescriptForm.notes,
          medicines: finalMedicines
        });
      }
      setShowPrescriptModal(false);
      setEditingPrescriptionId(null);
      setPrescriptForm({ diagnosis: '', notes: '', medicines: [] });
      setNewMed({ name: '', dosage: '', morning: false, afternoon: false, night: false, foodTiming: 'AFTER_FOOD', durationDays: 1, instructions: '' });
      await fetchData();
    } catch (e) {
      console.error('Failed to save prescription:', e);
      alert(e.response?.data?.message || 'Failed to save prescription');
    }
  };

  const handleSaveField = async (field, category) => {
    try {
      setIsSavingField(true);
      const existingRec = records.find(r => r.type === 'GENERAL_CHECKUP') || (records.length > 0 ? records[0] : null);
      let payload = existingRec ? { ...existingRec } : { patientId, type: 'GENERAL_CHECKUP' };

      if (category === 'vitals') {
        let val = editingValue;
        const numFields = ['pulse', 'temperature', 'sugar', 'oxygenSaturation', 'height', 'weight'];
        if (numFields.includes(field)) {
          val = parseFloat(editingValue);
          if (isNaN(val)) val = null;
        }
        payload.vitals = { ...(payload.vitals || {}), [field]: val };
      } else if (category === 'array') {
        payload[field] = editingValue.split(',').map(s => s.trim()).filter(Boolean);
      } else {
        payload[field] = editingValue;
      }

      if (payload.id) {
        await updateHealthRecord(payload.id, payload);
      } else {
        await createHealthRecord(payload);
      }
      
      setEditingField(null);
      setFieldSaveError('');
      await fetchData();
    } catch (e) {
      console.error(e);
      const backendMsg = e.response?.data?.message || e.response?.data?.error || null;
      setFieldSaveError(backendMsg || `Failed to save "${field}". Check your permissions or try again.`);
    } finally {
      setIsSavingField(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [patientId]);

  const fetchData = async () => {
    // 1. Fetch patient profile (with offline fallback)
    try {
      if (patientId && patientId.startsWith('LOCAL-PAT-')) {
        const localP = await getPatientById(patientId);
        if (localP) setPatient(localP);
      } else {
        const res = await api.get(`/doctor/patients/${patientId}`);
        const raw = res.data.data || res.data;
        // Normalize to ensure patientId (PAT-...) is set, not MongoDB _id
        setPatient(normalizePatient(raw));
      }
    } catch (err) {
      console.warn('Failed to load patient from server, trying local cache', err);
      const localP = await getPatientById(patientId);
      if (localP) setPatient(localP);
    }

    // Load each data section independently so one 401 doesn't kill the whole panel
    try {
      const consultRes = await api.get(`/consultations/patient/${patientId}`);
      setConsultations(consultRes.data.data || []);
    } catch (e) { console.warn('Consultations load failed', e?.response?.status); }

    try {
      const recordRes = await getPatientHealthRecords(patientId);
      const recList = recordRes.data?.data || recordRes.data || [];
      setRecords(Array.isArray(recList) ? recList : []);
      if (recList.length > 0) {
        const latestRec = recList[recList.length - 1];
        setNotesForm({
          clinicalNotes: latestRec.clinicalNotes || '',
          primaryDiagnosis: latestRec.primaryDiagnosis || '',
          severity: latestRec.severity || 'MILD'
        });
      }
    } catch (e) { console.warn('Health records load failed', e?.response?.status); }

    try {
      const prescriptRes = await api.get(`/prescriptions/patient/${patientId}`);
      setPrescriptions(prescriptRes.data.data || []);
    } catch (e) { console.warn('Prescriptions load failed', e?.response?.status); }

    try {
      const stateRes = await api.get(`/appointments/workspace-state/${patientId}`);
      if (stateRes.data.success && stateRes.data.data) {
        const stateData = stateRes.data.data;
        setWorkspaceState(stateData.state);
        setActiveAppointmentId(stateData.appointmentId);
        setTimeRemaining(stateData.timeRemainingSeconds || 0);
      }
    } catch (e) { console.warn('Workspace state load failed', e?.response?.status); }
  };

  useEffect(() => {
    let interval = null;
    if (workspaceState === 'EDITING_WINDOW') {
      interval = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            setWorkspaceState('READ_ONLY');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [workspaceState]);

  const handleStartConsultation = async () => {
    try {
      if (workspaceState === 'READY_TO_START' && activeAppointmentId) {
        await api.post(`/appointments/${activeAppointmentId}/start`);
      }
      const newConsultation = await createConsultation(patientId, {
        appointmentId: activeAppointmentId || null,
        status: 'IN_PROGRESS'
      });
      navigate(`/doctor/consultation/${newConsultation.id}`, { state: { patientId: patientId } });
    } catch (e) {
      console.error(e);
      alert('Failed to start consultation');
    }
  };

  const handleSaveClinicalNotes = async (e) => {
    e.preventDefault();
    try {
      setSavingNotes(true);
      const existingRec = records.length > 0 ? records[records.length - 1] : null;
      if (existingRec && existingRec.id) {
        await updateHealthRecord(existingRec.id, {
          ...existingRec,
          clinicalNotes: notesForm.clinicalNotes,
          primaryDiagnosis: notesForm.primaryDiagnosis,
          severity: notesForm.severity,
          patientId: patientId
        });
      } else {
        await createHealthRecord({
          patientId: patientId,
          clinicalNotes: notesForm.clinicalNotes,
          primaryDiagnosis: notesForm.primaryDiagnosis,
          severity: notesForm.severity,
          type: 'GENERAL_CHECKUP',
        });
      }
      setShowNotesModal(false);
      fetchData();
    } catch (e) {
      console.error(e);
      alert('Failed to save clinical notes');
    } finally {
      setSavingNotes(false);
    }
  };

  if (!patient) return <Container>Loading Patient Workspace...</Container>;

  const latestRecord = records.find(r => r.type === 'GENERAL_CHECKUP') || (records.length > 0 ? records[0] : null);
  const vitals = latestRecord?.vitals;
  const bmi = vitals?.height && vitals?.weight && vitals?.height > 0
    ? (vitals.weight / Math.pow(vitals.height / 100, 2)).toFixed(1)
    : (vitals?.bmi || null);

  return (
    <Container>
      <Header>
        <PatientMeta>
          <Avatar>{patient.fullName ? patient.fullName.charAt(0) : 'P'}</Avatar>
          <PatientInfo>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0 }}>{patient.fullName}</h1>
              <span style={{
                background: '#e0f2fe',
                color: '#0284c7',
                border: '1px solid #bae6fd',
                padding: '3px 10px',
                borderRadius: '8px',
                fontSize: '0.85rem',
                fontWeight: 700,
                letterSpacing: '0.05em'
              }}>
                ID: {getDisplayPatientId(patient)}
              </span>
            </div>
            <div className="meta" style={{ marginTop: 6 }}>
              <span>{patient.mobile}</span>
              <span>{patient.email}</span>
              {patient.gender && <span>{patient.gender}</span>}
              {patient.age && <span>{patient.age} yrs</span>}
            </div>
          </PatientInfo>
        </PatientMeta>
        <Badge>Active Patient</Badge>
      </Header>

      <TabContainer>
        <Tab active={activeTab === 'overview'} onClick={() => setActiveTab('overview')}>Overview</Tab>
        <Tab active={activeTab === 'consultations'} onClick={() => setActiveTab('consultations')}>Consultations</Tab>
        <Tab active={activeTab === 'prescriptions'} onClick={() => setActiveTab('prescriptions')}>Prescriptions</Tab>
        <Tab active={activeTab === 'records'} onClick={() => setActiveTab('records')}>Medical Documents</Tab>
        <Tab active={activeTab === 'ai_assistant'} onClick={() => setActiveTab('ai_assistant')}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Activity size={16} /> AI Assistant
          </div>
        </Tab>
      </TabContainer>

      <AnimatePresence mode="wait">
        {activeTab === 'overview' && (
          <ContentArea key="overview" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <SectionTitle style={{ marginBottom: '16px' }}>Patient Overview & Health Records</SectionTitle>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '20px' }}>
              
              <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                <Card>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Activity size={18} color="#0057a0" /> Clinical Vitals & Measurements
                    </h3>
                  </div>

                  {/* Inline error banner */}
                  {fieldSaveError && (
                    <div style={{ background: '#fef2f2', border: '1px solid #fca5a5', borderRadius: 8, padding: '10px 14px', color: '#dc2626', fontSize: '0.85rem', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span>⚠ {fieldSaveError}</span>
                      <button onClick={() => setFieldSaveError('')} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', fontSize: '1rem', lineHeight: 1 }}>×</button>
                    </div>
                  )}

                  {(() => {
                    const renderEditableField = (label, fieldName, currentValue, category, formatter) => {
                      const isEditing = editingField === fieldName;
                      return (
                        <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0', position: 'relative' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>{label}</div>
                            {!isEditing && (
                              <button onClick={() => handleEditClick(fieldName, currentValue)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#94a3b8' }}>
                                <Edit2 size={12} />
                              </button>
                            )}
                          </div>
                          {isEditing ? (
                            <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                              <input 
                                autoFocus
                                value={editingValue} 
                                onChange={e => setEditingValue(e.target.value)}
                                style={{ width: '100%', padding: '4px 8px', fontSize: '0.9rem', border: '1px solid #cbd5e1', borderRadius: 4 }}
                                disabled={isSavingField}
                              />
                              <button onClick={() => handleSaveField(fieldName, category)} disabled={isSavingField} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><Check size={14}/></button>
                              <button onClick={() => setEditingField(null)} disabled={isSavingField} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><X size={14}/></button>
                            </div>
                          ) : (
                            <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginTop: 4 }}>
                              {formatter ? formatter(currentValue) : (currentValue != null && currentValue !== '' ? currentValue : 'N/A')}
                            </div>
                          )}
                        </div>
                      );
                    };

                    return (
                      <>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>Basic Info</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginBottom: '16px' }}>
                          {renderEditableField('HEIGHT', 'height', vitals?.height, 'vitals', v => v ? `${v} cm` : 'N/A')}
                          {renderEditableField('WEIGHT', 'weight', vitals?.weight, 'vitals', v => v ? `${v} kg` : 'N/A')}
                          <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>BMI (DERIVED)</div>
                            <div style={{ fontSize: '1rem', fontWeight: 700, color: bmi > 25 ? '#dc2626' : '#0f172a', marginTop: 4 }}>
                              {bmi ? `${bmi} kg/m²` : 'N/A'}
                            </div>
                          </div>
                          {renderEditableField('BLOOD GROUP', 'bloodGroup', vitals?.bloodGroup, 'vitals', null)}
                        </div>

                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: 6 }}>Clinical Vitals</div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px', marginBottom: '16px' }}>
                          {renderEditableField('BLOOD PRESSURE', 'bloodPressure', vitals?.bloodPressure, 'vitals', null)}
                          {renderEditableField('PULSE RATE', 'pulse', vitals?.pulse, 'vitals', v => v ? `${v} bpm` : 'N/A')}
                          {renderEditableField('SPO2 (OXYGEN)', 'oxygenSaturation', vitals?.oxygenSaturation, 'vitals', v => v ? `${v}%` : 'N/A')}
                          {renderEditableField('TEMPERATURE', 'temperature', vitals?.temperature, 'vitals', v => v ? `${v} °F` : 'N/A')}
                          {renderEditableField('BLOOD SUGAR', 'sugar', vitals?.sugar, 'vitals', v => v ? `${v} mg/dL` : 'N/A')}
                        </div>
                      </>
                    );
                  })()}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.85rem', marginBottom: 16 }}>
                    <div style={{ background: '#f1f5f9', padding: '12px', borderRadius: '10px', position: 'relative' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <div style={{ fontWeight: 600, color: '#475569' }}>Conditions & Allergies</div>
                      </div>
                      
                      {/* Conditions inline edit */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>Conditions:</strong>
                        {editingField !== 'medicalConditions' && (
                          <button onClick={() => handleEditClick('medicalConditions', latestRecord?.medicalConditions?.join(', '))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#94a3b8' }}>
                            <Edit2 size={12} />
                          </button>
                        )}
                      </div>
                      {editingField === 'medicalConditions' ? (
                        <div style={{ display: 'flex', gap: 4, marginTop: 4, marginBottom: 8 }}>
                          <input 
                            autoFocus
                            value={editingValue} 
                            onChange={e => setEditingValue(e.target.value)}
                            style={{ width: '100%', padding: '4px 8px', fontSize: '0.9rem', border: '1px solid #cbd5e1', borderRadius: 4 }}
                            placeholder="Comma separated (e.g. Diabetes, Hypertension)"
                          />
                          <button onClick={() => handleSaveField('medicalConditions', 'array')} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><Check size={14}/></button>
                          <button onClick={() => setEditingField(null)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><X size={14}/></button>
                        </div>
                      ) : (
                        <div style={{ marginBottom: 8 }}>{latestRecord?.medicalConditions?.join(', ') || 'None reported'}</div>
                      )}

                      {/* Allergies inline edit */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong>Allergies:</strong>
                        {editingField !== 'allergies' && (
                          <button onClick={() => handleEditClick('allergies', latestRecord?.allergies?.join(', '))} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#94a3b8' }}>
                            <Edit2 size={12} />
                          </button>
                        )}
                      </div>
                      {editingField === 'allergies' ? (
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          <input 
                            autoFocus
                            value={editingValue} 
                            onChange={e => setEditingValue(e.target.value)}
                            style={{ width: '100%', padding: '4px 8px', fontSize: '0.9rem', border: '1px solid #cbd5e1', borderRadius: 4 }}
                            placeholder="Comma separated (e.g. Penicillin, Dust)"
                          />
                          <button onClick={() => handleSaveField('allergies', 'array')} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><Check size={14}/></button>
                          <button onClick={() => setEditingField(null)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><X size={14}/></button>
                        </div>
                      ) : (
                        <div>{latestRecord?.allergies?.join(', ') || 'None reported'}</div>
                      )}
                    </div>
                    
                    <div style={{ background: '#f1f5f9', padding: '12px', borderRadius: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <div style={{ fontWeight: 600, color: '#475569' }}>Doctor's Clinical Notes</div>
                        {editingField !== 'clinicalNotes' && (
                          <button onClick={() => handleEditClick('clinicalNotes', latestRecord?.clinicalNotes)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#94a3b8' }}>
                            <Edit2 size={12} />
                          </button>
                        )}
                      </div>
                      {editingField === 'clinicalNotes' ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
                          <textarea 
                            autoFocus
                            rows={3}
                            value={editingValue} 
                            onChange={e => setEditingValue(e.target.value)}
                            style={{ width: '100%', padding: '4px 8px', fontSize: '0.9rem', border: '1px solid #cbd5e1', borderRadius: 4, resize: 'vertical' }}
                          />
                          <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                            <button onClick={() => setEditingField(null)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 4, padding: '4px 8px', cursor: 'pointer' }}><X size={14}/></button>
                            <button onClick={() => handleSaveField('clinicalNotes', 'text')} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: 4, padding: '4px 8px', cursor: 'pointer' }}><Check size={14}/></button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontStyle: latestRecord?.clinicalNotes ? 'normal' : 'italic', color: latestRecord?.clinicalNotes ? '#0f172a' : '#94a3b8', whiteSpace: 'pre-wrap' }}>
                          {latestRecord?.clinicalNotes || 'No notes added yet for this record.'}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Diagnosis & Lifestyle Summary */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '0.85rem' }}>
                    <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <div style={{ fontWeight: 600, color: '#475569' }}>Primary Diagnosis</div>
                        {editingField !== 'primaryDiagnosis' && (
                          <button onClick={() => handleEditClick('primaryDiagnosis', latestRecord?.primaryDiagnosis)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#94a3b8' }}>
                            <Edit2 size={12} />
                          </button>
                        )}
                      </div>
                      {editingField === 'primaryDiagnosis' ? (
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          <input 
                            autoFocus
                            value={editingValue} 
                            onChange={e => setEditingValue(e.target.value)}
                            style={{ width: '100%', padding: '4px 8px', fontSize: '0.9rem', border: '1px solid #cbd5e1', borderRadius: 4 }}
                          />
                          <button onClick={() => handleSaveField('primaryDiagnosis', 'text')} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><Check size={14}/></button>
                          <button onClick={() => setEditingField(null)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><X size={14}/></button>
                        </div>
                      ) : (
                        <div style={{ fontWeight: 600, color: latestRecord?.primaryDiagnosis ? '#0f172a' : '#94a3b8' }}>
                          {latestRecord?.primaryDiagnosis || 'Not specified'}
                        </div>
                      )}
                    </div>

                    <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <div style={{ fontWeight: 600, color: '#475569' }}>Doctor Instructions</div>
                        {editingField !== 'doctorInstructions' && (
                          <button onClick={() => handleEditClick('doctorInstructions', latestRecord?.doctorInstructions)} style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#94a3b8' }}>
                            <Edit2 size={12} />
                          </button>
                        )}
                      </div>
                      {editingField === 'doctorInstructions' ? (
                        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                          <input 
                            autoFocus
                            value={editingValue} 
                            onChange={e => setEditingValue(e.target.value)}
                            style={{ width: '100%', padding: '4px 8px', fontSize: '0.9rem', border: '1px solid #cbd5e1', borderRadius: 4 }}
                          />
                          <button onClick={() => handleSaveField('doctorInstructions', 'text')} style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><Check size={14}/></button>
                          <button onClick={() => setEditingField(null)} style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 4, padding: '4px', cursor: 'pointer' }}><X size={14}/></button>
                        </div>
                      ) : (
                        <div style={{ color: latestRecord?.doctorInstructions ? '#0f172a' : '#94a3b8' }}>
                          {latestRecord?.doctorInstructions || 'No instructions added.'}
                        </div>
                      )}
                    </div>
                  </div>
                </Card>

                {/* ── Lifestyle Card ─────────────────────────────────────────── */}
                <Card>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#1e293b', display: 'flex', alignItems: 'center', gap: 8 }}>
                      🌿 Lifestyle & Social History
                    </h3>
                    <span style={{ fontSize: '0.75rem', color: '#64748b', fontStyle: 'italic' }}>Recorded by doctor or health worker</span>
                  </div>

                  {(() => {
                    const LIFESTYLE_OPTIONS = {
                      smoking:  ['Never smoked', 'Former smoker', 'Current smoker – occasional', 'Current smoker – daily'],
                      alcohol:  ['Non-drinker', 'Occasional drinker', 'Moderate drinker', 'Heavy drinker'],
                      exercise: ['Sedentary', 'Light (1-2 days/week)', 'Moderate (3-4 days/week)', 'Active (5+ days/week)'],
                      diet:     ['Balanced', 'Vegetarian', 'Vegan', 'High-fat / Junk food', 'Diabetic diet', 'Low-sodium'],
                      sleep:    ['< 5 hours', '5–6 hours', '7–8 hours (recommended)', '> 8 hours', 'Irregular sleep pattern'],
                    };

                    const LIFESTYLE_ICONS = {
                      smoking: '🚬', alcohol: '🍺', exercise: '🏃', diet: '🥗', sleep: '😴'
                    };

                    const renderLifestyleField = (label, field) => {
                      const isEditing = editingField === field;
                      const currentVal = latestRecord?.[field] || null;
                      const options = LIFESTYLE_OPTIONS[field];

                      return (
                        <div style={{
                          background: '#f8fafc', padding: '12px', borderRadius: '10px',
                          border: '1px solid #e2e8f0', position: 'relative'
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                              {LIFESTYLE_ICONS[field]} {label}
                            </div>
                            {!isEditing && (
                              <button
                                onClick={() => handleEditClick(field, currentVal || '')}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#94a3b8' }}
                                title={`Edit ${label}`}
                              >
                                <Edit2 size={12} />
                              </button>
                            )}
                          </div>

                          {isEditing ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                              <select
                                autoFocus
                                value={editingValue}
                                onChange={e => setEditingValue(e.target.value)}
                                disabled={isSavingField}
                                style={{
                                  width: '100%', padding: '6px 8px', fontSize: '0.88rem',
                                  border: '1px solid #6366f1', borderRadius: 6,
                                  background: '#fff', color: '#0f172a', cursor: 'pointer'
                                }}
                              >
                                <option value="">— Not recorded —</option>
                                {options.map(opt => (
                                  <option key={opt} value={opt}>{opt}</option>
                                ))}
                              </select>
                              <div style={{ display: 'flex', gap: 4, justifyContent: 'flex-end' }}>
                                <button
                                  onClick={() => setEditingField(null)}
                                  disabled={isSavingField}
                                  style={{ background: '#ef4444', color: 'white', border: 'none', borderRadius: 4, padding: '4px 8px', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
                                >
                                  <X size={12} /> Cancel
                                </button>
                                <button
                                  onClick={() => handleSaveField(field, 'text')}
                                  disabled={isSavingField}
                                  style={{ background: '#10b981', color: 'white', border: 'none', borderRadius: 4, padding: '4px 8px', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 4 }}
                                >
                                  <Check size={12} /> {isSavingField ? 'Saving…' : 'Save'}
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div style={{
                              fontSize: '0.92rem', fontWeight: currentVal ? 600 : 400,
                              color: currentVal ? '#0f172a' : '#94a3b8',
                              fontStyle: currentVal ? 'normal' : 'italic'
                            }}>
                              {currentVal || 'Not recorded'}
                            </div>
                          )}
                        </div>
                      );
                    };

                    return (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: '12px' }}>
                        {renderLifestyleField('Smoking', 'smoking')}
                        {renderLifestyleField('Alcohol', 'alcohol')}
                        {renderLifestyleField('Exercise', 'exercise')}
                        {renderLifestyleField('Diet', 'diet')}
                        {renderLifestyleField('Sleep', 'sleep')}
                      </div>
                    );
                  })()}
                </Card>

              </div>

              <Card>
                <h3 style={{ marginTop: 0, marginBottom: '16px' }}>Quick Actions</h3>
                
                {workspaceState === 'READ_ONLY' && (
                  <div style={{ marginBottom: '16px', padding: '10px 14px', background: '#fee2e2', border: '1px solid #fca5a5', borderRadius: '8px', color: '#991b1b', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={16} /> No active appointment. Modifications are disabled.
                  </div>
                )}
                {workspaceState === 'EDITING_WINDOW' && (
                  <div style={{ marginBottom: '16px', padding: '10px 14px', background: '#e0f2fe', border: '1px solid #bae6fd', borderRadius: '8px', color: '#0369a1', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={16} /> Post-consultation editing window: {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')} remaining
                  </div>
                )}
                {workspaceState === 'READY_TO_START' && (
                  <div style={{ marginBottom: '16px', padding: '10px 14px', background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '8px', color: '#166534', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={16} /> Appointment is ready to start.
                  </div>
                )}
                {workspaceState === 'ONGOING' && (
                  <div style={{ marginBottom: '16px', padding: '10px 14px', background: '#dcfce7', border: '1px solid #bbf7d0', borderRadius: '8px', color: '#166534', fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <Activity size={16} /> Appointment is ongoing.
                  </div>
                )}

                <Button disabled={workspaceState !== 'READY_TO_START' && workspaceState !== 'ONGOING'} onClick={handleStartConsultation} style={{ width: '100%', marginBottom: '10px', opacity: (workspaceState === 'READY_TO_START' || workspaceState === 'ONGOING') ? 1 : 0.6 }}>
                  <Plus size={16}/> {workspaceState === 'ONGOING' ? 'Go to Consultation' : 'Start Consultation'}
                </Button>
                <Button disabled={workspaceState !== 'ONGOING' && workspaceState !== 'EDITING_WINDOW'} onClick={openCreatePrescription} style={{ width: '100%', opacity: (workspaceState === 'ONGOING' || workspaceState === 'EDITING_WINDOW') ? 1 : 0.6 }}>
                  <Plus size={16}/> Write Prescription
                </Button>
              </Card>

            </div>
          </ContentArea>
        )}

        {activeTab === 'consultations' && (
          <ContentArea key="consultations" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ActionHeader>
              <div>
                <h2>Consultation History</h2>
                {workspaceState === 'READ_ONLY' && <p style={{ margin: '4px 0 0', color: '#dc2626', fontSize: '0.85rem', fontWeight: 600 }}>No active appointment. Modifications are disabled.</p>}
                {workspaceState === 'EDITING_WINDOW' && <p style={{ margin: '4px 0 0', color: '#0369a1', fontSize: '0.85rem', fontWeight: 600 }}>Editing Window: {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')} remaining</p>}
              </div>
              <Button disabled={workspaceState !== 'READY_TO_START' && workspaceState !== 'ONGOING'} onClick={handleStartConsultation} style={{ opacity: (workspaceState === 'READY_TO_START' || workspaceState === 'ONGOING') ? 1 : 0.6 }}><Plus size={16}/> Start Consultation</Button>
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
                {workspaceState === 'EDITING_WINDOW' && <p style={{ margin: '4px 0 0', color: '#0369a1', fontSize: '0.85rem', fontWeight: 600 }}>Editing Window: {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')} remaining</p>}
              </div>
              <Button onClick={openCreatePrescription}><Plus size={16}/> Write Prescription</Button>
            </ActionHeader>
            {prescriptions.length === 0 ? (
              <div style={{ padding: '40px 20px', textAlign: 'center', color: '#94a3b8' }}>
                <Pill size={40} style={{ marginBottom: 10, opacity: 0.5 }} />
                <p>No prescriptions recorded for this patient yet.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {prescriptions.map(p => (
                  <div key={p.id} style={{ border: '1px solid #e2e8f0', borderRadius: 12, padding: 18, background: '#fff', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, borderBottom: '1px solid #f1f5f9', paddingBottom: 10 }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '1rem', color: '#0f172a' }}>
                          Prescription for {p.diagnosis || 'General Consultation'}
                        </div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
                          Issued on {new Date(p.prescriptionDate || p.createdAt || Date.now()).toLocaleDateString()}
                          {p.doctorSignature ? ` • Prescribed by ${p.doctorSignature}` : ''}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          onClick={() => openEditPrescription(p)}
                          style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #6366f1', color: '#4f46e5', background: '#eef2ff', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                        >
                          <Edit2 size={13} /> Edit
                        </button>
                        <button
                          onClick={() => navigate(`/prescription/${p.id}/print`)}
                          style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #cbd5e1', color: '#475569', background: '#f8fafc', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4 }}
                        >
                          <Printer size={13} /> Print / View PDF
                        </button>
                      </div>
                    </div>

                    {/* Medicines */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {(p.medicines || []).map((m, i) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f8fafc', padding: '10px 14px', borderRadius: 8, border: '1px solid #f1f5f9' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <Pill size={16} color="#0057a0" />
                            <div>
                              <strong style={{ color: '#1e293b' }}>{m.brandName || m.genericName || m.medicineName || m.name}</strong>
                              <span style={{ marginLeft: 8, fontSize: '0.85rem', color: '#64748b' }}>
                                {m.dosage || m.strength || ''} {m.foodTiming ? `(${m.foodTiming.replace(/_/g, ' ')})` : ''}
                              </span>
                              {m.instructions && (
                                <div style={{ fontSize: '0.78rem', color: '#94a3b8', marginTop: 2 }}>
                                  Instructions: {m.instructions}
                                </div>
                              )}
                            </div>
                          </div>
                          <div style={{ fontSize: '0.82rem', color: '#475569', textAlign: 'right' }}>
                            <div>
                              {[m.morning ? 'Morning' : null, m.afternoon ? 'Afternoon' : null, m.night ? 'Night' : null].filter(Boolean).join(' - ') || 'As directed'}
                            </div>
                            <div style={{ color: '#94a3b8', fontSize: '0.75rem' }}>
                              {m.durationDays ? `${m.durationDays} days` : ''}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>

                    {p.notes && (
                      <div style={{ marginTop: 10, fontSize: '0.85rem', color: '#475569', background: '#fefce8', padding: '8px 12px', borderRadius: 6, border: '1px solid #fef08a' }}>
                        <strong>Doctor's Advice / Notes:</strong> {p.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ContentArea>
        )}

        {activeTab === 'records' && (
          <ContentArea key="records" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <ActionHeader>
              <div>
                <h2>Health Records & Medical Documents</h2>
                <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.85rem' }}>View patient's health records manually recorded by patient / health worker.</p>
              </div>
              <Button onClick={() => setShowNotesModal(true)}>
                <Plus size={16}/> Edit Clinical Observations
              </Button>
            </ActionHeader>

            <Card style={{ marginBottom: '20px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div>
                  <h3 style={{ margin: 0, color: '#1e293b' }}>Wearable Monitoring History</h3>
                  <p style={{ margin: '5px 0 0', color: '#64748b', fontSize: '0.82rem' }}>
                    Readings received from the patient's paired gateway. Historical samples are retained after a device is removed.
                  </p>
                </div>
                <span style={{ padding: '5px 10px', borderRadius: 20, background: '#e0f2fe', color: '#0369a1', fontSize: '0.78rem', fontWeight: 700 }}>
                  {records.filter(r => r.type === 'WEARABLE_VITAL').length} samples
                </span>
              </div>
              {records.filter(r => r.type === 'WEARABLE_VITAL').length === 0 ? (
                <div style={{ marginTop: 14, padding: 18, borderRadius: 10, background: '#f8fafc', color: '#64748b', fontSize: '0.9rem' }}>
                  No wearable readings have been added to this patient's health record yet.
                </div>
              ) : (
                <div style={{ overflowX: 'auto', marginTop: 14 }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 680, fontSize: '0.84rem' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', color: '#64748b', textAlign: 'left' }}>
                        {['Reading date & time', 'Heart rate', 'SpO₂', 'Temperature', 'Resp. rate', 'Steps', 'Device details'].map(label => (
                          <th key={label} style={{ padding: '10px 9px', borderBottom: '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>{label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...records].filter(r => r.type === 'WEARABLE_VITAL')
                        .sort((a, b) => new Date(b.recordDate || b.createdAt || 0) - new Date(a.recordDate || a.createdAt || 0))
                        .map(sample => (
                          <tr key={sample.id} style={{ borderBottom: '1px solid #eef2f7' }}>
                            <td style={{ padding: '10px 9px', whiteSpace: 'nowrap' }}>{(sample.recordDate || sample.createdAt) ? new Date(sample.recordDate || sample.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'medium' }) : 'Time unavailable'}</td>
                            <td style={{ padding: '10px 9px' }}>{sample.vitals?.pulse != null ? sample.vitals.pulse + ' bpm' : '—'}</td>
                            <td style={{ padding: '10px 9px' }}>{sample.vitals?.oxygenSaturation != null ? sample.vitals.oxygenSaturation + '%' : '—'}</td>
                            <td style={{ padding: '10px 9px' }}>{sample.vitals?.temperature != null ? Number(sample.vitals.temperature).toFixed(1) + ' °F' : '—'}</td>
                            <td style={{ padding: '10px 9px' }}>{sample.vitals?.respiratoryRate != null ? sample.vitals.respiratoryRate + ' /min' : '—'}</td>
                            <td style={{ padding: '10px 9px' }}>{sample.vitals?.steps ?? '—'}</td>
                            <td style={{ padding: '10px 9px' }}><div style={{ fontWeight: 600 }}>{sample.uploaderName || 'Wearable Gateway'}</div><div style={{ color: '#64748b', fontSize: '0.72rem', marginTop: 3 }}>Device ID: {sample.sourceDeviceId || 'Not available'}</div></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <Card style={{ marginBottom: '20px' }}>
              <h3 style={{ marginTop: 0, color: '#1e293b' }}>Patient Vitals & Health Summary</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '12px', marginTop: '12px' }}>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>BLOOD PRESSURE</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{vitals?.bloodPressure || 'N/A'}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>PULSE RATE</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{vitals?.pulse ? `${vitals.pulse} bpm` : 'N/A'}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>SPO2 (OXYGEN)</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{vitals?.oxygenSaturation ? `${vitals.oxygenSaturation}%` : 'N/A'}</div>
                </div>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '10px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>TEMPERATURE</div>
                  <div style={{ fontSize: '1rem', fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{vitals?.temperature ? `${vitals.temperature} °F` : 'N/A'}</div>
                </div>
              </div>
            </Card>

            {records.filter(r => r.type === 'UPLOAD' || r.documentUrls?.length > 0).length === 0 ? <p>No document files uploaded by patient/health worker.</p> : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {records.filter(r => r.type === 'UPLOAD' || r.documentUrls?.length > 0).map(doc => (
                  <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: '1px solid #e2e8f0', padding: '12px 16px', borderRadius: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ background: '#e0e7ff', padding: 10, borderRadius: 8, color: '#4f46e5' }}><FileText size={20} /></div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{doc.fileName || doc.category || 'Uploaded Record'}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
                          {doc.category || 'Document'} • Uploaded by {doc.uploaderName || doc.uploaderId || 'Patient/HW'}
                        </div>
                      </div>
                    </div>
                    {doc.fileUrl && (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <a href={api.defaults.baseURL.replace('/api/v1', '') + doc.fileUrl} target="_blank" rel="noreferrer" style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', color: '#475569', display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600, background: '#fff' }}>
                          <Eye size={14} /> Preview
                        </a>
                        <a href={api.defaults.baseURL.replace('/api/v1', '') + doc.fileUrl} download style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #cbd5e1', color: '#475569', display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', fontSize: '0.85rem', fontWeight: 600, background: '#f8fafc' }}>
                          <Download size={14} /> Download
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ContentArea>
        )}

        {activeTab === 'ai_assistant' && (
          <ContentArea key="ai_assistant" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} style={{ padding: 0 }}>
            <MedicalAssistantChat patientId={patientId} />
          </ContentArea>
        )}
      </AnimatePresence>

      {/* Write / Edit Prescription Modal */}
      {showPrescriptModal && (
        <ModalOverlay onClick={() => setShowPrescriptModal(false)}>
          <ModalContent onClick={e => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h2 style={{ margin: 0 }}>{editingPrescriptionId ? 'Edit Prescription' : 'Write Prescription'}</h2>
              <button onClick={() => setShowPrescriptModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSavePrescription}>
              <FormGroup>
                <Label>Primary Diagnosis</Label>
                <Input 
                  placeholder="e.g. Type 2 Diabetes / Acute Pharyngitis" 
                  value={prescriptForm.diagnosis || ''} 
                  onChange={e => setPrescriptForm({...prescriptForm, diagnosis: e.target.value})} 
                />
              </FormGroup>

              {/* Add Medicine Sub-form */}
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '10px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                <h4 style={{ margin: '0 0 12px', color: '#1e293b' }}>Add Medicine</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <Input 
                    placeholder="Medicine Name (e.g. Paracetamol)" 
                    value={newMed.name} 
                    onChange={e => setNewMed({...newMed, name: e.target.value})} 
                  />
                  <Input 
                    placeholder="Dosage (e.g. 500mg)" 
                    value={newMed.dosage} 
                    onChange={e => setNewMed({...newMed, dosage: e.target.value})} 
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '10px' }}>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Food Timing</label>
                    <select
                      value={newMed.foodTiming}
                      onChange={e => setNewMed({...newMed, foodTiming: e.target.value})}
                      style={{ width: '100%', padding: '9px', borderRadius: '8px', border: '1px solid #ddd', marginTop: 4 }}
                    >
                      <option value="AFTER_FOOD">After Food</option>
                      <option value="BEFORE_FOOD">Before Food</option>
                      <option value="WITH_FOOD">With Food</option>
                    </select>
                  </div>
                  <div>
                    <label style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 600 }}>Duration (Days)</label>
                    <Input 
                      type="number" 
                      min="1" 
                      placeholder="Days" 
                      value={newMed.durationDays} 
                      onChange={e => setNewMed({...newMed, durationDays: parseInt(e.target.value) || 1})} 
                      style={{ marginTop: 4 }}
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: '10px' }}>
                  <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="checkbox" checked={newMed.morning} onChange={e => setNewMed({...newMed, morning: e.target.checked})} />
                    Morning
                  </label>
                  <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="checkbox" checked={newMed.afternoon} onChange={e => setNewMed({...newMed, afternoon: e.target.checked})} />
                    Afternoon
                  </label>
                  <label style={{ fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                    <input type="checkbox" checked={newMed.night} onChange={e => setNewMed({...newMed, night: e.target.checked})} />
                    Night
                  </label>
                </div>

                <Input 
                  placeholder="Special Instructions (e.g. Take with warm water)" 
                  value={newMed.instructions} 
                  onChange={e => setNewMed({...newMed, instructions: e.target.value})} 
                  style={{ marginBottom: '10px' }}
                />

                <button 
                  type="button" 
                  onClick={handleAddMedicine} 
                  style={{ padding: '8px 16px', background: '#0057a0', color: '#fff', border: 'none', borderRadius: '6px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}
                >
                  + Add to Prescription
                </button>
              </div>
              
              {/* Medicines List */}
              {prescriptForm.medicines.length > 0 && (
                <div style={{ marginBottom: '16px' }}>
                  <h4 style={{ margin: '0 0 8px', color: '#1e293b' }}>Prescribed Medicines ({prescriptForm.medicines.length}):</h4>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {prescriptForm.medicines.map((m, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f1f5f9', padding: '8px 12px', borderRadius: 6 }}>
                        <div>
                          <strong>{m.brandName || m.name || m.genericName}</strong> - {m.dosage}
                          <span style={{ fontSize: '0.8rem', color: '#64748b', marginLeft: 8 }}>
                            ({[m.morning ? 'M' : '', m.afternoon ? 'A' : '', m.night ? 'N' : ''].filter(Boolean).join('-') || 'As directed'}, {m.durationDays || 1}d)
                          </span>
                        </div>
                        <button type="button" onClick={() => handleRemoveMedicine(i)} style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', padding: 4 }}>
                          <Trash2 size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <FormGroup>
                <Label>Doctor's Advice & Instructions</Label>
                <Textarea 
                  placeholder="Special dietary or lifestyle advice, follow-up instructions..." 
                  value={prescriptForm.notes || ''} 
                  onChange={e => setPrescriptForm({...prescriptForm, notes: e.target.value})} 
                  rows={3}
                />
              </FormGroup>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 16 }}>
                <Button type="button" onClick={() => setShowPrescriptModal(false)} style={{ background: '#e2e8f0', color: '#475569' }}>
                  Cancel
                </Button>
                <Button type="submit" disabled={prescriptForm.medicines.length === 0 && (!newMed.name || !newMed.dosage)}>
                  {editingPrescriptionId ? 'Update Prescription' : 'Save Prescription'}
                </Button>
              </div>
            </form>
          </ModalContent>
        </ModalOverlay>
      )}

      {/* Edit Doctor Clinical Observations Modal */}
      {showNotesModal && (
        <ModalOverlay onClick={() => setShowNotesModal(false)}>
          <ModalContent onClick={e => e.stopPropagation()}>
            <h2>Add Clinical Observations & Diagnosis</h2>
            <form onSubmit={handleSaveClinicalNotes}>
              <FormGroup>
                <Label>Primary Diagnosis</Label>
                <Input 
                  placeholder="e.g. Acute Bronchitis" 
                  value={notesForm.primaryDiagnosis} 
                  onChange={e => setNotesForm({...notesForm, primaryDiagnosis: e.target.value})} 
                />
              </FormGroup>
              <FormGroup>
                <Label>Severity</Label>
                <select 
                  value={notesForm.severity} 
                  onChange={e => setNotesForm({...notesForm, severity: e.target.value})} 
                  style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid #ddd' }}
                >
                  <option value="MILD">MILD</option>
                  <option value="MODERATE">MODERATE</option>
                  <option value="SEVERE">SEVERE</option>
                </select>
              </FormGroup>
              <FormGroup>
                <Label>Clinical Observations & Notes</Label>
                <Textarea 
                  placeholder="Enter detailed clinical findings, notes, or observations..." 
                  value={notesForm.clinicalNotes} 
                  onChange={e => setNotesForm({...notesForm, clinicalNotes: e.target.value})} 
                  rows={4}
                />
              </FormGroup>
              <Button type="submit" disabled={savingNotes}>
                {savingNotes ? 'Saving...' : 'Save Observations'}
              </Button>
            </form>
          </ModalContent>
        </ModalOverlay>
      )}

  </Container>
);
};

export default PatientWorkspacePanel;
