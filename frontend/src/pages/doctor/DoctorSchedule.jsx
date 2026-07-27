import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, Clock, ChevronLeft, ChevronRight, Stethoscope, Video, Home,
  CheckCircle, AlertCircle, Play, Flag, User,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  getDoctorDaySchedule, getDoctorWeekSchedule, getDoctorTodayAppointments,
  getDoctorUpcomingAppointments, startAppointment, completeAppointment,
} from '../../services/appointmentService';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

// ── Helpers ───────────────────────────────────────────────────────────────────
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS = ['January','February','March','April','May','June',
                'July','August','September','October','November','December'];

const toISO = (d) => d.toISOString().split('T')[0];
const fmtDate = (s) => s ? new Date(s+'T00:00:00').toLocaleDateString('en-IN',
  { weekday:'short', day:'numeric', month:'short' }) : '—';
const getMondayOf = (d) => {
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  return new Date(d.setDate(diff));
};

const STATUS_META = {
  CONFIRMED:                    { color:'#16a34a', bg:'#f0fdf4', label:'Confirmed' },
  ONGOING:                      { color:'#7c3aed', bg:'#f5f3ff', label:'Ongoing'   },
  COMPLETED:                    { color:'#475569', bg:'#f1f5f9', label:'Completed' },
  PENDING_PATIENT_CONFIRMATION: { color:'#d97706', bg:'#fef3c7', label:'Awaiting Patient' },
};
const CONSULT_ICONS  = { CLINIC_VISIT: Stethoscope, VIDEO_CONSULTATION: Video, HOME_VISIT: Home };
const CONSULT_LABELS = { CLINIC_VISIT: 'Clinic', VIDEO_CONSULTATION: 'Video', HOME_VISIT: 'Home' };

// ── Appointment Chip (used in weekly calendar) ────────────────────────────────
const ApptChip = ({ appt, onClick }) => {
  const m = STATUS_META[appt.status] || { color:'#64748b', bg:'#f1f5f9', label: appt.status };
  const Icon = CONSULT_ICONS[appt.consultationType] || Stethoscope;
  return (
    <div onClick={() => onClick && onClick(appt)}
      style={{ background:m.bg, border:`1.5px solid ${m.color}30`, borderLeft:`3px solid ${m.color}`,
        borderRadius:8, padding:'6px 10px', cursor:'pointer', marginBottom:4 }}>
      <div style={{ display:'flex', alignItems:'center', gap:6, fontSize:'0.78rem', fontWeight:700, color:m.color }}>
        <Icon size={12}/> {appt.scheduledTime || '?'}
      </div>
      <div style={{ fontSize:'0.75rem', color:'#475569', marginTop:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
        {appt._patientName || 'Patient'}
      </div>
    </div>
  );
};

// ── Appointment Detail Panel ──────────────────────────────────────────────────
const DetailPanel = ({ appt, onClose, onStart, onComplete, onViewPatient }) => {
  if (!appt) return null;
  const m = STATUS_META[appt.status] || { color:'#64748b', bg:'#f1f5f9', label: appt.status };
  const Icon = CONSULT_ICONS[appt.consultationType] || Stethoscope;
  return (
    <motion.div initial={{ opacity:0, x:30 }} animate={{ opacity:1, x:0 }} exit={{ opacity:0, x:30 }}
      style={{ position:'sticky', top:20, background:'#fff', borderRadius:20,
        boxShadow:'0 8px 32px rgba(0,87,160,0.12)', border:'1px solid #e8f0fe',
        padding:24, width:300, flexShrink:0 }}>
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16 }}>
        <div style={{ width:44, height:44, borderRadius:12, background:'#e8f4fd',
          display:'flex', alignItems:'center', justifyContent:'center' }}>
          <Icon size={22} color="#0057a0"/>
        </div>
        <button onClick={onClose} style={{ background:'none', border:'none', cursor:'pointer', color:'#94a3b8', fontSize:'1.2rem' }}>×</button>
      </div>
      <div style={{ fontWeight:700, color:'#0f172a', marginBottom:4 }}>
        {appt._patientName || 'Patient'}
      </div>
      <div style={{ fontSize:'0.82rem', color:'#64748b', marginBottom:12 }}>
        {CONSULT_LABELS[appt.consultationType] || appt.consultationType}
        {appt.scheduledTime && ` · ${appt.scheduledTime}`}
      </div>
      <span style={{ display:'inline-flex', alignItems:'center', gap:5, padding:'4px 12px',
        borderRadius:20, background:m.bg, color:m.color, fontSize:'0.78rem', fontWeight:700, marginBottom:16 }}>
        {m.label}
      </span>
      {appt.reasonForConsultation && (
        <div style={{ background:'#f8fafc', borderRadius:10, padding:'10px 12px', fontSize:'0.875rem', color:'#475569', marginBottom:12 }}>
          <strong>Reason:</strong> {appt.reasonForConsultation}
        </div>
      )}
      {appt.doctorInstructions && (
        <div style={{ background:'#f0f9ff', border:'1px solid #bae6fd', borderRadius:10, padding:'10px 12px', fontSize:'0.875rem', color:'#0c4a6e', marginBottom:12 }}>
          <strong>Instructions:</strong> {appt.doctorInstructions}
        </div>
      )}
      <div style={{ display:'flex', flexDirection:'column', gap:8, marginTop:4 }}>
        {appt.status === 'CONFIRMED' && (
          <button onClick={() => onStart(appt)}
            style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'10px', borderRadius:10, border:'none',
              background:'linear-gradient(135deg,#0057a0,#00b4d8)', color:'#fff', fontWeight:700, cursor:'pointer' }}>
            <Play size={14}/> Start Appointment
          </button>
        )}
        {appt.status === 'ONGOING' && (
          <button onClick={() => onComplete(appt)}
            style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'10px', borderRadius:10, border:'none',
              background:'#f0fdf4', color:'#16a34a', fontWeight:700, cursor:'pointer', border:'1.5px solid #86efac' }}>
            <Flag size={14}/> Mark Complete
          </button>
        )}
        <button onClick={() => onViewPatient(appt.patientId)}
          style={{ display:'flex', alignItems:'center', justifyContent:'center', gap:6, padding:'10px', borderRadius:10,
            border:'1.5px solid #e2e8f0', background:'#f8fafc', color:'#475569', fontWeight:600, cursor:'pointer' }}>
          <User size={14}/> View Patient
        </button>
      </div>
    </motion.div>
  );
};

// ── Weekly Calendar ───────────────────────────────────────────────────────────
const WeekCalendar = ({ weekStart, appointments, onDayClick, onApptClick }) => {
  const days = Array.from({ length:7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });

  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:8 }}>
      {days.map((day, i) => {
        const iso  = toISO(new Date(day));
        const isToday = iso === toISO(new Date());
        const dayAppts = appointments.filter(a => a.scheduledDate === iso);
        return (
          <div key={i} onClick={() => onDayClick(day)}
            style={{ minHeight:120, borderRadius:12, border: isToday ? '2px solid #0057a0' : '1.5px solid #e2e8f0',
              background: isToday ? '#f0f8ff' : '#fafbfc', padding:8, cursor:'pointer',
              transition:'all 0.15s' }}>
            <div style={{ textAlign:'center', marginBottom:8 }}>
              <div style={{ fontSize:'0.72rem', fontWeight:600, color:'#94a3b8', textTransform:'uppercase' }}>{DAYS[day.getDay()]}</div>
              <div style={{ fontSize:'1.1rem', fontWeight:800, color: isToday ? '#0057a0' : '#0f172a',
                background: isToday ? '#0057a015' : 'transparent',
                borderRadius:'50%', width:32, height:32, lineHeight:'32px', margin:'2px auto 0' }}>
                {day.getDate()}
              </div>
            </div>
            {dayAppts.map(a => <ApptChip key={a.id} appt={a} onClick={onApptClick} />)}
            {dayAppts.length === 0 && (
              <div style={{ textAlign:'center', color:'#cbd5e1', fontSize:'0.72rem', marginTop:8 }}>free</div>
            )}
          </div>
        );
      })}
    </div>
  );
};

// ── Today's List ──────────────────────────────────────────────────────────────
const TodayList = ({ appointments, onApptClick }) => (
  <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
    {appointments.length === 0 ? (
      <div style={{ textAlign:'center', padding:'40px 20px', background:'#fff', borderRadius:14,
        boxShadow:'0 2px 8px rgba(0,0,0,0.05)', color:'#94a3b8' }}>
        No appointments scheduled for today.
      </div>
    ) : appointments.map((a, i) => {
      const m = STATUS_META[a.status] || { color:'#64748b', bg:'#f1f5f9', label: a.status };
      const Icon = CONSULT_ICONS[a.consultationType] || Stethoscope;
      return (
        <motion.div key={a.id} initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }}
          transition={{ delay: i*0.05 }} onClick={() => onApptClick(a)}
          style={{ background:'#fff', borderRadius:14, padding:'16px 18px',
            boxShadow:'0 2px 8px rgba(0,0,0,0.05)', border:`1px solid ${m.color}20`,
            borderLeft:`4px solid ${m.color}`, cursor:'pointer', display:'flex',
            justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:10 }}>
          <div style={{ display:'flex', alignItems:'center', gap:14 }}>
            <div style={{ width:40, height:40, borderRadius:10, background:m.bg,
              display:'flex', alignItems:'center', justifyContent:'center' }}>
              <Icon size={18} color={m.color}/>
            </div>
            <div>
              <div style={{ fontWeight:700, color:'#0f172a' }}>{a._patientName || 'Patient'}</div>
              <div style={{ fontSize:'0.8rem', color:'#64748b', display:'flex', gap:10 }}>
                <span style={{ display:'flex', alignItems:'center', gap:4 }}>
                  <Clock size={12}/> {a.scheduledTime || '—'}
                </span>
                <span>{CONSULT_LABELS[a.consultationType] || a.consultationType}</span>
              </div>
            </div>
          </div>
          <span style={{ padding:'4px 12px', borderRadius:20, background:m.bg,
            color:m.color, fontSize:'0.78rem', fontWeight:700 }}>{m.label}</span>
        </motion.div>
      );
    })}
  </div>
);

// ── Main Page ─────────────────────────────────────────────────────────────────
const DoctorSchedule = () => {
  const navigate  = useNavigate();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [tab, setTab]               = useState('today');
  const [weekStart, setWeekStart]   = useState(() => getMondayOf(new Date()));
  const [selectedDay, setSelectedDay] = useState(new Date());
  const [appointments, setAppointments] = useState([]);
  const [todayAppts, setTodayAppts]   = useState([]);
  const [loading, setLoading]         = useState(true);
  const [selected, setSelected]       = useState(null);
  const [patientNames, setPatientNames] = useState({});

  const loadWeek = useCallback(async (start) => {
    setLoading(true);
    try {
      const res = await getDoctorWeekSchedule(toISO(start));
      const list = res.data || [];
      const names = { ...patientNames };
      await Promise.allSettled(
        [...new Set(list.map(a => a.patientId).filter(Boolean))].map(async id => {
          if (!names[id]) {
            try { const r = await api.get(`/doctor/patients/${id}`); names[id] = r.data?.data?.fullName || 'Patient'; }
            catch { names[id] = 'Patient'; }
          }
        })
      );
      setPatientNames(names);
      setAppointments(list.map(a => ({ ...a, _patientName: names[a.patientId] || 'Patient' })));
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  }, []);

  const loadToday = useCallback(async () => {
    try {
      const res = await getDoctorTodayAppointments();
      const list = res.data || [];
      const names = {};
      await Promise.allSettled(
        [...new Set(list.map(a => a.patientId).filter(Boolean))].map(async id => {
          try { const r = await api.get(`/doctor/patients/${id}`); names[id] = r.data?.data?.fullName || 'Patient'; }
          catch { names[id] = 'Patient'; }
        })
      );
      setTodayAppts(list.map(a => ({ ...a, _patientName: names[a.patientId] || 'Patient' })));
    } catch(e) { console.error(e); }
  }, []);

  useEffect(() => { loadToday(); }, [loadToday]);
  useEffect(() => { if (tab === 'week') loadWeek(weekStart); }, [tab, weekStart, loadWeek]);

  const handleStart = async (appt) => {
    try { await startAppointment(appt.id); loadToday(); loadWeek(weekStart); setSelected(null); }
    catch (e) { alert(e.response?.data?.message || 'Failed'); }
  };
  const handleComplete = async (appt) => {
    try { await completeAppointment(appt.id); loadToday(); loadWeek(weekStart); setSelected(null); }
    catch (e) { alert(e.response?.data?.message || 'Failed'); }
  };

  const prevWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate()-7); setWeekStart(d); };
  const nextWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate()+7); setWeekStart(d); };

  const tabStyle = (t) => ({
    padding:'10px 22px', borderRadius:10, border:'none', cursor:'pointer',
    fontWeight:600, fontSize:'0.88rem',
    background: tab===t ? '#0057a0' : 'transparent',
    color: tab===t ? '#fff' : '#64748b', transition:'all 0.2s',
    display:'flex', alignItems:'center', gap:6,
  });

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth:1100, margin:'0 auto', padding:'32px 24px' }}>
        <div style={{ marginBottom:28 }}>
          <h1 style={{ margin:'0 0 6px', color:'#1a1a2e', fontSize:'2rem', fontWeight:800 }}>My Schedule</h1>
          <p style={{ margin:0, color:'#64748b' }}>View your daily and weekly appointment calendar.</p>
        </div>

        <div style={{ display:'flex', gap:4, background:'#f1f5f9', borderRadius:12, padding:4, marginBottom:24, width:'fit-content' }}>
          <button style={tabStyle('today')} onClick={() => setTab('today')}>
            <Calendar size={14}/> Today
            {todayAppts.length > 0 && (
              <span style={{ background: tab==='today'?'#ffffff30':'#0057a020', color: tab==='today'?'#fff':'#0057a0', borderRadius:20, padding:'1px 7px', fontSize:'0.75rem', fontWeight:700 }}>
                {todayAppts.length}
              </span>
            )}
          </button>
          <button style={tabStyle('week')} onClick={() => setTab('week')}>
            <Calendar size={14}/> Weekly View
          </button>
        </div>

        {tab === 'today' && (
          <div style={{ display:'flex', gap:24, alignItems:'flex-start' }}>
            <div style={{ flex:1 }}>
              <div style={{ marginBottom:18, display:'flex', alignItems:'center', gap:10 }}>
                <Calendar size={18} color="#0057a0"/>
                <span style={{ fontWeight:700, color:'#0f172a', fontSize:'1.05rem' }}>
                  {new Date().toLocaleDateString('en-IN', { weekday:'long', day:'numeric', month:'long', year:'numeric' })}
                </span>
              </div>
              <TodayList appointments={todayAppts} onApptClick={setSelected} />
            </div>
            <AnimatePresence>
              {selected && (
                <DetailPanel appt={selected} onClose={() => setSelected(null)}
                  onStart={handleStart} onComplete={handleComplete}
                  onViewPatient={id => navigate(`/doctor/patient/${id}`)} />
              )}
            </AnimatePresence>
          </div>
        )}

        {tab === 'week' && (
          <div>
            {/* Week navigation */}
            <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:18 }}>
              <button onClick={prevWeek}
                style={{ padding:'8px 14px', borderRadius:10, border:'1.5px solid #e2e8f0',
                  background:'#fff', cursor:'pointer', display:'flex', alignItems:'center', gap:4, color:'#475569', fontWeight:600 }}>
                <ChevronLeft size={16}/> Prev
              </button>
              <span style={{ fontWeight:700, color:'#0f172a', fontSize:'1rem', minWidth:220, textAlign:'center' }}>
                {MONTHS[weekStart.getMonth()]} {weekStart.getFullYear()}
              </span>
              <button onClick={nextWeek}
                style={{ padding:'8px 14px', borderRadius:10, border:'1.5px solid #e2e8f0',
                  background:'#fff', cursor:'pointer', display:'flex', alignItems:'center', gap:4, color:'#475569', fontWeight:600 }}>
                Next <ChevronRight size={16}/>
              </button>
              <button onClick={() => { const m = getMondayOf(new Date()); setWeekStart(m); }}
                style={{ marginLeft:'auto', padding:'8px 14px', borderRadius:10, border:'none',
                  background:'linear-gradient(135deg,#0057a0,#00b4d8)', color:'#fff', fontWeight:600, cursor:'pointer', fontSize:'0.82rem' }}>
                This Week
              </button>
            </div>

            {loading ? (
              <div style={{ height:200, borderRadius:16, background:'#f0f0f0' }}/>
            ) : (
              <div style={{ display:'flex', gap:24, alignItems:'flex-start' }}>
                <div style={{ flex:1 }}>
                  <WeekCalendar weekStart={weekStart} appointments={appointments}
                    onDayClick={setSelectedDay} onApptClick={setSelected} />
                </div>
                <AnimatePresence>
                  {selected && (
                    <DetailPanel appt={selected} onClose={() => setSelected(null)}
                      onStart={handleStart} onComplete={handleComplete}
                      onViewPatient={id => navigate(`/doctor/patient/${id}`)} />
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DoctorSchedule;
