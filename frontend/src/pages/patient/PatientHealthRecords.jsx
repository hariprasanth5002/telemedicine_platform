import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, Heart, Thermometer, Wind, Droplets, Scale, Ruler,
  FileText, Upload, Download, ChevronDown, ChevronUp, Plus, X,
  CheckSquare, Square, Calendar, AlertCircle, Stethoscope, Leaf,
  Moon, Dumbbell, Coffee, Cigarette, FlaskConical, ClipboardList, Eye
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import api from '../../services/api';

const S = {
  page: { maxWidth: 1100, margin: '0 auto', padding: '32px 24px' },
  card: { background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', border: '1px solid #e8f0fe', marginBottom: 20 },
  sectionTitle: { display: 'flex', alignItems: 'center', gap: 10, margin: '0 0 20px', color: '#1a1a2e', fontSize: '1.05rem', fontWeight: 700 },
  label: { fontSize: '0.78rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  value: { fontSize: '1.1rem', fontWeight: 700, color: '#0f172a' },
  unit: { fontSize: '0.78rem', color: '#94a3b8', fontWeight: 500 },
  input: { width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' },
  select: { width: '100%', padding: '10px 12px', borderRadius: 10, border: '1.5px solid #e2e8f0', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box', background: '#fff' },
  chip: (active) => ({ padding: '5px 14px', borderRadius: 20, fontSize: '0.82rem', cursor: 'pointer', border: active ? '1.5px solid #0057a0' : '1.5px solid #e0e0e0', background: active ? '#e8f4fd' : '#f9f9f9', color: active ? '#0057a0' : '#555', fontWeight: active ? 600 : 400, transition: 'all 0.15s' }),
  saveBtn: { padding: '12px 32px', borderRadius: 12, border: 'none', background: 'linear-gradient(135deg, #0057a0, #00b4d8)', color: '#fff', fontWeight: 700, fontSize: '0.95rem', cursor: 'pointer' },
};

const CONDITIONS = ['Diabetes', 'Hypertension', 'Asthma', 'Heart Disease', 'Kidney Disease', 'Thyroid Disorder', 'Tuberculosis', 'Cancer', 'Other'];
const ALLERGIES = ['Penicillin', 'Dust', 'Food Allergy', 'Drug Allergy', 'Latex', 'Pollen', 'Other'];
const SYMPTOMS = ['Fever', 'Cough', 'Cold', 'Headache', 'Chest Pain', 'Breathing Difficulty', 'Fatigue', 'Vomiting', 'Diarrhea', 'Pain', 'Dizziness', 'Nausea'];
const SEVERITY = ['MILD', 'MODERATE', 'SEVERE'];
const DOC_CATEGORIES = ['Lab Report', 'Blood Test', 'Prescription', 'MRI', 'CT Scan', 'X-Ray', 'ECG', 'Ultrasound', 'Doctor Notes'];

const VitalCard = ({ icon: Icon, label, value, unit, color = '#0057a0' }) => (
  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <Icon size={16} color={color} />
      <span style={S.label}>{label}</span>
    </div>
    {value ? (
      <div><span style={S.value}>{value}</span> <span style={S.unit}>{unit}</span></div>
    ) : (
      <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>Not recorded</span>
    )}
  </div>
);

const SectionAccordion = ({ title, icon: Icon, color, children, defaultOpen = true }) => {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={S.card}>
      <button onClick={() => setOpen(v => !v)} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon size={18} color={color} />
          </div>
          <span style={{ fontWeight: 700, color: '#1a1a2e', fontSize: '1rem' }}>{title}</span>
        </div>
        {open ? <ChevronUp size={18} color="#94a3b8" /> : <ChevronDown size={18} color="#94a3b8" />}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <div style={{ paddingTop: 20 }}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const CheckItem = ({ label, checked, onChange }) => (
  <button onClick={() => onChange(!checked)} style={{ display: 'flex', alignItems: 'center', gap: 10, background: 'none', border: 'none', cursor: 'pointer', padding: '6px 0', textAlign: 'left' }}>
    {checked ? <CheckSquare size={18} color="#0057a0" /> : <Square size={18} color="#cbd5e1" />}
    <span style={{ fontSize: '0.9rem', color: checked ? '#0057a0' : '#475569', fontWeight: checked ? 600 : 400 }}>{label}</span>
  </button>
);

const PatientHealthRecords = () => {
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [uploads, setUploads] = useState([]);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadCategory, setUploadCategory] = useState('Lab Report');
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState({
    height: '', weight: '', bloodGroup: '', bloodPressure: '', pulse: '', oxygenSaturation: '', temperature: '',
    medicalConditions: [], allergies: [], symptoms: [],
    smoking: '', alcohol: '', exercise: '', diet: '', sleep: '',
    primaryDiagnosis: '', secondaryDiagnosis: '', severity: '', clinicalNotes: '',
    nextVisitDate: '', followUpRemarks: '', doctorInstructions: '',
  });

  useEffect(() => { fetchRecord(); }, []);

  const fetchRecord = async () => {
    try {
      setLoading(true);
      const res = await api.get(`/health-records/patient/${localUser.id || localUser.userId}`);
      const records = res.data?.data || [];
      
      const uDocs = records.filter(r => r.type === 'UPLOAD');
      setUploads(uDocs);

      const r = records.find(r => r.type === 'GENERAL_CHECKUP');
      if (r) {
        setRecord(r);
        setForm({
          height: r.height || '', weight: r.weight || '', bloodGroup: r.bloodGroup || '',
          bloodPressure: r.bloodPressure || '', pulse: r.pulse || '', oxygenSaturation: r.oxygenSaturation || '',
          temperature: r.temperature || '', medicalConditions: r.medicalConditions || [],
          allergies: r.allergies || [], symptoms: r.symptoms || [],
          smoking: r.smoking || '', alcohol: r.alcohol || '', exercise: r.exercise || '',
          diet: r.diet || '', sleep: r.sleep || '',
          primaryDiagnosis: r.primaryDiagnosis || '', secondaryDiagnosis: r.secondaryDiagnosis || '',
          severity: r.severity || '', clinicalNotes: r.clinicalNotes || '',
          nextVisitDate: r.nextVisitDate ? r.nextVisitDate.split('T')[0] : '',
          followUpRemarks: r.followUpRemarks || '', doctorInstructions: r.doctorInstructions || '',
        });
      }
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  const bmi = form.height && form.weight
    ? (parseFloat(form.weight) / Math.pow(parseFloat(form.height) / 100, 2)).toFixed(1)
    : null;

  const toggleList = (field, val) => {
    setForm(f => ({
      ...f,
      [field]: f[field].includes(val) ? f[field].filter(x => x !== val) : [...f[field], val]
    }));
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      const payload = { ...form, bmi: bmi ? parseFloat(bmi) : null, patientId: localUser.id || localUser.userId, type: 'GENERAL_CHECKUP', recordDate: new Date() };
      if (record?.id) {
        await api.put(`/health-records/${record.id}`, payload);
      } else {
        await api.post('/health-records', payload);
      }
      setSaved(true);
      setEditMode(false);
      fetchRecord();
      setTimeout(() => setSaved(false), 3000);
    } catch (e) { console.error(e); }
    finally { setSaving(false); }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', uploadFile);
      formData.append('patientId', localUser.id || localUser.userId);
      formData.append('category', uploadCategory);

      await api.post('/health-records/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setUploadFile(null);
      fetchRecord();
    } catch (err) {
      console.error(err);
      alert('Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const f = (field) => ({ value: form[field], onChange: e => setForm(p => ({ ...p, [field]: e.target.value })), style: S.input, disabled: !editMode });

  if (loading) return (
    <DashboardLayout user={localUser}>
      <div style={{ ...S.page, display: 'flex', flexDirection: 'column', gap: 16 }}>
        {[1,2,3].map(i => <div key={i} style={{ height: 120, borderRadius: 16, background: '#f0f0f0' }} />)}
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout user={localUser}>
      <div style={S.page}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Health Records</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Your complete medical profile — updated by your doctor after each consultation.</p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            {saved && <span style={{ padding: '10px 16px', background: '#f0fdf4', color: '#16a34a', borderRadius: 10, fontWeight: 600, fontSize: '0.875rem' }}>✓ Saved</span>}
            {editMode ? (
              <>
                <button onClick={() => setEditMode(false)} style={{ padding: '10px 20px', borderRadius: 10, border: '1.5px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
                <button onClick={handleSave} disabled={saving} style={S.saveBtn}>{saving ? 'Saving...' : 'Save Changes'}</button>
              </>
            ) : (
              <button onClick={() => setEditMode(true)} style={{ padding: '10px 20px', borderRadius: 10, border: '1.5px solid #0057a0', background: '#fff', color: '#0057a0', cursor: 'pointer', fontWeight: 600 }}>Edit Record</button>
            )}
          </div>
        </div>

        {/* GENERAL INFORMATION */}
        <SectionAccordion title="General Information" icon={Activity} color="#0057a0">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 20 }}>
            <VitalCard icon={Ruler} label="Height" value={form.height} unit="cm" color="#0057a0" />
            <VitalCard icon={Scale} label="Weight" value={form.weight} unit="kg" color="#7c3aed" />
            <VitalCard icon={Activity} label="BMI" value={bmi} unit="kg/m²" color={bmi > 25 ? '#dc2626' : '#16a34a'} />
            <VitalCard icon={Droplets} label="Blood Group" value={form.bloodGroup} unit="" color="#dc2626" />
            <VitalCard icon={Heart} label="Blood Pressure" value={form.bloodPressure} unit="mmHg" color="#e11d48" />
            <VitalCard icon={Activity} label="Pulse" value={form.pulse} unit="bpm" color="#d97706" />
            <VitalCard icon={Wind} label="SpO2" value={form.oxygenSaturation} unit="%" color="#0891b2" />
            <VitalCard icon={Thermometer} label="Temperature" value={form.temperature} unit="°C" color="#ea580c" />
          </div>
          {editMode && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
              {[['height','Height (cm)'],['weight','Weight (kg)'],['bloodGroup','Blood Group'],['bloodPressure','Blood Pressure'],['pulse','Pulse (bpm)'],['oxygenSaturation','SpO2 (%)'],['temperature','Temperature (°C)']].map(([field, label]) => (
                <div key={field}>
                  <div style={S.label}>{label}</div>
                  {field === 'bloodGroup' ? (
                    <select {...f(field)} style={S.select}>
                      <option value="">Select</option>
                      {['A+','A-','B+','B-','O+','O-','AB+','AB-'].map(g => <option key={g} value={g}>{g}</option>)}
                    </select>
                  ) : <input {...f(field)} type={field === 'bloodGroup' ? 'text' : 'number'} step="0.1" />}
                </div>
              ))}
            </div>
          )}
        </SectionAccordion>

        {/* MEDICAL CONDITIONS */}
        <SectionAccordion title="Medical Conditions" icon={ClipboardList} color="#7c3aed">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 4 }}>
            {CONDITIONS.map(c => (
              <CheckItem key={c} label={c} checked={form.medicalConditions.includes(c)}
                onChange={editMode ? () => toggleList('medicalConditions', c) : () => {}} />
            ))}
          </div>
          {form.medicalConditions.length === 0 && !editMode && <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: '8px 0 0' }}>No conditions recorded.</p>}
        </SectionAccordion>

        {/* ALLERGIES */}
        <SectionAccordion title="Allergies" icon={AlertCircle} color="#dc2626">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 4 }}>
            {ALLERGIES.map(a => (
              <CheckItem key={a} label={a} checked={form.allergies.includes(a)}
                onChange={editMode ? () => toggleList('allergies', a) : () => {}} />
            ))}
          </div>
          {form.allergies.length === 0 && !editMode && <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: '8px 0 0' }}>No allergies recorded.</p>}
        </SectionAccordion>

        {/* LIFESTYLE */}
        <SectionAccordion title="Lifestyle" icon={Leaf} color="#16a34a">
          {editMode ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 16 }}>
              {[
                ['smoking', 'Smoking', ['Never','Occasionally','Daily']],
                ['alcohol', 'Alcohol', ['Never','Occasionally','Daily']],
                ['exercise', 'Exercise', ['Sedentary','Light','Moderate','Active']],
                ['diet', 'Diet', ['Vegetarian','Non-Vegetarian','Vegan','Mixed']],
                ['sleep', 'Sleep', ['<6 hours','6-8 hours','>8 hours']],
              ].map(([field, label, opts]) => (
                <div key={field}>
                  <div style={S.label}>{label}</div>
                  <select {...f(field)} style={S.select}>
                    <option value="">Select</option>
                    {opts.map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
              {[
                { icon: Cigarette, label: 'Smoking', val: form.smoking, color: '#dc2626' },
                { icon: Coffee, label: 'Alcohol', val: form.alcohol, color: '#d97706' },
                { icon: Dumbbell, label: 'Exercise', val: form.exercise, color: '#16a34a' },
                { icon: Leaf, label: 'Diet', val: form.diet, color: '#0891b2' },
                { icon: Moon, label: 'Sleep', val: form.sleep, color: '#7c3aed' },
              ].map(({ icon: Icon, label, val, color }) => (
                <div key={label} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '12px 16px', minWidth: 140 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Icon size={14} color={color} />
                    <span style={S.label}>{label}</span>
                  </div>
                  <span style={{ fontWeight: 600, color: val ? '#0f172a' : '#cbd5e1', fontSize: '0.9rem' }}>{val || 'Not recorded'}</span>
                </div>
              ))}
            </div>
          )}
        </SectionAccordion>

        {/* SYMPTOMS */}
        <SectionAccordion title="Current Symptoms" icon={Stethoscope} color="#d97706">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {SYMPTOMS.map(s => (
              <button key={s} onClick={editMode ? () => toggleList('symptoms', s) : undefined}
                style={S.chip(form.symptoms.includes(s))}>
                {s}
              </button>
            ))}
          </div>
          {form.symptoms.length === 0 && !editMode && <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: '12px 0 0' }}>No symptoms recorded.</p>}
        </SectionAccordion>

        {/* DIAGNOSIS */}
        <SectionAccordion title="Diagnosis" icon={FlaskConical} color="#0891b2">
          {editMode ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <div style={S.label}>Primary Diagnosis</div>
                <input {...f('primaryDiagnosis')} placeholder="e.g. Type 2 Diabetes Mellitus" />
              </div>
              <div>
                <div style={S.label}>Secondary Diagnosis</div>
                <input {...f('secondaryDiagnosis')} placeholder="e.g. Hypertension" />
              </div>
              <div>
                <div style={S.label}>Severity</div>
                <div style={{ display: 'flex', gap: 10 }}>
                  {SEVERITY.map(s => (
                    <button key={s} onClick={() => setForm(f => ({ ...f, severity: s }))}
                      style={{ ...S.chip(form.severity === s), flex: 1, padding: '8px' }}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <div style={S.label}>Clinical Notes</div>
                <textarea {...f('clinicalNotes')} rows={4} placeholder="Doctor's clinical observations..." style={{ ...S.input, resize: 'vertical' }} />
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {form.primaryDiagnosis && (
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px' }}>
                  <div style={S.label}>Primary Diagnosis</div>
                  <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{form.primaryDiagnosis}</div>
                </div>
              )}
              {form.secondaryDiagnosis && (
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px' }}>
                  <div style={S.label}>Secondary Diagnosis</div>
                  <div style={{ fontWeight: 600, color: '#334155', marginTop: 4 }}>{form.secondaryDiagnosis}</div>
                </div>
              )}
              {form.severity && (
                <span style={{ alignSelf: 'flex-start', padding: '4px 14px', borderRadius: 20, fontWeight: 700, fontSize: '0.82rem',
                  background: form.severity === 'SEVERE' ? '#fef2f2' : form.severity === 'MODERATE' ? '#fef3c7' : '#f0fdf4',
                  color: form.severity === 'SEVERE' ? '#dc2626' : form.severity === 'MODERATE' ? '#d97706' : '#16a34a' }}>
                  {form.severity}
                </span>
              )}
              {form.clinicalNotes && (
                <div style={{ background: '#f8fafc', borderRadius: 10, padding: '12px 16px', color: '#475569', lineHeight: 1.6 }}>
                  {form.clinicalNotes}
                </div>
              )}
              {!form.primaryDiagnosis && !form.clinicalNotes && <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>No diagnosis recorded yet.</p>}
            </div>
          )}
        </SectionAccordion>

        {/* FOLLOW UP */}
        <SectionAccordion title="Follow Up" icon={Calendar} color="#7c3aed">
          {editMode ? (
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              <div style={{ gridColumn: '1 / -1' }}>
                <div style={S.label}>Next Visit Date</div>
                <input type="date" {...f('nextVisitDate')} />
              </div>
              <div>
                <div style={S.label}>Follow-up Remarks</div>
                <textarea {...f('followUpRemarks')} rows={3} style={{ ...S.input, resize: 'vertical' }} />
              </div>
              <div>
                <div style={S.label}>Doctor Instructions</div>
                <textarea {...f('doctorInstructions')} rows={3} style={{ ...S.input, resize: 'vertical' }} />
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {form.nextVisitDate && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px', color: '#92400e', fontWeight: 600 }}>
                  <Calendar size={16} /> Next Visit: {new Date(form.nextVisitDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                </div>
              )}
              {form.followUpRemarks && <div style={{ background: '#f8fafc', borderRadius: 10, padding: '12px 16px' }}><div style={S.label}>Remarks</div><p style={{ margin: '4px 0 0', color: '#475569' }}>{form.followUpRemarks}</p></div>}
              {form.doctorInstructions && <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, padding: '12px 16px' }}><div style={S.label}>Doctor Instructions</div><p style={{ margin: '4px 0 0', color: '#0c4a6e' }}>{form.doctorInstructions}</p></div>}
              {!form.nextVisitDate && !form.followUpRemarks && <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>No follow-up scheduled.</p>}
            </div>
          )}
        </SectionAccordion>

        {/* UPLOADED DOCUMENTS */}
        <SectionAccordion title="Uploaded Documents" icon={FileText} color="#0057a0">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            {/* Upload Form */}
            <form onSubmit={handleUpload} style={{ background: '#f8fafc', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0', display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 200 }}>
                <div style={S.label}>Category</div>
                <select value={uploadCategory} onChange={e => setUploadCategory(e.target.value)} style={S.select} required>
                  {DOC_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div style={{ flex: 2, minWidth: 200 }}>
                <div style={S.label}>Select File</div>
                <input type="file" onChange={e => setUploadFile(e.target.files[0])} style={{ ...S.input, background: '#fff' }} required />
              </div>
              <button type="submit" disabled={uploading || !uploadFile} style={{ ...S.saveBtn, padding: '10px 24px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Upload size={16} /> {uploading ? 'Uploading...' : 'Upload'}
              </button>
            </form>

            {/* List */}
            {uploads.length === 0 ? (
              <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>No documents uploaded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                {uploads.map(doc => (
                  <div key={doc.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#fff', border: '1px solid #e2e8f0', padding: '12px 16px', borderRadius: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ background: '#e0e7ff', padding: 10, borderRadius: 8, color: '#4f46e5' }}><FileText size={20} /></div>
                      <div>
                        <div style={{ fontWeight: 600, color: '#0f172a' }}>{doc.fileName || doc.category}</div>
                        <div style={{ fontSize: '0.8rem', color: '#64748b', marginTop: 2 }}>
                          {doc.category} • Uploaded by {doc.uploaderName || doc.uploaderId} on {new Date(doc.recordDate || doc.createdAt).toLocaleDateString()}
                          {doc.consultationId && ` • Consultation: ${doc.consultationId.substring(0,6)}`}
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
          </div>
        </SectionAccordion>

        {editMode && (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 8 }}>
            <button onClick={() => setEditMode(false)} style={{ padding: '12px 24px', borderRadius: 12, border: '1.5px solid #e0e0e0', background: '#fff', cursor: 'pointer', fontWeight: 600 }}>Cancel</button>
            <button onClick={handleSave} disabled={saving} style={S.saveBtn}>{saving ? 'Saving...' : 'Save All Changes'}</button>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default PatientHealthRecords;
