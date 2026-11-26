import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar, ChevronLeft, ChevronRight, MapPin, Clock, Home,
  Stethoscope, RefreshCw, Syringe, Droplets, Package, Activity,
  AlertCircle, FileText, Navigation, Play, Flag, Truck, User,
  CheckCircle, XCircle,
} from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  getHwDaySchedule, getHwUpcomingVisits, markEnRoute, markArrived,
  startVisit, completeVisit, markPatientNotAvailable,
} from '../../services/healthWorkerService';
import api from '../../services/api';
import { useNavigate } from 'react-router-dom';

// ── Helpers ───────────────────────────────────────────────────────────────────
const toISO  = (d) => d.toISOString().split('T')[0];
const fmtDay = (d) => new Date(d+'T00:00:00').toLocaleDateString('en-IN',
  { weekday:'long', day:'numeric', month:'long', year:'numeric' });
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const STATUS_META = {
  PENDING_PATIENT_CONFIRMATION: { label:'Awaiting Patient', color:'#d97706', bg:'#fef3c7' },
  CONFIRMED:   { label:'Confirmed',   color:'#16a34a', bg:'#f0fdf4' },
  EN_ROUTE:    { label:'En Route',    color:'#7c3aed', bg:'#f5f3ff' },
  ARRIVED:     { label:'Arrived',     color:'#0891b2', bg:'#e0f2fe' },
  IN_PROGRESS: { label:'In Progress', color:'#7c3aed', bg:'#f5f3ff' },
  COMPLETED:   { label:'Completed',   color:'#475569', bg:'#f1f5f9' },
};

const ICONS = {
  ROUTINE_CHECKUP: Stethoscope, FOLLOW_UP: RefreshCw, VACCINATION: Syringe,
  MEDICINE_DELIVERY: Package, SAMPLE_COLLECTION: Droplets,
  EMERGENCY: AlertCircle, PRENATAL: Activity, OTHER: FileText,
};
const LABELS = {
  ROUTINE_CHECKUP:'Routine', FOLLOW_UP:'Follow-up', VACCINATION:'Vaccination',
  MEDICINE_DELIVERY:'Medicine', SAMPLE_COLLECTION:'Sample', EMERGENCY:'Emergency',
  PRENATAL:'Prenatal', OTHER:'Other',
};

// ── Visit Card (planner view) ─────────────────────────────────────────────────
const PlannerCard = ({ visit, idx, onAction, onViewPatient }) => {
  const m    = STATUS_META[visit.status] || { label: visit.status, color:'#64748b', bg:'#f1f5f9' };
  const Icon = ICONS[visit.visitType] || Home;
  const [expanded, setExpanded] = useState(false);

  return (
    <motion.div initial={{ opacity:0, x:-10 }} animate={{ opacity:1, x:0 }}
      transition={{ delay: idx * 0.05 }}
      style={{ background:'#fff', borderRadius:14, overflow:'hidden',
        boxShadow:'0 2px 8px rgba(0,0,0,0.05)',
        borderLeft:`4px solid ${m.color}`, border:`1px solid ${m.color}20`,
        borderLeftWidth:4, borderLeftColor:m.color }}>

      <div style={{ padding:'16px 20px', cursor:'pointer', display:'flex',
        justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:10 }}
        onClick={() => setExpanded(e => !e)}>
        <div style={{ display:'flex', alignItems:'center', gap:14 }}>
          {/* Time badge */}
          <div style={{ background:m.bg, borderRadius:10, padding:'8px 12px',
            textAlign:'center', flexShrink:0, minWidth:70 }}>
            <div style={{ fontSize:'1rem', fontWeight:800, color:m.color, lineHeight:1 }}>
              {visit.scheduledTime?.split(' ')[0] || '—'}
            </div>
            <div style={{ fontSize:'0.68rem', color:m.color, fontWeight:600 }}>
              {visit.scheduledTime?.split(' ')[1] || ''}
            </div>
          </div>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:3 }}>
              <Icon size={15} color={m.color} />
              <span style={{ fontWeight:700, color:'#0f172a', fontSize:'0.95rem' }}>
                {visit._patientName || 'Patient'}
              </span>
              <span style={{ fontSize:'0.78rem', color:'#64748b' }}>· {LABELS[visit.visitType] || visit.visitType}</span>
            </div>
            {(visit.patientAddress || visit.address) && (
              <div style={{ display:'flex', alignItems:'center', gap:4, fontSize:'0.8rem', color:'#64748b' }}>
                <MapPin size={11} /> {(visit.patientAddress || visit.address)?.substring(0,50)}
                {(visit.patientAddress || visit.address)?.length > 50 ? '…' : ''}
              </div>
            )}
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <span style={{ padding:'4px 12px', borderRadius:20, background:m.bg,
            color:m.color, fontSize:'0.78rem', fontWeight:700 }}>{m.label}</span>
          <ChevronRight size={15} color={expanded?m.color:'#cbd5e1'}
            style={{ transform:expanded?'rotate(90deg)':'none', transition:'transform 0.2s' }} />
        </div>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div initial={{ height:0, opacity:0 }} animate={{ height:'auto', opacity:1 }}
            exit={{ height:0, opacity:0 }} style={{ overflow:'hidden' }}>
            <div style={{ padding:'0 20px 18px', borderTop:`1px solid ${m.color}15` }}>
              {visit.reasonForVisit && (
                <div style={{ background:'#f8fafc', borderRadius:10, padding:'10px 12px',
                  marginTop:12, fontSize:'0.875rem', color:'#475569' }}>
                  <strong>Reason:</strong> {visit.reasonForVisit}
                </div>
              )}
              {visit.hwInstructions && (
                <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0', borderRadius:10,
                  padding:'10px 12px', marginTop:10, fontSize:'0.875rem', color:'#166534' }}>
                  <strong>Your instructions:</strong> {visit.hwInstructions}
                </div>
              )}
              {/* Action buttons */}
              <div style={{ display:'flex', gap:8, marginTop:14, flexWrap:'wrap' }}>
                {visit.status === 'CONFIRMED' && (
                  <ActionBtn icon={<Truck size={13}/>} label="En Route" onClick={() => onAction('enRoute', visit)} green />
                )}
                {visit.status === 'EN_ROUTE' && (
                  <ActionBtn icon={<Navigation size={13}/>} label="Arrived" onClick={() => onAction('arrived', visit)} green />
                )}
                {['ARRIVED','CONFIRMED'].includes(visit.status) && (
                  <ActionBtn icon={<Play size={13}/>} label="Start" onClick={() => onAction('start', visit)} primary />
                )}
                {visit.status === 'IN_PROGRESS' && (
                  <ActionBtn icon={<Flag size={13}/>} label="Complete" onClick={() => onAction('complete', visit)} green />
                )}
                {['CONFIRMED','EN_ROUTE','ARRIVED'].includes(visit.status) && (
                  <ActionBtn icon={<User size={13}/>} label="Not Available" onClick={() => onAction('notAvailable', visit)} outline />
                )}
                <ActionBtn icon={<User size={13}/>} label="View Patient" onClick={() => onViewPatient(visit.patientId)} outline />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const ActionBtn = ({ icon, label, onClick, primary, green, outline, danger }) => {
  const bg = primary ? 'linear-gradient(135deg,#16a34a,#22c55e)'
    : green ? '#f0fdf4' : outline ? '#fff' : danger ? '#fef2f2' : '#f1f5f9';
  const color = primary ? '#fff' : green ? '#16a34a' : outline ? '#475569' : danger ? '#dc2626' : '#475569';
  const border = green ? '1.5px solid #86efac' : outline ? '1.5px solid #e2e8f0'
    : danger ? '1.5px solid #fca5a5' : 'none';
  return (
    <button onClick={onClick}
      style={{ display:'flex', alignItems:'center', gap:5, padding:'8px 14px', borderRadius:9,
        border, background:bg, color, fontWeight:600, fontSize:'0.8rem', cursor:'pointer' }}>
      {icon} {label}
    </button>
  );
};

// ── Mini calendar strip ───────────────────────────────────────────────────────
const DateStrip = ({ selectedISO, onSelect, weekVisitCounts }) => {
  const selected = new Date(selectedISO + 'T00:00:00');
  const monday   = new Date(selected);
  const day      = monday.getDay();
  monday.setDate(monday.getDate() - (day === 0 ? 6 : day - 1));
  const days     = Array.from({ length:7 }, (_, i) => {
    const d = new Date(monday); d.setDate(monday.getDate() + i); return d;
  });

  return (
    <div style={{ display:'flex', gap:6, marginBottom:24, overflowX:'auto', paddingBottom:4 }}>
      {days.map((d, i) => {
        const iso     = toISO(d);
        const isToday = iso === toISO(new Date());
        const isSel   = iso === selectedISO;
        const count   = weekVisitCounts[iso] || 0;
        return (
          <button key={i} onClick={() => onSelect(iso)}
            style={{ display:'flex', flexDirection:'column', alignItems:'center', padding:'10px 14px',
              borderRadius:12, border: isSel ? '2px solid #16a34a' : isToday ? '2px solid #16a34a40' : '1.5px solid #e2e8f0',
              background: isSel ? '#f0fdf4' : isToday ? '#f8fff8' : '#fff',
              cursor:'pointer', minWidth:58, flexShrink:0 }}>
            <span style={{ fontSize:'0.7rem', fontWeight:600, color:'#94a3b8', textTransform:'uppercase' }}>
              {DAYS[d.getDay()]}
            </span>
            <span style={{ fontSize:'1.15rem', fontWeight:800,
              color: isSel ? '#16a34a' : isToday ? '#16a34a' : '#0f172a', marginTop:2 }}>
              {d.getDate()}
            </span>
            {count > 0 && (
              <span style={{ background: isSel ? '#16a34a' : '#e8f0fe', color: isSel ? '#fff' : '#0057a0',
                borderRadius:20, fontSize:'0.7rem', fontWeight:700, padding:'1px 6px', marginTop:3 }}>
                {count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
};

// ── Main Page ─────────────────────────────────────────────────────────────────
const HWDailyPlanner = () => {
  const navigate  = useNavigate();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');

  const [selectedDate, setSelectedDate] = useState(toISO(new Date()));
  const [dayVisits, setDayVisits]       = useState([]);
  const [upcoming, setUpcoming]         = useState([]);
  const [weekCounts, setWeekCounts]     = useState({});
  const [loading, setLoading]           = useState(true);
  const [tab, setTab]                   = useState('today');
  const [patientNames, setPatientNames] = useState({});

  const resolveNames = useCallback(async (list) => {
    try {
      const r = await api.get('/health-worker/patients');
      const names = {};
      (r.data?.data || []).forEach(p => { names[p.id] = p.fullName || 'Patient'; });
      setPatientNames(names);
    } catch { /* ignore */ }
  }, []);

  const loadDay = useCallback(async (dateISO) => {
    setLoading(true);
    try {
      const r = await getHwDaySchedule(dateISO);
      const list = r.data || [];
      await resolveNames(list);
      setDayVisits(list);
      // Update week count for this date
      setWeekCounts(wc => ({ ...wc, [dateISO]: list.length }));
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [resolveNames]);

  const loadUpcoming = useCallback(async () => {
    try {
      const r = await getHwUpcomingVisits();
      const list = r.data || [];
      await resolveNames(list);
      setUpcoming(list);
    } catch (e) { console.error(e); }
  }, [resolveNames]);

  useEffect(() => {
    if (tab === 'today') loadDay(selectedDate);
    else loadUpcoming();
  }, [tab, selectedDate, loadDay, loadUpcoming]);

  const withNames = (list) => list.map(v => ({
    ...v, _patientName: patientNames[v.patientId] || 'Patient',
  }));

  const sorted = withNames([...dayVisits]).sort((a, b) => {
    if (!a.scheduledTime) return 1;
    if (!b.scheduledTime) return -1;
    return a.scheduledTime.localeCompare(b.scheduledTime);
  });

  const doAction = async (action, visit) => {
    const fn = { enRoute: markEnRoute, arrived: markArrived, start: startVisit,
                 notAvailable: markPatientNotAvailable }[action];
    if (!fn) return;
    try { await fn(visit.id); loadDay(selectedDate); loadUpcoming(); }
    catch (e) { alert(e.response?.data?.message || 'Action failed'); }
  };

  const doComplete = async (action, visit) => {
    try { await completeVisit(visit.id, ''); loadDay(selectedDate); loadUpcoming(); }
    catch (e) { alert(e.response?.data?.message || 'Failed'); }
  };

  const navDay = (dir) => {
    const d = new Date(selectedDate + 'T00:00:00');
    d.setDate(d.getDate() + dir);
    setSelectedDate(toISO(d));
  };

  const tabSt = (t) => ({
    padding:'10px 22px', borderRadius:10, border:'none', cursor:'pointer',
    fontWeight:600, fontSize:'0.88rem', display:'flex', alignItems:'center', gap:6,
    background: tab===t ? '#16a34a' : 'transparent',
    color: tab===t ? '#fff' : '#64748b', transition:'all 0.2s',
  });

  const todayISO = toISO(new Date());

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth:900, margin:'0 auto', padding:'32px 24px' }}>
        <div style={{ marginBottom:24 }}>
          <h1 style={{ margin:'0 0 6px', color:'#1a1a2e', fontSize:'2rem', fontWeight:800 }}>
            Daily Visit Planner
          </h1>
          <p style={{ margin:0, color:'#64748b' }}>
            Your field visit schedule, ordered chronologically.
          </p>
        </div>

        <div style={{ display:'flex', gap:4, background:'#f1f5f9', borderRadius:12, padding:4,
          marginBottom:24, width:'fit-content' }}>
          <button style={tabSt('today')} onClick={() => setTab('today')}>
            <Calendar size={14}/> Daily View
          </button>
          <button style={tabSt('upcoming')} onClick={() => setTab('upcoming')}>
            <Clock size={14}/> Upcoming
            {upcoming.length > 0 && (
              <span style={{ background:tab==='upcoming'?'#ffffff30':'#16a34a20',
                color:tab==='upcoming'?'#fff':'#16a34a', borderRadius:20,
                padding:'1px 7px', fontSize:'0.75rem', fontWeight:700 }}>
                {upcoming.length}
              </span>
            )}
          </button>
        </div>

        {tab === 'today' && (
          <>
            {/* Date navigation */}
            <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:16 }}>
              <button onClick={() => navDay(-1)}
                style={{ padding:'8px 12px', borderRadius:10, border:'1.5px solid #e2e8f0',
                  background:'#fff', cursor:'pointer', display:'flex', alignItems:'center',
                  color:'#475569', fontWeight:600 }}>
                <ChevronLeft size={16}/>
              </button>
              <div style={{ flex:1, textAlign:'center' }}>
                <div style={{ fontWeight:700, color:'#0f172a', fontSize:'1.05rem' }}>
                  {selectedDate === todayISO ? '📅 Today — ' : ''}
                  {fmtDay(selectedDate)}
                </div>
              </div>
              <button onClick={() => navDay(1)}
                style={{ padding:'8px 12px', borderRadius:10, border:'1.5px solid #e2e8f0',
                  background:'#fff', cursor:'pointer', display:'flex', alignItems:'center',
                  color:'#475569', fontWeight:600 }}>
                <ChevronRight size={16}/>
              </button>
              {selectedDate !== todayISO && (
                <button onClick={() => setSelectedDate(todayISO)}
                  style={{ padding:'8px 16px', borderRadius:10, border:'none',
                    background:'linear-gradient(135deg,#16a34a,#22c55e)', color:'#fff',
                    fontWeight:600, cursor:'pointer', fontSize:'0.82rem' }}>
                  Today
                </button>
              )}
            </div>

            {/* 7-day strip */}
            <DateStrip selectedISO={selectedDate} onSelect={setSelectedDate} weekVisitCounts={weekCounts} />

            {/* Visits for selected day */}
            {loading ? (
              <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                {[1,2,3].map(i => <div key={i} style={{ height:80, borderRadius:14, background:'#f0f0f0' }}/>)}
              </div>
            ) : sorted.length === 0 ? (
              <div style={{ textAlign:'center', padding:'50px 20px', background:'#fff',
                borderRadius:16, boxShadow:'0 2px 8px rgba(0,0,0,0.05)' }}>
                <Calendar size={44} color="#c5d5e8" style={{ marginBottom:14 }}/>
                <h3 style={{ color:'#64748b', margin:'0 0 6px' }}>No visits scheduled</h3>
                <p style={{ color:'#94a3b8', fontSize:'0.875rem' }}>
                  Select a different date or check the Visit Requests page.
                </p>
              </div>
            ) : (
              <>
                <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:14 }}>
                  <div style={{ height:2, flex:1, background:'#e2e8f0', borderRadius:2 }}/>
                  <span style={{ color:'#64748b', fontSize:'0.82rem', fontWeight:600 }}>
                    {sorted.length} visit{sorted.length>1?'s':''} · ordered by time
                  </span>
                  <div style={{ height:2, flex:1, background:'#e2e8f0', borderRadius:2 }}/>
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
                  {sorted.map((v, i) => (
                    <PlannerCard key={v.id} visit={v} idx={i}
                      onAction={(action, visit) =>
                        action === 'complete' ? doComplete(action, visit) : doAction(action, visit)}
                      onViewPatient={id => navigate(`/health-worker/patient/${id}`)} />
                  ))}
                </div>
              </>
            )}
          </>
        )}

        {tab === 'upcoming' && (
          withNames(upcoming).length === 0 ? (
            <div style={{ textAlign:'center', padding:'50px 20px', background:'#fff',
              borderRadius:16, boxShadow:'0 2px 8px rgba(0,0,0,0.05)' }}>
              <Clock size={44} color="#c5d5e8" style={{ marginBottom:14 }}/>
              <h3 style={{ color:'#64748b', margin:'0 0 6px' }}>No upcoming visits</h3>
              <p style={{ color:'#94a3b8', fontSize:'0.875rem' }}>
                Confirmed visits from today will appear here.
              </p>
            </div>
          ) : (
            <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
              {withNames(upcoming).map((v, i) => (
                <PlannerCard key={v.id} visit={v} idx={i}
                  onAction={(action, visit) =>
                    action === 'complete' ? doComplete(action, visit) : doAction(action, visit)}
                  onViewPatient={id => navigate(`/health-worker/patient/${id}`)} />
              ))}
            </div>
          )
        )}
      </div>
    </DashboardLayout>
  );
};

export default HWDailyPlanner;
