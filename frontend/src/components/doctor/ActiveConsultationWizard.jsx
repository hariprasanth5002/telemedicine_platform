import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { styled } from '@mui/system';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, ChevronLeft, AlertCircle, CalendarDays, Trash2 } from 'lucide-react';
import api from '../../services/api';

const WizardContainer = styled('div')({
  backgroundColor: '#fff',
  borderRadius: '16px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
  overflow: 'hidden',
  height: '100%',
  display: 'flex',
  flexDirection: 'column'
});

const Header = styled('div')({
  backgroundColor: '#0f172a',
  padding: '16px 24px',
  color: '#fff',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
});

const StepIndicator = styled('div')({
  display: 'flex',
  padding: '12px 16px',
  backgroundColor: '#f1f5f9',
  borderBottom: '1px solid #e2e8f0',
  gap: '8px',
  overflowX: 'auto'
});

const Step = styled('div')(({ active, completed }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: '6px',
  padding: '6px 12px',
  borderRadius: '20px',
  backgroundColor: active ? '#0057a0' : completed ? '#dcfce7' : '#e2e8f0',
  color: active ? '#fff' : completed ? '#16a34a' : '#64748b',
  fontWeight: 600,
  fontSize: '0.78rem',
  whiteSpace: 'nowrap',
  cursor: 'pointer',
  transition: 'all 0.2s'
}));

const Content = styled('div')({
  padding: '20px 24px',
  flex: 1,
  overflowY: 'auto'
});

const Footer = styled('div')({
  padding: '16px 24px',
  borderTop: '1px solid #e2e8f0',
  display: 'flex',
  justifyContent: 'space-between',
  backgroundColor: '#fafafa',
  gap: '12px'
});

const Button = styled('button')(({ variant }) => ({
  padding: '10px 20px',
  borderRadius: '8px',
  fontWeight: 600,
  fontSize: '0.9rem',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  border: variant === 'outline' ? '1.5px solid #cbd5e1' : 'none',
  backgroundColor: variant === 'primary' ? '#0057a0' : variant === 'success' ? '#16a34a' : variant === 'danger' ? '#ef4444' : 'transparent',
  color: ['primary', 'success', 'danger'].includes(variant) ? '#fff' : '#475569',
  transition: 'all 0.2s',
  '&:disabled': { opacity: 0.5, cursor: 'not-allowed' }
}));

const FormGroup = styled('div')({ marginBottom: '16px' });

const Label = styled('label')({
  display: 'block',
  marginBottom: '6px',
  fontWeight: 600,
  fontSize: '0.875rem',
  color: '#334155'
});

const Required = styled('span')({ color: '#ef4444', marginLeft: 3 });

const Input = styled('input')({
  width: '100%',
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1.5px solid #e2e8f0',
  fontSize: '0.9rem',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s',
  '&:focus': { borderColor: '#0057a0' }
});

const Textarea = styled('textarea')({
  width: '100%',
  padding: '10px 12px',
  borderRadius: '8px',
  border: '1.5px solid #e2e8f0',
  fontSize: '0.9rem',
  outline: 'none',
  boxSizing: 'border-box',
  minHeight: '100px',
  fontFamily: 'inherit',
  resize: 'vertical',
  '&:focus': { borderColor: '#0057a0' }
});

const ErrorBanner = styled('div')({
  display: 'flex',
  alignItems: 'flex-start',
  gap: '10px',
  padding: '12px 16px',
  backgroundColor: '#fef2f2',
  border: '1px solid #fecaca',
  borderRadius: '10px',
  color: '#dc2626',
  marginBottom: '16px',
  fontSize: '0.875rem',
  lineHeight: 1.5
});

const ReviewRow = styled('div')({
  display: 'flex',
  justifyContent: 'space-between',
  padding: '10px 0',
  borderBottom: '1px solid #f1f5f9',
  fontSize: '0.875rem'
});

const STEPS = [
  { id: 'symptoms',    label: 'Symptoms' },
  { id: 'vitals',      label: 'Vitals' },
  { id: 'diagnosis',   label: 'Diagnosis' },
  { id: 'notes',       label: 'Notes' },
  { id: 'plan',        label: 'Plan' },
  { id: 'prescription',label: 'Rx' },
  { id: 'followup',    label: 'Follow-Up' },
  { id: 'complete',    label: 'Review' }
];

// Validation rules per step
const validateStep = (step, form) => {
  const errors = [];
  if (step === 1) { // Vitals
    if (form.pulse && (form.pulse < 20 || form.pulse > 300)) errors.push('Pulse must be between 20 and 300 bpm.');
    if (form.oxygenSaturation && (form.oxygenSaturation < 50 || form.oxygenSaturation > 100)) errors.push('SpO2 must be between 50 and 100%.');
    if (form.temperature && (form.temperature < 95 || form.temperature > 115)) errors.push('Temperature seems out of normal clinical range (95-115 °F).');
    if (form.sugar && (form.sugar < 10 || form.sugar > 1000)) errors.push('Blood sugar seems out of normal clinical range.');
    if (form.bloodPressure) {
      if (!/^\d{2,3}\/\d{2,3}$/.test(form.bloodPressure)) {
         errors.push('Blood pressure must be in format SYS/DIA (e.g. 120/80).');
      }
    }
  }
  if (step === 2) { // Diagnosis
    if (!form.primaryDiagnosis.trim()) errors.push('Primary Diagnosis is required.');
  }
  if (step === 7) { // Review & Complete
    if (!form.primaryDiagnosis.trim()) errors.push('Primary Diagnosis is required before completing.');
    if (!form.doctorSignature.trim()) errors.push('Doctor Signature is required to complete and lock this consultation.');
  }
  return errors;
};

const ActiveConsultationWizard = ({ consultationId, patientId, onComplete }) => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(0);
  const [saving, setSaving] = useState(false);
  const [validationErrors, setValidationErrors] = useState([]);

  const [form, setForm] = useState({
    symptoms: '',
    observations: '',
    height: '', weight: '', bloodPressure: '', pulse: '', temperature: '', oxygenSaturation: '', sugar: '',
    primaryDiagnosis: '', secondaryDiagnosis: '', severity: 'MILD',
    privateClinicalNotes: '',
    patientVisibleNotes: '',
    medicines: [],
    followUpDate: '',
    followUpRemarks: '',
    doctorSignature: ''
  });

  // Load existing consultation data
  React.useEffect(() => {
    if (consultationId) {
      api.get(`/consultations/${consultationId}`)
        .then(res => {
          const data = res.data?.data;
          if (data) {
            setForm(prev => ({
              ...prev,
              symptoms: data.symptoms ? data.symptoms.join(', ') : '',
              observations: data.observations || '',
              height: data.height || '', weight: data.weight || '',
              bloodPressure: data.bloodPressure || '', pulse: data.pulse || '',
              temperature: data.temperature || '', oxygenSaturation: data.oxygenSaturation || '',
              sugar: data.sugar || '',
              primaryDiagnosis: data.primaryDiagnosis || '', secondaryDiagnosis: data.secondaryDiagnosis || '',
              severity: data.severity || 'MILD',
              privateClinicalNotes: data.privateClinicalNotes || '',
              patientVisibleNotes: data.patientVisibleNotes || data.doctorNotes || '',
              followUpDate: data.followUpDate ? data.followUpDate.split('T')[0] : '',
              followUpRemarks: data.followUpRemarks || '',
              status: data.status || 'IN_PROGRESS'
              // Note: Medicines typically loaded via prescription endpoint if needed, but in active wizard we start fresh unless complex loading is implemented.
            }));
          }
        })
        .catch(err => console.error("Failed to load consultation", err));
    }
  }, [consultationId]);

  const [newMed, setNewMed] = useState({
    name: '', dosage: '', instructions: '',
    morning: false, afternoon: false, night: false,
    durationDays: 1, foodTiming: 'AFTER_FOOD'
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    // Clear errors on change
    if (validationErrors.length) setValidationErrors([]);
  };

  const addMed = () => {
    if (newMed.name && newMed.dosage) {
      const updatedMedicines = [...form.medicines, { ...newMed, brandName: newMed.name }];
      setForm(p => ({ ...p, medicines: updatedMedicines }));
      setNewMed({ name: '', dosage: '', instructions: '', morning: false, afternoon: false, night: false, durationDays: 1, foodTiming: 'AFTER_FOOD' });
    }
  };

  const removeMed = (idx) => {
    setForm(p => ({ ...p, medicines: p.medicines.filter((_, i) => i !== idx) }));
  };

  const buildDto = (completed) => ({
    symptoms: form.symptoms ? form.symptoms.split(',').map(s => s.trim()).filter(Boolean) : [],
    observations: form.observations,
    height: form.height ? Number(form.height) : null,
    weight: form.weight ? Number(form.weight) : null,
    bloodPressure: form.bloodPressure,
    pulse: form.pulse ? Number(form.pulse) : null,
    temperature: form.temperature ? Number(form.temperature) : null,
    oxygenSaturation: form.oxygenSaturation ? Number(form.oxygenSaturation) : null,
    sugar: form.sugar ? Number(form.sugar) : null,
    primaryDiagnosis: form.primaryDiagnosis,
    secondaryDiagnosis: form.secondaryDiagnosis,
    severity: form.severity,
    privateClinicalNotes: form.privateClinicalNotes,
    patientVisibleNotes: form.patientVisibleNotes,
    followUpDate: form.followUpDate || null,
    followUpRemarks: form.followUpRemarks,
    status: completed ? 'COMPLETED' : 'IN_PROGRESS'
  });

  const saveProgress = async (completed = false) => {
    // Prevent saving if the consultation was previously completed and is just being reviewed
    if (form.status === 'COMPLETED') {
      if (completed) {
        if (onComplete) onComplete(form);
        else navigate(`/doctor/patient/${patientId}`);
      }
      return;
    }

    setSaving(true);
    try {
      const dto = buildDto(completed);

      // If completing, save prescription first and attach its ID
      if (completed && form.medicines.length > 0) {
        const pRes = await api.post('/prescriptions', {
          patientId,
          consultationId,
          diagnosis: form.primaryDiagnosis,
          medicines: form.medicines,
          notes: form.patientVisibleNotes,
          doctorSignature: form.doctorSignature
        });
        dto.prescriptionId = pRes.data?.data?.id;
      }

      await api.put(`/consultations/${consultationId}`, dto);

      if (completed) {
        if (onComplete) {
          onComplete(dto);
        } else {
          navigate(`/doctor/patient/${patientId}`);
        }
      }
    } catch (e) {
      console.error(e);
      setValidationErrors([e.response?.data?.message || 'Failed to save. Please try again.']);
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    const errors = validateStep(currentStep, form);
    if (errors.length) {
      setValidationErrors(errors);
      return;
    }
    setValidationErrors([]);

    if (currentStep < STEPS.length - 1) {
      await saveProgress(false);
      setCurrentStep(p => p + 1);
    } else {
      await saveProgress(true);
    }
  };

  const handleBack = () => {
    setValidationErrors([]);
    setCurrentStep(p => p - 1);
  };

  const selectStyle = {
    width: '100%', padding: '10px 12px', borderRadius: '8px',
    border: '1.5px solid #e2e8f0', fontSize: '0.9rem', outline: 'none',
    background: '#fff', color: '#334155'
  };

  return (
    <WizardContainer>
      <Header>
        <div>
          <h3 style={{ margin: 0, fontSize: '1rem' }}>Active Consultation</h3>
          <p style={{ margin: '2px 0 0', color: '#94a3b8', fontSize: '0.8rem' }}>
            Step {currentStep + 1} of {STEPS.length} — {STEPS[currentStep].label}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#10b981', fontSize: '0.8rem', fontWeight: 600 }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block', animation: 'pulse 2s infinite' }} />
          IN PROGRESS
        </div>
      </Header>

      <StepIndicator>
        {STEPS.map((step, index) => (
          <Step key={step.id} active={currentStep === index} completed={currentStep > index}>
            {currentStep > index ? <Check size={12} /> : <span>{index + 1}</span>}
            {step.label}
          </Step>
        ))}
      </StepIndicator>

      <Content>
        {/* Validation Error Banner */}
        {validationErrors.length > 0 && (
          <ErrorBanner>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
            <div>
              {validationErrors.map((err, i) => <div key={i}>{err}</div>)}
            </div>
          </ErrorBanner>
        )}

        <AnimatePresence mode="wait">

          {/* STEP 0: Symptoms */}
          {currentStep === 0 && (
            <motion.div key="s0" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Patient Symptoms & Chief Complaints</h4>
              <FormGroup>
                <Label>Reported Symptoms <span style={{ color: '#64748b', fontWeight: 400 }}>(comma-separated)</span></Label>
                <Input name="symptoms" value={form.symptoms} onChange={handleChange} placeholder="e.g. Headache, Fever, Cough" />
              </FormGroup>
              <FormGroup>
                <Label>Clinical Observations</Label>
                <Textarea name="observations" value={form.observations} onChange={handleChange} placeholder="Physical examination findings, visible signs..." />
              </FormGroup>
            </motion.div>
          )}

          {/* STEP 1: Vitals */}
          {currentStep === 1 && (
            <motion.div key="s1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Patient Vitals</h4>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <FormGroup><Label>Height (cm)</Label><Input type="number" name="height" value={form.height} onChange={handleChange} placeholder="170" /></FormGroup>
                <FormGroup><Label>Weight (kg)</Label><Input type="number" name="weight" value={form.weight} onChange={handleChange} placeholder="70" /></FormGroup>
                <FormGroup><Label>Blood Pressure (mmHg)</Label><Input name="bloodPressure" value={form.bloodPressure} onChange={handleChange} placeholder="120/80" /></FormGroup>
                <FormGroup><Label>Pulse (bpm)</Label><Input type="number" name="pulse" value={form.pulse} onChange={handleChange} placeholder="72" /></FormGroup>
                <FormGroup><Label>Temperature (°F)</Label><Input type="number" name="temperature" value={form.temperature} onChange={handleChange} placeholder="98.6" step="0.1" /></FormGroup>
                <FormGroup><Label>Oxygen Saturation (%)</Label><Input type="number" name="oxygenSaturation" value={form.oxygenSaturation} onChange={handleChange} placeholder="98" /></FormGroup>
                <FormGroup><Label>Blood Sugar (mg/dL)</Label><Input type="number" name="sugar" value={form.sugar} onChange={handleChange} placeholder="120" /></FormGroup>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Diagnosis */}
          {currentStep === 2 && (
            <motion.div key="s2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Diagnosis</h4>
              <FormGroup>
                <Label>Primary Diagnosis<Required>*</Required></Label>
                <Input name="primaryDiagnosis" value={form.primaryDiagnosis} onChange={handleChange} placeholder="Main condition identified" />
              </FormGroup>
              <FormGroup>
                <Label>Secondary Diagnosis / Comorbidities</Label>
                <Input name="secondaryDiagnosis" value={form.secondaryDiagnosis} onChange={handleChange} placeholder="Any additional conditions" />
              </FormGroup>
              <FormGroup>
                <Label>Severity</Label>
                <select name="severity" value={form.severity} onChange={handleChange} style={selectStyle}>
                  <option value="MILD">Mild</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="SEVERE">Severe</option>
                </select>
              </FormGroup>
            </motion.div>
          )}

          {/* STEP 3: Doctor Notes */}
          {currentStep === 3 && (
            <motion.div key="s3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Private Doctor Notes</h4>
              <p style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: 16, padding: '10px 14px', background: '#fef9c3', borderRadius: 8, border: '1px solid #fde68a' }}>
                🔒 These notes are for your clinical record only. They are <strong>never visible to the patient</strong>.
              </p>
              <FormGroup>
                <Textarea name="privateClinicalNotes" value={form.privateClinicalNotes} onChange={handleChange} placeholder="Internal findings, reasoning, differentials..." style={{ minHeight: '160px' }} />
              </FormGroup>
            </motion.div>
          )}

          {/* STEP 4: Treatment Plan */}
          {currentStep === 4 && (
            <motion.div key="s4" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Treatment Plan</h4>
              <p style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: 16, padding: '10px 14px', background: '#f0fdf4', borderRadius: 8, border: '1px solid #bbf7d0' }}>
                ✅ This message <strong>will be visible to the patient</strong> on their dashboard.
              </p>
              <FormGroup>
                <Label>Patient Instructions / Advice</Label>
                <Textarea name="patientVisibleNotes" value={form.patientVisibleNotes} onChange={handleChange} placeholder="Diet recommendations, activity restrictions, patient instructions..." style={{ minHeight: '160px' }} />
              </FormGroup>
            </motion.div>
          )}

          {/* STEP 5: Prescription */}
          {currentStep === 5 && (
            <motion.div key="s5" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Prescription</h4>
              <div style={{ padding: '16px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: '16px' }}>
                <h5 style={{ margin: '0 0 12px', color: '#334155' }}>Add Medicine</h5>
                <div style={{ display: 'flex', gap: 10, marginBottom: 10 }}>
                  <Input placeholder="Medicine Name" value={newMed.name} onChange={e => setNewMed({ ...newMed, name: e.target.value })} style={{ flex: 2 }} />
                  <Input placeholder="Dosage (e.g. 500mg)" value={newMed.dosage} onChange={e => setNewMed({ ...newMed, dosage: e.target.value })} style={{ flex: 1 }} />
                </div>
                <div style={{ display: 'flex', gap: 12, marginBottom: 10, alignItems: 'center', flexWrap: 'wrap', fontSize: '0.875rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}><input type="checkbox" checked={newMed.morning} onChange={e => setNewMed({ ...newMed, morning: e.target.checked })} /> Morning</label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}><input type="checkbox" checked={newMed.afternoon} onChange={e => setNewMed({ ...newMed, afternoon: e.target.checked })} /> Afternoon</label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 4 }}><input type="checkbox" checked={newMed.night} onChange={e => setNewMed({ ...newMed, night: e.target.checked })} /> Night</label>
                  <select value={newMed.foodTiming} onChange={e => setNewMed({ ...newMed, foodTiming: e.target.value })} style={{ padding: '6px 8px', borderRadius: '6px', border: '1px solid #e2e8f0', fontSize: '0.85rem' }}>
                    <option value="BEFORE_FOOD">Before Food</option>
                    <option value="AFTER_FOOD">After Food</option>
                    <option value="WITH_FOOD">With Food</option>
                  </select>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Input type="number" placeholder="Days" value={newMed.durationDays} onChange={e => setNewMed({ ...newMed, durationDays: e.target.value })} style={{ width: '70px', padding: '6px 8px' }} />
                    <span style={{ color: '#64748b', fontSize: '0.85rem' }}>days</span>
                  </div>
                </div>
                <Input placeholder="Extra Instructions (optional)" value={newMed.instructions} onChange={e => setNewMed({ ...newMed, instructions: e.target.value })} style={{ marginBottom: 10 }} />
                <Button variant="outline" onClick={addMed} disabled={!newMed.name.trim()}>+ Add to Prescription</Button>
              </div>

              {form.medicines.length > 0 && (
                <div>
                  <h5 style={{ margin: '0 0 10px', color: '#334155' }}>Prescription List ({form.medicines.length})</h5>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {form.medicines.map((m, i) => (
                      <div key={i} style={{ padding: '10px 14px', background: '#fff', border: '1px solid #e2e8f0', borderRadius: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                          <div style={{ fontWeight: 600, color: '#0f172a' }}>{m.name} <span style={{ color: '#0057a0', fontWeight: 400 }}>— {m.dosage}</span></div>
                          <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 3 }}>
                            {[m.morning && 'Morning', m.afternoon && 'Afternoon', m.night && 'Night'].filter(Boolean).join(' + ')} · {m.foodTiming.replace('_', ' ')} · {m.durationDays} days
                            {m.instructions && ` · ${m.instructions}`}
                          </div>
                        </div>
                        <button onClick={() => removeMed(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#94a3b8', padding: 4 }}>
                          <Trash2 size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 6: Follow-Up */}
          {currentStep === 6 && (
            <motion.div key="s6" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Follow-Up Recommendation</h4>
              <p style={{ color: '#64748b', fontSize: '0.875rem', marginBottom: 16 }}>
                If a follow-up is needed, set the recommended date and provide instructions for the patient.
              </p>
              <FormGroup>
                <Label><CalendarDays size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />Follow-Up Date <span style={{ color: '#64748b', fontWeight: 400 }}>(optional)</span></Label>
                <Input type="date" name="followUpDate" value={form.followUpDate} onChange={handleChange} min={new Date().toISOString().split('T')[0]} />
              </FormGroup>
              <FormGroup>
                <Label>Follow-Up Instructions / Remarks</Label>
                <Textarea name="followUpRemarks" value={form.followUpRemarks} onChange={handleChange} placeholder="e.g. Return if fever persists beyond 3 days. Repeat CBC in 2 weeks." style={{ minHeight: '120px' }} />
              </FormGroup>
              {!form.followUpDate && (
                <div style={{ padding: '10px 14px', background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0', fontSize: '0.85rem', color: '#64748b' }}>
                  No follow-up scheduled — you can proceed to complete the consultation.
                </div>
              )}
            </motion.div>
          )}

          {/* STEP 7: Review & Complete */}
          {currentStep === 7 && (
            <motion.div key="s7" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
              <h4 style={{ marginTop: 0, color: '#0f172a' }}>Review & Complete Consultation</h4>

              <div style={{ padding: '12px 16px', backgroundColor: '#fef3c7', borderRadius: '10px', border: '1px solid #fde68a', display: 'flex', gap: 10, color: '#d97706', marginBottom: 20 }}>
                <AlertCircle size={20} style={{ flexShrink: 0 }} />
                <div style={{ fontSize: '0.875rem' }}>
                  <strong>Irreversible Action</strong>
                  <p style={{ margin: '4px 0 0' }}>Once completed, this consultation record and its prescription will be <strong>locked</strong>. The appointment will be marked as COMPLETED and the video room will be closed permanently.</p>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 0, marginBottom: 20, border: '1px solid #e2e8f0', borderRadius: 10, overflow: 'hidden' }}>
                <ReviewRow style={{ background: '#f8fafc', padding: '8px 14px' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Primary Diagnosis</span>
                  <span style={{ fontWeight: 600, color: form.primaryDiagnosis ? '#0f172a' : '#ef4444' }}>{form.primaryDiagnosis || '⚠ Not set'}</span>
                </ReviewRow>
                <ReviewRow style={{ padding: '8px 14px' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Severity</span>
                  <span style={{ fontWeight: 600 }}>{form.severity}</span>
                </ReviewRow>
                <ReviewRow style={{ background: '#f8fafc', padding: '8px 14px' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Prescription</span>
                  <span style={{ fontWeight: 600 }}>{form.medicines.length} medicine(s)</span>
                </ReviewRow>
                <ReviewRow style={{ padding: '8px 14px' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Follow-Up Date</span>
                  <span style={{ fontWeight: 600 }}>{form.followUpDate ? new Date(form.followUpDate).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }) : 'None scheduled'}</span>
                </ReviewRow>
                <ReviewRow style={{ background: '#f8fafc', padding: '8px 14px', borderBottom: 'none' }}>
                  <span style={{ color: '#64748b', fontWeight: 600 }}>Patient Visible Notes</span>
                  <span style={{ fontWeight: 600, maxWidth: '55%', textAlign: 'right', color: form.patientVisibleNotes ? '#0f172a' : '#94a3b8' }}>{form.patientVisibleNotes ? `${form.patientVisibleNotes.substring(0, 40)}...` : 'None'}</span>
                </ReviewRow>
              </div>

              <FormGroup>
                <Label>Doctor Digital Signature<Required>*</Required></Label>
                <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 8px' }}>
                  Type your full name to digitally sign and lock this consultation record.
                </p>
                <Input name="doctorSignature" value={form.doctorSignature} onChange={handleChange} placeholder="Dr. Full Name" style={{ fontFamily: 'cursive', fontSize: '1.05rem' }} />
              </FormGroup>
            </motion.div>
          )}

        </AnimatePresence>
      </Content>

      <Footer>
        <Button variant="outline" disabled={currentStep === 0 || saving} onClick={handleBack}>
          <ChevronLeft size={16} /> Back
        </Button>
        <Button
          variant={currentStep === STEPS.length - 1 ? 'success' : 'primary'}
          disabled={saving}
          onClick={handleNext}
        >
          {saving ? 'Saving...' : currentStep === STEPS.length - 1 ? 'Complete & End Consultation' : 'Save & Next'}
          {!saving && currentStep < STEPS.length - 1 && <ChevronRight size={16} />}
          {!saving && currentStep === STEPS.length - 1 && <Check size={16} />}
        </Button>
      </Footer>
    </WizardContainer>
  );
};

export default ActiveConsultationWizard;
