import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Activity, Heart, Thermometer, Wind, Droplets, Scale, Ruler,
  ChevronDown, ChevronUp, CheckSquare, Square, AlertCircle,
  Leaf, Moon, Dumbbell, Coffee, Cigarette, FlaskConical, ClipboardList, Edit2, Check, X as XIcon
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import { getPatientHealthRecords, createHealthRecord, updateHealthRecord } from '../../services/healthRecordService';
import api from '../../services/api';

const S = {
  page: { maxWidth: 1100, margin: '0 auto', padding: '32px 24px' },
  card: { background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 12px rgba(0,0,0,0.07)', border: '1px solid #e8f0fe', marginBottom: 20 },
  label: { fontSize: '0.75rem', fontWeight: 600, color: '#64748b', textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  value: { fontSize: '1.05rem', fontWeight: 700, color: '#0f172a' },
  unit: { fontSize: '0.78rem', color: '#94a3b8', fontWeight: 500 },
  input: { width: '100%', padding: '8px 12px', borderRadius: 8, border: '1.5px solid #0057a0', fontSize: '0.95rem', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' },
};

const CONDITIONS = ['Diabetes', 'Hypertension', 'Asthma', 'Heart Disease', 'Kidney Disease', 'Thyroid Disorder', 'Tuberculosis', 'Cancer', 'Other'];
const ALLERGIES = ['Penicillin', 'Dust', 'Food Allergy', 'Drug Allergy', 'Latex', 'Pollen', 'Other'];

/* ── Vital Card (read-only) ── */
const VitalCard = ({ icon: Icon, label, value, unit, color = '#0057a0' }) => (
  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
      <Icon size={15} color={color} />
      <span style={S.label}>{label}</span>
    </div>
    {value != null && value !== '' ? (
      <div><span style={S.value}>{value}</span> <span style={S.unit}>{unit}</span></div>
    ) : (
      <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>Not recorded</span>
    )}
  </div>
);

/* ── Weight card — only editable vital ── */
const WeightCard = ({ value, onSave, saving, saveError }) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');

  const startEdit = () => { setDraft(value || ''); setEditing(true); };
  const cancel = () => setEditing(false);
  const submit = async () => {
    await onSave(draft);
    setEditing(false);
  };

  return (
    <div style={{ background: '#f8fafc', border: editing ? '1.5px solid #0057a0' : '1px solid #e2e8f0', borderRadius: 12, padding: '16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Scale size={15} color="#7c3aed" />
          <span style={S.label}>Weight</span>
        </div>
        {!editing && (
          <button onClick={startEdit} title="Edit weight" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0057a0', padding: 2 }}>
            <Edit2 size={14} />
          </button>
        )}
      </div>

      {editing ? (
        <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 4 }}>
          <input
            autoFocus
            type="number"
            step="0.1"
            value={draft}
            onChange={e => setDraft(e.target.value)}
            placeholder="e.g. 70"
            style={{ ...S.input, flex: 1 }}
          />
          <span style={{ fontSize: '0.78rem', color: '#94a3b8' }}>kg</span>
          <button onClick={submit} disabled={saving} title="Save" style={{ background: '#16a34a', border: 'none', borderRadius: 6, padding: '6px', cursor: 'pointer', color: '#fff', display: 'flex' }}>
            <Check size={14} />
          </button>
          <button onClick={cancel} title="Cancel" style={{ background: '#ef4444', border: 'none', borderRadius: 6, padding: '6px', cursor: 'pointer', color: '#fff', display: 'flex' }}>
            <XIcon size={14} />
          </button>
        </div>
      ) : (
        value != null && value !== '' ? (
          <div><span style={S.value}>{value}</span> <span style={S.unit}>kg</span></div>
        ) : (
          <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>Not recorded — click ✎ to add</span>
        )
      )}
      {saveError && <div style={{ color: '#dc2626', fontSize: '0.8rem', marginTop: 2 }}>{saveError}</div>}
    </div>
  );
};

/* ── Accordion Section ── */
const Section = ({ title, icon: Icon, color, children, defaultOpen = true }) => {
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

const Badge = ({ text, color }) => (
  <span style={{ padding: '3px 12px', borderRadius: 20, background: `${color}18`, color, fontSize: '0.8rem', fontWeight: 600 }}>{text}</span>
);

/* ════════════════════════════════════════════════════════════ */
const PatientHealthRecords = () => {
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const patientId = localUser.id || localUser.userId;

  const [record, setRecord] = useState(null);
  const [wearableRecords, setWearableRecords] = useState([]);
  const [showAllWearable, setShowAllWearable] = useState(false);
  const [loading, setLoading] = useState(true);
  const [weightSaving, setWeightSaving] = useState(false);
  const [weightError, setWeightError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => { fetchRecord(); }, []);

  const fetchRecord = async () => {
    try {
      setLoading(true);
      const res = await getPatientHealthRecords(patientId);
      const records = res.data?.data || res.data || [];
      const r = Array.isArray(records) ? (records.find(r => r.type === 'GENERAL_CHECKUP') || null) : null;
      setRecord(r);
      setWearableRecords(Array.isArray(records) ? records.filter(item => item.type === 'WEARABLE_VITAL') : []);
    } catch (e) {
      console.error('Failed to load health record', e);
    } finally {
      setLoading(false);
    }
  };

  /* ── Weight save: ONLY field patient can edit ── */
  const handleWeightSave = async (newWeight) => {
    if (!newWeight || isNaN(parseFloat(newWeight))) {
      setWeightError('Please enter a valid weight in kg.');
      return;
    }
    setWeightError('');
    setWeightSaving(true);
    try {
      const vitals = { ...(record?.vitals || {}), weight: parseFloat(newWeight) };
      const payload = { vitals, patientId, type: 'GENERAL_CHECKUP' };

      if (record?.id) {
        await updateHealthRecord(record.id, payload);
      } else {
        await createHealthRecord(payload);
      }
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
      await fetchRecord();
    } catch (e) {
      const msg = e.response?.data?.message || 'Failed to save weight. Please try again.';
      setWeightError(msg);
    } finally {
      setWeightSaving(false);
    }
  };

  const v = record?.vitals || {};
  const sortedWearableRecords = [...wearableRecords].sort((a, b) => new Date(b.recordDate || b.createdAt || 0) - new Date(a.recordDate || a.createdAt || 0));
  const visibleWearableRecords = showAllWearable ? sortedWearableRecords : sortedWearableRecords.slice(0, 5);

  /* ── BMI derived from stored height + weight ── */
  const bmi = v.height && v.weight && v.height > 0
    ? (v.weight / Math.pow(v.height / 100, 2)).toFixed(1)
    : null;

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

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 28 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Health Records</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Your medical profile — updated by your doctor after each consultation.</p>
          </div>
          {saved && <span style={{ padding: '10px 16px', background: '#f0fdf4', color: '#16a34a', borderRadius: 10, fontWeight: 600, fontSize: '0.875rem' }}>✓ Weight Saved</span>}
        </div>

        {!record && (
          <div style={{ padding: '20px 24px', background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 12, color: '#92400e', marginBottom: 20 }}>
            No health record found. Your doctor will create one after your first consultation.
          </div>
        )}

        {/* ── Basic Info ── */}
        <Section title="Basic Information" icon={Activity} color="#0057a0">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12, marginBottom: 8 }}>
            <VitalCard icon={Ruler} label="Height" value={v.height} unit="cm" color="#0057a0" />
            {/* Weight: ONLY editable field for patient */}
            <WeightCard value={v.weight} onSave={handleWeightSave} saving={weightSaving} saveError={weightError} />
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: '16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Activity size={15} color={bmi > 25 ? '#dc2626' : '#16a34a'} />
                <span style={S.label}>BMI</span>
              </div>
              {bmi ? (
                <div>
                  <span style={{ ...S.value, color: bmi > 25 ? '#dc2626' : bmi < 18.5 ? '#d97706' : '#16a34a' }}>{bmi}</span>
                  <span style={S.unit}> kg/m²</span>
                  <div style={{ fontSize: '0.72rem', color: '#64748b', marginTop: 2 }}>
                    {bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Normal' : bmi < 30 ? 'Overweight' : 'Obese'}
                  </div>
                </div>
              ) : (
                <span style={{ color: '#cbd5e1', fontSize: '0.85rem' }}>Not recorded</span>
              )}
            </div>
            <VitalCard icon={Droplets} label="Blood Group" value={v.bloodGroup} unit="" color="#dc2626" />
          </div>
          <p style={{ margin: 0, fontSize: '0.8rem', color: '#94a3b8' }}>
            ℹ️ Height, Blood Group, and BMI are recorded by your doctor. Only Weight can be self-updated.
          </p>
        </Section>

        {/* ── Clinical Vitals ── */}
        <Section title="Clinical Vitals" icon={Heart} color="#e11d48">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: 12 }}>
            <VitalCard icon={Heart} label="Blood Pressure" value={v.bloodPressure} unit="mmHg" color="#e11d48" />
            <VitalCard icon={FlaskConical} label="Blood Sugar" value={v.sugar} unit="mg/dL" color="#7c3aed" />
          </div>
          <p style={{ margin: '12px 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
            🔒 Blood pressure and blood sugar are recorded by your doctor or health worker. Current pulse, SpO₂ and temperature readings are shown in Wearable Monitoring History.
          </p>
        </Section>

        {/* ── Wearable Monitoring History ── */}
        <Section title="Wearable Monitoring History" icon={Activity} color="#0891b2" defaultOpen={wearableRecords.length > 0}>
          {wearableRecords.length === 0 ? (
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>No wearable readings have been received yet.</p>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 620, fontSize: '0.84rem' }}>
                <thead>
                  <tr style={{ background: '#f8fafc', color: '#64748b', textAlign: 'left' }}>
                    {['Recorded at', 'Heart rate', 'SpO₂', 'Temperature', 'Resp. rate', 'Steps'].map(label => (
                      <th key={label} style={{ padding: '10px 9px', borderBottom: '1px solid #e2e8f0', whiteSpace: 'nowrap' }}>{label}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleWearableRecords.map(sample => (
                    <tr key={sample.id} style={{ borderBottom: '1px solid #eef2f7' }}>
                      <td style={{ padding: '10px 9px', whiteSpace: 'nowrap' }}>{sample.recordDate ? new Date(sample.recordDate).toLocaleString() : '—'}</td>
                      <td style={{ padding: '10px 9px' }}>{sample.vitals?.pulse != null ? sample.vitals.pulse + ' bpm' : '—'}</td>
                      <td style={{ padding: '10px 9px' }}>{sample.vitals?.oxygenSaturation != null ? sample.vitals.oxygenSaturation + '%' : '—'}</td>
                      <td style={{ padding: '10px 9px' }}>{sample.vitals?.temperature != null ? Number(sample.vitals.temperature).toFixed(1) + ' °F' : '—'}</td>
                      <td style={{ padding: '10px 9px' }}>{sample.vitals?.respiratoryRate != null ? sample.vitals.respiratoryRate + ' /min' : '—'}</td>
                      <td style={{ padding: '10px 9px' }}>{sample.vitals?.steps ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {sortedWearableRecords.length > 5 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginTop: 12 }}>
                  <span style={{ color: '#64748b', fontSize: '0.8rem' }}>
                    Showing {visibleWearableRecords.length} of {sortedWearableRecords.length} readings · Latest first
                  </span>
                  <button type="button" onClick={() => setShowAllWearable(value => !value)} style={{ border: '1px solid #cbd5e1', borderRadius: 8, background: '#fff', color: '#0057a0', padding: '8px 13px', fontWeight: 600, cursor: 'pointer' }}>
                    {showAllWearable ? 'Show latest 5' : 'View all readings'}
                  </button>
                </div>
              )}
            </div>
          )}
        </Section>

        {/* ── Medical Conditions ── */}
        <Section title="Medical Conditions" icon={ClipboardList} color="#7c3aed" defaultOpen={false}>
          {record?.medicalConditions?.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {record.medicalConditions.map(c => <Badge key={c} text={c} color="#7c3aed" />)}
            </div>
          ) : (
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>No conditions recorded by doctor.</p>
          )}
        </Section>

        {/* ── Allergies ── */}
        <Section title="Allergies" icon={AlertCircle} color="#dc2626" defaultOpen={false}>
          {record?.allergies?.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {record.allergies.map(a => <Badge key={a} text={a} color="#dc2626" />)}
            </div>
          ) : (
            <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>No allergies recorded.</p>
          )}
        </Section>

        {/* ── Lifestyle ── */}
        <Section title="Lifestyle" icon={Leaf} color="#16a34a" defaultOpen={false}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {[
              { icon: Cigarette, label: 'Smoking', val: record?.smoking, color: '#dc2626' },
              { icon: Coffee, label: 'Alcohol', val: record?.alcohol, color: '#d97706' },
              { icon: Dumbbell, label: 'Exercise', val: record?.exercise, color: '#16a34a' },
              { icon: Leaf, label: 'Diet', val: record?.diet, color: '#0891b2' },
              { icon: Moon, label: 'Sleep', val: record?.sleep, color: '#7c3aed' },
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
          <p style={{ margin: '12px 0 0', fontSize: '0.8rem', color: '#94a3b8' }}>
            🔒 Lifestyle fields are recorded by your doctor or health worker.
          </p>
        </Section>

        {/* ── Clinical Summary ── */}
        <Section title="Clinical Summary" icon={Heart} color="#0891b2" defaultOpen={false}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {record?.primaryDiagnosis ? (
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '12px 16px' }}>
                <div style={S.label}>Primary Diagnosis</div>
                <div style={{ fontWeight: 700, color: '#0f172a', marginTop: 4 }}>{record.primaryDiagnosis}</div>
              </div>
            ) : null}
            {record?.secondaryDiagnosis ? (
              <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '12px 16px' }}>
                <div style={S.label}>Secondary Diagnosis</div>
                <div style={{ fontWeight: 600, color: '#334155', marginTop: 4 }}>{record.secondaryDiagnosis}</div>
              </div>
            ) : null}
            {record?.clinicalNotes ? (
              <div style={{ background: '#f8fafc', borderRadius: 10, padding: '12px 16px' }}>
                <div style={S.label}>Clinical Notes</div>
                <div style={{ color: '#475569', lineHeight: 1.6, marginTop: 4 }}>{record.clinicalNotes}</div>
              </div>
            ) : null}
            {record?.nextVisitDate ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, background: '#fef3c7', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 16px', color: '#92400e', fontWeight: 600 }}>
                📅 Next Visit: {new Date(record.nextVisitDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
              </div>
            ) : null}
            {record?.doctorInstructions ? (
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 10, padding: '12px 16px' }}>
                <div style={S.label}>Doctor Instructions</div>
                <p style={{ margin: '4px 0 0', color: '#0c4a6e' }}>{record.doctorInstructions}</p>
              </div>
            ) : null}
            {!record?.primaryDiagnosis && !record?.clinicalNotes && !record?.nextVisitDate && (
              <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0 }}>No clinical summary recorded yet. It will appear after a consultation.</p>
            )}
          </div>
        </Section>

      </div>
    </DashboardLayout>
  );
};

export default PatientHealthRecords;
