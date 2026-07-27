import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { styled } from '@mui/system';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Check, ChevronRight, ChevronLeft, Save, AlertCircle } from 'lucide-react';
import api from '../../services/api';

const PageContainer = styled('div')({
  maxWidth: '1000px',
  margin: '0 auto',
  padding: '40px 24px',
  minHeight: '100vh',
  backgroundColor: '#f8fafc'
});

const WizardContainer = styled('div')({
  backgroundColor: '#fff',
  borderRadius: '16px',
  boxShadow: '0 4px 20px rgba(0,0,0,0.05)',
  overflow: 'hidden',
});

const Header = styled('div')({
  backgroundColor: '#0f172a',
  padding: '24px 32px',
  color: '#fff',
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
});

const StepIndicator = styled('div')({
  display: 'flex',
  padding: '20px 32px',
  backgroundColor: '#f1f5f9',
  borderBottom: '1px solid #e2e8f0',
  gap: '12px',
  overflowX: 'auto'
});

const Step = styled('div')(({ active, completed }) => ({
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  padding: '8px 16px',
  borderRadius: '20px',
  backgroundColor: active ? '#0057a0' : completed ? '#dcfce7' : '#e2e8f0',
  color: active ? '#fff' : completed ? '#16a34a' : '#64748b',
  fontWeight: 600,
  fontSize: '0.85rem',
  whiteSpace: 'nowrap'
}));

const Content = styled('div')({
  padding: '32px',
  minHeight: '400px'
});

const Footer = styled('div')({
  padding: '24px 32px',
  borderTop: '1px solid #e2e8f0',
  display: 'flex',
  justifyContent: 'space-between',
  backgroundColor: '#fafafa'
});

const Button = styled('button')(({ variant }) => ({
  padding: '10px 24px',
  borderRadius: '8px',
  fontWeight: 600,
  fontSize: '0.9rem',
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  gap: '8px',
  border: variant === 'outline' ? '1.5px solid #cbd5e1' : 'none',
  backgroundColor: variant === 'primary' ? '#0057a0' : variant === 'success' ? '#16a34a' : 'transparent',
  color: variant === 'primary' || variant === 'success' ? '#fff' : '#475569',
  transition: 'all 0.2s',
  '&:hover': {
    backgroundColor: variant === 'primary' ? '#00427a' : variant === 'success' ? '#15803d' : '#f1f5f9'
  },
  '&:disabled': {
    opacity: 0.5,
    cursor: 'not-allowed'
  }
}));

const FormGroup = styled('div')({
  marginBottom: '20px',
});

const Label = styled('label')({
  display: 'block',
  marginBottom: '8px',
  fontWeight: 600,
  color: '#334155'
});

const Input = styled('input')({
  width: '100%',
  padding: '12px',
  borderRadius: '8px',
  border: '1.5px solid #e2e8f0',
  fontSize: '1rem',
  outline: 'none',
  boxSizing: 'border-box',
  transition: 'border-color 0.2s',
  '&:focus': { borderColor: '#0057a0' }
});

const Textarea = styled('textarea')({
  width: '100%',
  padding: '12px',
  borderRadius: '8px',
  border: '1.5px solid #e2e8f0',
  fontSize: '1rem',
  outline: 'none',
  boxSizing: 'border-box',
  minHeight: '120px',
  fontFamily: 'inherit',
  resize: 'vertical',
  '&:focus': { borderColor: '#0057a0' }
});

const STEPS = [
  { id: 'symptoms', label: 'Symptoms' },
  { id: 'vitals', label: 'Vitals' },
  { id: 'diagnosis', label: 'Diagnosis' },
  { id: 'notes', label: 'Doctor Notes' },
  { id: 'plan', label: 'Treatment Plan' },
  { id: 'prescription', label: 'Prescription' },
  { id: 'complete', label: 'Review & Complete' }
];

const ActiveConsultation = () => {
  const { consultationId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [currentStep, setCurrentStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const patientId = location.state?.patientId;
  
  const [form, setForm] = useState({
    symptoms: '',
    observations: '',
    height: '', weight: '', bloodPressure: '', pulse: '', temperature: '', oxygenSaturation: '',
    primaryDiagnosis: '', secondaryDiagnosis: '', severity: 'MILD',
    privateClinicalNotes: '',
    patientVisibleNotes: '',
    medicines: [],
    doctorSignature: ''
  });
  const [newMed, setNewMed] = useState({ name: '', dosage: '', instructions: '', morning: false, afternoon: false, night: false, durationDays: 1, foodTiming: 'AFTER_FOOD' });

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const addMed = () => {
    if (!newMed.name) return;
    setForm(p => ({ ...p, medicines: [...p.medicines, newMed] }));
    setNewMed({ name: '', dosage: '', instructions: '', morning: false, afternoon: false, night: false, durationDays: 1, foodTiming: 'AFTER_FOOD' });
  };

  const saveProgress = async (completed = false) => {
    setSaving(true);
    try {
      const dto = {
        symptoms: form.symptoms ? form.symptoms.split(',').map(s=>s.trim()) : [],
        observations: form.observations,
        height: form.height ? Number(form.height) : null,
        weight: form.weight ? Number(form.weight) : null,
        bloodPressure: form.bloodPressure,
        pulse: form.pulse ? Number(form.pulse) : null,
        temperature: form.temperature ? Number(form.temperature) : null,
        oxygenSaturation: form.oxygenSaturation ? Number(form.oxygenSaturation) : null,
        primaryDiagnosis: form.primaryDiagnosis,
        secondaryDiagnosis: form.secondaryDiagnosis,
        severity: form.severity,
        privateClinicalNotes: form.privateClinicalNotes,
        patientVisibleNotes: form.patientVisibleNotes,
        status: completed ? 'COMPLETED' : 'IN_PROGRESS'
      };
      
      // If completed, we should also create the prescription first and attach its ID
      if (completed && form.medicines.length > 0) {
        const pRes = await api.post('/prescriptions', { 
            patientId, 
            consultationId, 
            medicines: form.medicines,
            notes: form.patientVisibleNotes,
            doctorSignature: form.doctorSignature
        });
        dto.prescriptionId = pRes.data.data.id;
      }

      await api.put(`/consultations/${consultationId}`, dto);
      
      if (completed) {
        navigate(`/doctor/patient/${patientId}`);
      }
    } catch (e) {
      console.error(e);
      alert(e.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleNext = async () => {
    if (currentStep < STEPS.length - 1) {
      await saveProgress();
      setCurrentStep(p => p + 1);
    } else {
      await saveProgress(true);
    }
  };

  return (
    <PageContainer>
      <WizardContainer>
        <Header>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Active Consultation</h2>
            <p style={{ margin: '4px 0 0 0', color: '#94a3b8', fontSize: '0.9rem' }}>Patient ID: {patientId}</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#10b981', fontSize: '0.85rem', fontWeight: 600 }}>
            <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#10b981', display: 'inline-block' }} />
            IN PROGRESS
          </div>
        </Header>
        
        <StepIndicator>
           {STEPS.map((step, index) => (
             <Step key={step.id} active={currentStep === index} completed={currentStep > index}>
               {currentStep > index ? <Check size={14} /> : <span>{index + 1}.</span>}
               {step.label}
             </Step>
           ))}
        </StepIndicator>
        
        <Content>
          {currentStep === 0 && (
            <AnimatePresence mode="wait"><motion.div initial={{opacity:0, x:20}} animate={{opacity:1,x:0}}>
              <h3>Patient Symptoms & Complaints</h3>
              <FormGroup>
                <Label>Reported Symptoms (comma separated)</Label>
                <Input name="symptoms" value={form.symptoms} onChange={handleChange} placeholder="e.g. Headache, Fever, Cough" />
              </FormGroup>
              <FormGroup>
                <Label>Clinical Observations</Label>
                <Textarea name="observations" value={form.observations} onChange={handleChange} placeholder="Visual observations and physical examination notes" />
              </FormGroup>
            </motion.div></AnimatePresence>
          )}

          {currentStep === 1 && (
            <AnimatePresence mode="wait"><motion.div initial={{opacity:0, x:20}} animate={{opacity:1,x:0}}>
              <h3>Vitals</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <FormGroup><Label>Height (cm)</Label><Input type="number" name="height" value={form.height} onChange={handleChange} /></FormGroup>
                <FormGroup><Label>Weight (kg)</Label><Input type="number" name="weight" value={form.weight} onChange={handleChange} /></FormGroup>
                <FormGroup><Label>Blood Pressure (mmHg)</Label><Input name="bloodPressure" value={form.bloodPressure} onChange={handleChange} placeholder="120/80" /></FormGroup>
                <FormGroup><Label>Pulse (bpm)</Label><Input type="number" name="pulse" value={form.pulse} onChange={handleChange} /></FormGroup>
                <FormGroup><Label>Temperature (°F)</Label><Input type="number" name="temperature" value={form.temperature} onChange={handleChange} /></FormGroup>
                <FormGroup><Label>Oxygen Saturation (%)</Label><Input type="number" name="oxygenSaturation" value={form.oxygenSaturation} onChange={handleChange} /></FormGroup>
              </div>
            </motion.div></AnimatePresence>
          )}

          {currentStep === 2 && (
            <AnimatePresence mode="wait"><motion.div initial={{opacity:0, x:20}} animate={{opacity:1,x:0}}>
              <h3>Diagnosis</h3>
              <FormGroup>
                <Label>Primary Diagnosis</Label>
                <Input name="primaryDiagnosis" value={form.primaryDiagnosis} onChange={handleChange} placeholder="Main condition" />
              </FormGroup>
              <FormGroup>
                <Label>Secondary Diagnosis</Label>
                <Input name="secondaryDiagnosis" value={form.secondaryDiagnosis} onChange={handleChange} placeholder="Comorbidities or secondary conditions" />
              </FormGroup>
              <FormGroup>
                <Label>Severity</Label>
                <select name="severity" value={form.severity} onChange={handleChange} style={{ width: '100%', padding: '12px', borderRadius: '8px', border: '1.5px solid #e2e8f0', fontSize: '1rem', outline: 'none' }}>
                  <option value="MILD">Mild</option>
                  <option value="MODERATE">Moderate</option>
                  <option value="SEVERE">Severe</option>
                </select>
              </FormGroup>
            </motion.div></AnimatePresence>
          )}

          {currentStep === 3 && (
            <AnimatePresence mode="wait"><motion.div initial={{opacity:0, x:20}} animate={{opacity:1,x:0}}>
              <h3>Private Doctor Notes</h3>
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: 20 }}>These notes are for your internal clinical record only. The patient will never see these.</p>
              <FormGroup>
                <Textarea name="privateClinicalNotes" value={form.privateClinicalNotes} onChange={handleChange} placeholder="Write private clinical notes here..." style={{ minHeight: '200px' }} />
              </FormGroup>
            </motion.div></AnimatePresence>
          )}

          {currentStep === 4 && (
            <AnimatePresence mode="wait"><motion.div initial={{opacity:0, x:20}} animate={{opacity:1,x:0}}>
              <h3>Treatment Plan (Patient Visible)</h3>
              <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: 20 }}>This is the main advice, diet, or treatment plan that the patient will see on their dashboard.</p>
              <FormGroup>
                <Textarea name="patientVisibleNotes" value={form.patientVisibleNotes} onChange={handleChange} placeholder="Write patient instructions here..." style={{ minHeight: '200px' }} />
              </FormGroup>
            </motion.div></AnimatePresence>
          )}

          {currentStep === 5 && (
            <AnimatePresence mode="wait"><motion.div initial={{opacity:0, x:20}} animate={{opacity:1,x:0}}>
              <h3>Prescription</h3>
              <div style={{ padding: '20px', backgroundColor: '#f8fafc', borderRadius: '12px', border: '1px solid #e2e8f0', marginBottom: 20 }}>
                <h4 style={{ margin: '0 0 16px 0' }}>Add Medicine</h4>
                <div style={{ display: 'flex', gap: 12, marginBottom: 12 }}>
                  <Input placeholder="Medicine Name" value={newMed.name} onChange={e => setNewMed({...newMed, name: e.target.value})} style={{ flex: 2 }} />
                  <Input placeholder="Dosage (e.g. 500mg)" value={newMed.dosage} onChange={e => setNewMed({...newMed, dosage: e.target.value})} style={{ flex: 1 }} />
                </div>
                <div style={{ display: 'flex', gap: 12, marginBottom: 12, alignItems: 'center', fontSize: '0.9rem' }}>
                  <label><input type="checkbox" checked={newMed.morning} onChange={e => setNewMed({...newMed, morning: e.target.checked})} /> Morning</label>
                  <label><input type="checkbox" checked={newMed.afternoon} onChange={e => setNewMed({...newMed, afternoon: e.target.checked})} /> Afternoon</label>
                  <label><input type="checkbox" checked={newMed.night} onChange={e => setNewMed({...newMed, night: e.target.checked})} /> Night</label>
                  <select value={newMed.foodTiming} onChange={e => setNewMed({...newMed, foodTiming: e.target.value})} style={{ padding: '6px', borderRadius: '4px', border: '1px solid #cbd5e1' }}>
                    <option value="BEFORE_FOOD">Before Food</option>
                    <option value="AFTER_FOOD">After Food</option>
                    <option value="WITH_FOOD">With Food</option>
                  </select>
                  <Input type="number" placeholder="Days" value={newMed.durationDays} onChange={e => setNewMed({...newMed, durationDays: e.target.value})} style={{ width: '80px', padding: '6px' }} /> <span style={{color: '#64748b'}}>Days</span>
                </div>
                <Input placeholder="Extra Instructions (Optional)" value={newMed.instructions} onChange={e => setNewMed({...newMed, instructions: e.target.value})} style={{ marginBottom: 12 }} />
                <Button variant="outline" onClick={addMed}>Add to Prescription</Button>
              </div>

              {form.medicines.length > 0 && (
                <div>
                  <h4 style={{ margin: '0 0 12px 0' }}>Current Prescription List</h4>
                  <ul style={{ paddingLeft: 20, margin: 0, color: '#334155' }}>
                    {form.medicines.map((m, i) => (
                      <li key={i} style={{ padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                        <strong>{m.name}</strong> - {m.dosage} ({m.durationDays} Days)<br/>
                        <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
                          Frequency: {m.morning ? '1' : '0'}-{m.afternoon ? '1' : '0'}-{m.night ? '1' : '0'} | {m.foodTiming.replace('_', ' ')}
                          {m.instructions && ` | ${m.instructions}`}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </motion.div></AnimatePresence>
          )}

          {currentStep === 6 && (
            <AnimatePresence mode="wait"><motion.div initial={{opacity:0, x:20}} animate={{opacity:1,x:0}}>
              <h3>Review & Complete</h3>
              <div style={{ backgroundColor: '#fef3c7', padding: '16px', borderRadius: '8px', border: '1px solid #fde68a', display: 'flex', gap: 12, color: '#d97706', marginBottom: 24 }}>
                <AlertCircle size={24} style={{ flexShrink: 0 }} />
                <div>
                  <strong>Warning: Irreversible Action</strong>
                  <p style={{ margin: '4px 0 0', fontSize: '0.9rem' }}>Completing this consultation will make the record immutable. You will not be able to edit this consultation, its notes, or its diagnosis afterwards.</p>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, fontSize: '0.9rem', marginBottom: 24 }}>
                <div>
                  <h4 style={{ margin: '0 0 8px', color: '#64748b' }}>Diagnosis</h4>
                  <p style={{ margin: 0, fontWeight: 600 }}>{form.primaryDiagnosis || 'None provided'}</p>
                </div>
                <div>
                  <h4 style={{ margin: '0 0 8px', color: '#64748b' }}>Prescribed Medicines</h4>
                  <p style={{ margin: 0, fontWeight: 600 }}>{form.medicines.length} items</p>
                </div>
              </div>

              <div style={{ marginTop: 20, borderTop: '1px solid #e2e8f0', paddingTop: 20 }}>
                <FormGroup>
                  <Label>Doctor Signature <span style={{color: 'red'}}>*</span></Label>
                  <p style={{ fontSize: '0.8rem', color: '#64748b', margin: '0 0 8px 0' }}>Type your full name to digitally sign this consultation and prescription.</p>
                  <Input name="doctorSignature" required value={form.doctorSignature} onChange={handleChange} placeholder="Dr. John Doe" />
                </FormGroup>
              </div>
            </motion.div></AnimatePresence>
          )}
        </Content>

        <Footer>
           <Button variant="outline" disabled={currentStep === 0 || saving} onClick={() => setCurrentStep(prev => prev - 1)}>
             <ChevronLeft size={16} /> Back
           </Button>
           <Button variant={currentStep === STEPS.length - 1 ? "success" : "primary"} disabled={saving} onClick={handleNext}>
             {saving ? 'Saving...' : currentStep === STEPS.length - 1 ? 'Complete Consultation' : 'Save & Next'} 
             {currentStep !== STEPS.length - 1 && <ChevronRight size={16} />}
             {currentStep === STEPS.length - 1 && <Check size={16} />}
           </Button>
        </Footer>
      </WizardContainer>
    </PageContainer>
  );
};

export default ActiveConsultation;
