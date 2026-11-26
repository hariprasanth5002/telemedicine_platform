import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Home,
  Users,
  UserPlus,
  Activity,
  Calendar,
  Clock,
  Search,
  X,
  CheckCircle,
  Navigation,
  ChevronRight,
  FileText,
  WifiOff,
  RefreshCw,
  ExternalLink,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layout/DashboardLayout';
import {
  registerPatientByHealthWorker,
  getHwVisitRequests,
  getUnassignedVisitRequests,
  getHwDaySchedule,
} from '../../services/healthWorkerService';
import {
  registerPatientOffline,
  getOfflinePatients,
  cacheServerPatients,
} from '../../offline/patientOfflineService';
import useConnectivity from '../../hooks/useConnectivity';
import api from '../../services/api';

const HealthWorkerDashboard = () => {
  const [requests, setRequests] = useState([]);
  const [todayVisits, setTodayVisits] = useState([]);
  const [patients, setPatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRegModal, setShowRegModal] = useState(false);
  const [showPatientListModal, setShowPatientListModal] = useState(false);
  const [patientSearch, setPatientSearch] = useState('');

  const { isOnline, isOffline, syncNow, isSyncing } = useConnectivity();
  const localUser = JSON.parse(localStorage.getItem('user') || '{}');
  const navigate = useNavigate();

  // Registration Form
  const [regForm, setRegForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    gender: 'Male',
    dateOfBirth: '',
    address: '',
    bloodGroup: '',
    password: 'Patient@123',
    // Basic vitals
    height: '',
    weight: '',
    bloodPressure: '',
    pulse: '',
    temperature: '',
    oxygenSaturation: '',
    sugar: '',
  });
  const [regStatus, setRegStatus] = useState('');
  const [regStatusType, setRegStatusType] = useState('info'); // 'success' | 'offline' | 'error'
  const [registeredPatientCard, setRegisteredPatientCard] = useState(null);
  const [copiedId, setCopiedId] = useState(false);

  const fetchingRef = React.useRef(false);

  useEffect(() => {
    fetchData();

    let debounceTimer = null;
    const handleSyncComplete = () => {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        fetchData();
      }, 300);
    };
    window.addEventListener('telemed_sync_completed', handleSyncComplete);
    return () => {
      clearTimeout(debounceTimer);
      window.removeEventListener('telemed_sync_completed', handleSyncComplete);
    };
  }, []);

  const fetchData = async () => {
    if (fetchingRef.current) return;
    fetchingRef.current = true;
    setLoading(true);

    try {
      // 1. Load locally cached/offline patients first (instant, no network)
      const offlineList = await getOfflinePatients();

      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      let serverPatients = [];
      try {
        const [aRes, uRes, dayRes, pRes] = await Promise.allSettled([
          getHwVisitRequests(),
          getUnassignedVisitRequests(),
          getHwDaySchedule(todayStr),
          api.get('/health-worker/patients'),
        ]);

        const aList = aRes.status === 'fulfilled' ? (aRes.value?.data || []) : [];
        const uList = uRes.status === 'fulfilled' ? (uRes.value?.data || []) : [];

        const requestMap = new Map();
        [...uList, ...aList].forEach(item => {
          if (item && item.id) requestMap.set(item.id, item);
        });
        setRequests(Array.from(requestMap.values()));

        if (dayRes.status === 'fulfilled') setTodayVisits(dayRes.value?.data || []);
        if (pRes.status === 'fulfilled') {
          serverPatients = pRes.value?.data?.data || [];
          await cacheServerPatients(serverPatients);
        }
      } catch (networkErr) {
        console.warn('[HWDashboard] Network unavailable, using cached data.');
      }

      // 2. Deterministic Deduplication: Never render local + server copies as two patients
      const mergedMap = new Map();
      const phoneIndex = new Map();
      const emailIndex = new Map();

      // Process server patients first (authoritative source)
      serverPatients.forEach(sp => {
        const sId = sp.id;
        const pId = sp.patientId;
        const canonicalKey = pId || sId;
        const item = {
          ...sp,
          patientId: pId,
          localPatientId: pId,
          serverPatientId: sId,
          mongoId: sId,
          displayId: pId,
          syncStatus: 'SYNCED',
        };
        mergedMap.set(canonicalKey, item);
        if (sp.mobile) phoneIndex.set(sp.mobile, canonicalKey);
        if (sp.email) emailIndex.set(sp.email, canonicalKey);
      });

      // Process offline/cached patients
      offlineList.forEach(lp => {
        const pId = lp.patientId;
        const sId = lp.serverPatientId;
        const localId = lp.localPatientId;

        // Check if matching server patient already exists
        let matchKey = null;
        if (pId && mergedMap.has(pId)) matchKey = pId;
        else if (sId && mergedMap.has(sId)) matchKey = sId;
        else if (lp.mobile && phoneIndex.has(lp.mobile)) matchKey = phoneIndex.get(lp.mobile);
        else if (lp.email && emailIndex.has(lp.email)) matchKey = emailIndex.get(lp.email);

        if (matchKey) {
          // Patient already present in server list — update in place
          const existing = mergedMap.get(matchKey);
          if (lp.syncStatus === 'SYNC_PENDING') {
            mergedMap.set(matchKey, {
              ...existing,
              ...lp,
              patientId: existing.patientId || lp.patientId,
              serverPatientId: existing.serverPatientId || lp.serverPatientId,
              displayId: existing.patientId || lp.patientId || localId,
            });
          }
        } else {
          // Pending offline patient not yet synchronized
          const key = localId || pId;
          mergedMap.set(key, {
            ...lp,
            displayId: lp.patientId || localId,
            syncStatus: lp.syncStatus || 'SYNC_PENDING',
          });
        }
      });

      setPatients(Array.from(mergedMap.values()));
    } catch (e) {
      console.error('[HWDashboard] Error loading dashboard data:', e);
    } finally {
      fetchingRef.current = false;
      setLoading(false);
    }
  };

  const emptyForm = {
    fullName: '', email: '', mobile: '', gender: 'Male',
    dateOfBirth: '', address: '', bloodGroup: '', password: 'Patient@123',
    height: '', weight: '', bloodPressure: '', pulse: '', temperature: '', oxygenSaturation: '', sugar: ''
  };

  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    setRegStatus('');

    // OFFLINE PATH: save immediately to IndexedDB with permanent patientId, update UI without waiting for network
    if (isOffline) {
      try {
        const res = await registerPatientOffline(regForm);
        setRegisteredPatientCard({
          fullName: res.patient.fullName,
          patientId: res.patientId,
          mobile: res.patient.mobile,
          isOffline: true,
        });
        setRegStatusType('offline');
        setRegStatus(`Patient Registered Offline! Permanent Patient ID: ${res.patientId} (Status: Saved Offline — Pending Synchronization)`);
        setRegForm(emptyForm);
        setShowRegModal(false);
        // Immediately prepend to patient list with permanent patientId
        setPatients(prev => [res.patient, ...prev]);
      } catch (err) {
        setRegStatusType('error');
        setRegStatus('Failed to save patient locally: ' + err.message);
      }
      return;
    }

    // ONLINE PATH: try server, fall back to offline on connection failure
    try {
      const res = await registerPatientByHealthWorker(regForm);
      if (res.success) {
        const pId = res.data?.patientId || res.patientId || 'Assigned';
        setRegisteredPatientCard({
          fullName: regForm.fullName,
          patientId: pId,
          mobile: regForm.mobile,
          isOffline: false,
        });
        setRegStatusType('success');
        setRegStatus(`Patient Registered Successfully! Permanent Patient ID: ${pId}`);
        setRegForm(emptyForm);
        setShowRegModal(false);
        fetchData(); // Refresh list with server-assigned PAT-XXXXXXXX
      } else {
        // Validation error from server (e.g. email or mobile already registered)
        setRegStatusType('error');
        setRegStatus(res.message || 'Registration failed on server.');
      }
    } catch (err) {
      // Network or connection error — fall back to offline storage with permanent patientId
      console.warn('[HWDashboard] Network error during online registration, saving offline:', err.message);
      try {
        const offRes = await registerPatientOffline(regForm);
        setRegisteredPatientCard({
          fullName: offRes.patient.fullName,
          patientId: offRes.patientId,
          mobile: offRes.patient.mobile,
          isOffline: true,
        });
        setRegStatusType('offline');
        setRegStatus(`Patient Registered Offline! Permanent Patient ID: ${offRes.patientId} (Status: Saved Offline — Pending Synchronization)`);
        setRegForm(emptyForm);
        setShowRegModal(false);
        setPatients(prev => [offRes.patient, ...prev]);
      } catch (offlineErr) {
        setRegStatusType('error');
        setRegStatus('Registration failed: ' + (err.response?.data?.message || err.message));
      }
    }
  };


  const pendingRequests = requests.filter(r => r.status === 'REQUESTED');
  const confirmedVisits = requests.filter(r => r.status === 'CONFIRMED');

  const filteredPatients = patients.filter(p => {
    const term = patientSearch.toLowerCase();
    return (
      (p.fullName && p.fullName.toLowerCase().includes(term)) ||
      (p.mobile && p.mobile.includes(term)) ||
      (p.email && p.email.toLowerCase().includes(term)) ||
      (p.localPatientId && p.localPatientId.toLowerCase().includes(term)) ||
      (p.patientId && p.patientId.toLowerCase().includes(term))
    );
  });

  return (
    <DashboardLayout user={localUser}>
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 28, flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ margin: '0 0 6px', color: '#1a1a2e', fontSize: '2rem', fontWeight: 800 }}>Health Worker Field Dashboard</h1>
            <p style={{ margin: 0, color: '#64748b' }}>Daily visit planning, home visit scheduling, and offline patient registration.</p>
          </div>
          <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
            <button
              onClick={() => setShowRegModal(true)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 20px',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #0057a0, #00b4d8)',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
                boxShadow: '0 4px 12px rgba(0,87,160,0.25)',
              }}
            >
              <UserPlus size={16} /> Register Patient
            </button>
            <button
              onClick={() => navigate('/health-worker/daily-planner')}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '11px 20px',
                borderRadius: 12,
                border: 'none',
                background: 'linear-gradient(135deg, #16a34a, #22c55e)',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <Calendar size={16} /> Daily Visit Planner
            </button>
          </div>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 16, marginBottom: 28 }}>
          <StatCard icon={Clock} label="Pending Requests" value={pendingRequests.length} color="#d97706" onClick={() => navigate('/health-worker/visit-requests')} />
          <StatCard icon={Calendar} label="Today's Visits" value={todayVisits.length} color="#0057a0" onClick={() => navigate('/health-worker/daily-planner')} />
          <StatCard icon={CheckCircle} label="Confirmed Visits" value={confirmedVisits.length} color="#16a34a" onClick={() => navigate('/health-worker/visit-requests')} />
          <StatCard
            icon={Users}
            label="Registered Patients"
            value={patients.length}
            color="#9333ea"
            onClick={() => setShowPatientListModal(true)}
            subtitle="Click to view & manage patients"
          />
        </div>

        {/* Quick Nav Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 28 }}>
          <div
            onClick={() => navigate('/health-worker/visit-requests')}
            style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>Visit Requests Manager</div>
              <div style={{ fontSize: '0.88rem', color: '#64748b' }}>Review patient requests, assign dates and times, send schedule confirmations.</div>
            </div>
            <ChevronRight size={24} color="#0057a0" />
          </div>

          <div
            onClick={() => navigate('/health-worker/daily-planner')}
            style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <div>
              <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0f172a', marginBottom: 4 }}>Daily Visit Planner</div>
              <div style={{ fontSize: '0.88rem', color: '#64748b' }}>Order visits chronologically for daily route execution (EN_ROUTE to COMPLETED).</div>
            </div>
            <ChevronRight size={24} color="#16a34a" />
          </div>
        </div>

        {/* Newly Registered Patient Success Card Banner */}
        {registeredPatientCard && (
          <div style={{
            background: '#f0fdf4',
            border: '2px solid #86efac',
            borderRadius: 16,
            padding: '20px 24px',
            marginBottom: 24,
            boxShadow: '0 4px 16px rgba(22,163,74,0.1)',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: '1.25rem' }}>🎉</span>
                  <h3 style={{ margin: 0, color: '#15803d', fontSize: '1.15rem', fontWeight: 800 }}>
                    {registeredPatientCard.isOffline ? 'Patient Registered Offline' : 'Patient Registered Successfully'}
                  </h3>
                </div>
                <p style={{ margin: '4px 0 0', color: '#166534', fontSize: '0.85rem' }}>
                  {registeredPatientCard.isOffline
                    ? 'Patient record saved locally in IndexedDB. Will synchronize automatically with backend when online.'
                    : 'Patient record created and synchronized with the central database.'}
                </p>
              </div>
              <button
                onClick={() => setRegisteredPatientCard(null)}
                style={{ background: 'none', border: 'none', color: '#166534', cursor: 'pointer', fontSize: '1.2rem', fontWeight: 'bold' }}
              >
                ✕
              </button>
            </div>

            <div style={{
              marginTop: 16,
              background: '#fff',
              borderRadius: 12,
              border: '1px solid #bbf7d0',
              padding: '16px 20px',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: 16,
            }}>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Patient Name</div>
                <div style={{ fontSize: '1.05rem', fontWeight: 700, color: '#0f172a', marginTop: 2 }}>{registeredPatientCard.fullName}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Permanent Patient ID</div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 2 }}>
                  <code style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0057a0', letterSpacing: '0.5px' }}>
                    {registeredPatientCard.patientId}
                  </code>
                  <button
                    onClick={() => {
                      navigator.clipboard.writeText(registeredPatientCard.patientId);
                      setCopiedId(true);
                      setTimeout(() => setCopiedId(false), 2000);
                    }}
                    style={{
                      padding: '4px 10px',
                      borderRadius: 6,
                      border: '1px solid #cbd5e1',
                      background: copiedId ? '#dcfce7' : '#f8fafc',
                      color: copiedId ? '#15803d' : '#334155',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedId ? '✓ Copied!' : '📋 Copy'}
                  </button>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Login Credentials</div>
                <div style={{ fontSize: '0.85rem', color: '#334155', marginTop: 2 }}>
                  ID: <strong>{registeredPatientCard.patientId}</strong> | Pass: <code>Patient@123</code>
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Status</div>
                <div style={{ marginTop: 2 }}>
                  <span style={{
                    padding: '3px 10px',
                    borderRadius: 12,
                    background: registeredPatientCard.isOffline ? '#fef3c7' : '#f0fdf4',
                    color: registeredPatientCard.isOffline ? '#b45309' : '#16a34a',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                  }}>
                    {registeredPatientCard.isOffline ? 'Offline — Pending Sync' : 'Synced'}
                  </span>
                </div>
              </div>
            </div>

            <div style={{ marginTop: 12, display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
              <button
                onClick={() => {
                  const text = `Telemedicine Patient Card\nName: ${registeredPatientCard.fullName}\nPatient ID: ${registeredPatientCard.patientId}\nLogin: Use Patient ID + Password (Patient@123)\nStatus: ${registeredPatientCard.isOffline ? 'Pending Sync' : 'Active'}`;
                  if (navigator.share) {
                    navigator.share({ title: 'Patient Registration Card', text }).catch(() => {});
                  } else {
                    navigator.clipboard.writeText(text);
                    alert('Patient summary copied to clipboard for sharing!');
                  }
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: '1px solid #16a34a',
                  background: '#fff',
                  color: '#16a34a',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                📤 Share Patient Card
              </button>
              <button
                onClick={() => {
                  const p = registeredPatientCard;
                  const status = p.isOffline ? 'Offline — Pending Sync' : 'Synced';
                  const printWin = window.open('', '_blank', 'width=520,height=400');
                  printWin.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Patient Card — ${p.fullName}</title>
  <style>
    @page { size: A5 landscape; margin: 12mm; }
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Segoe UI', Arial, sans-serif; }
    body { background: #f0fdf4; display: flex; align-items: center; justify-content: center; min-height: 100vh; }
    .card {
      background: #fff;
      border: 2px solid #86efac;
      border-radius: 16px;
      padding: 24px 28px;
      max-width: 460px;
      width: 100%;
      box-shadow: 0 4px 16px rgba(22,163,74,0.15);
    }
    .header { display: flex; align-items: center; gap: 10px; margin-bottom: 18px; border-bottom: 1px solid #dcfce7; padding-bottom: 12px; }
    .header .logo { font-weight: 900; font-size: 1.1rem; color: #16a34a; letter-spacing: -0.5px; }
    .header .badge { margin-left: auto; background: #dcfce7; color: #15803d; border-radius: 20px; padding: 3px 12px; font-size: 0.78rem; font-weight: 700; }
    .title { font-size: 1.15rem; font-weight: 800; color: #15803d; margin-bottom: 4px; }
    .subtitle { font-size: 0.8rem; color: #64748b; margin-bottom: 18px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
    .field-label { font-size: 0.68rem; font-weight: 700; text-transform: uppercase; color: #94a3b8; letter-spacing: 0.5px; margin-bottom: 3px; }
    .field-value { font-size: 0.95rem; font-weight: 700; color: #0f172a; }
    .patient-id { font-size: 1.1rem; font-weight: 900; color: #0057a0; letter-spacing: 0.5px; font-family: 'Courier New', monospace; }
    .status-badge { display: inline-block; padding: 3px 10px; border-radius: 12px; background: ${p.isOffline ? '#fef3c7' : '#f0fdf4'}; color: ${p.isOffline ? '#b45309' : '#16a34a'}; font-size: 0.78rem; font-weight: 700; }
    .credentials { grid-column: span 2; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 14px; }
    .credentials .field-value { font-size: 0.85rem; font-weight: 600; color: #334155; }
    .footer { margin-top: 16px; padding-top: 12px; border-top: 1px solid #dcfce7; font-size: 0.72rem; color: #94a3b8; text-align: center; }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <span class="logo">🏥 TeleMed</span>
      <span class="badge">Patient Card</span>
    </div>
    <div class="title">🎉 Patient Registered Successfully</div>
    <div class="subtitle">Official patient registration card — keep this record safe.</div>
    <div class="grid">
      <div>
        <div class="field-label">Patient Name</div>
        <div class="field-value">${p.fullName}</div>
      </div>
      <div>
        <div class="field-label">Status</div>
        <div><span class="status-badge">${status}</span></div>
      </div>
      <div>
        <div class="field-label">Permanent Patient ID</div>
        <div class="patient-id">${p.patientId}</div>
      </div>
      <div>
        <div class="field-label">Date Registered</div>
        <div class="field-value">${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
      </div>
      <div class="credentials">
        <div class="field-label">Login Credentials</div>
        <div class="field-value">ID: <strong>${p.patientId}</strong> &nbsp;|&nbsp; Password: <code>Patient@123</code></div>
      </div>
    </div>
    <div class="footer">Generated by TeleMed Health Worker Portal &nbsp;·&nbsp; ${new Date().toLocaleString('en-IN')}</div>
  </div>
</body>
</html>`);
                  printWin.document.close();
                  printWin.focus();
                  setTimeout(() => { printWin.print(); printWin.close(); }, 400);
                }}
                style={{
                  padding: '8px 14px',
                  borderRadius: 8,
                  border: 'none',
                  background: '#16a34a',
                  color: '#fff',
                  fontWeight: 600,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                }}
              >
                🖨️ Print Card
              </button>
            </div>
          </div>
        )}

        {/* Registered Patients List Card */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0', marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
            <div>
              <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.25rem' }}>
                Patient Registry {filteredPatients.length > 0 && `(${filteredPatients.length})`}
              </h2>
              <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: '0.85rem' }}>
                Offline & online registered patients with local synchronization status.
              </p>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                type="text"
                placeholder="Search patients…"
                value={patientSearch}
                onChange={e => setPatientSearch(e.target.value)}
                style={{
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: '0.85rem',
                  outline: 'none',
                }}
              />
            </div>
          </div>

          {loading ? (
            <p style={{ color: '#64748b' }}>Loading patients...</p>
          ) : filteredPatients.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '32px 16px', color: '#94a3b8' }}>
              <Users size={40} color="#cbd5e1" style={{ marginBottom: 8 }} />
              <p>No patients found. Click "Register Patient" to add a new record.</p>
            </div>
          ) : (
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))',
              gap: 12,
              maxHeight: '340px',
              overflowY: 'auto',
              paddingRight: '6px',
            }}>
              {filteredPatients.map(p => {
                const isLocalPending = p.syncStatus === 'PENDING' || p.syncStatus === 'SYNC_PENDING' || p.syncStatus === 'SYNCING';
                const isSyncFailed = p.syncStatus === 'FAILED';
                const displayId = p.patientId || p.displayId || 'N/A';
                
                return (
                  <div
                    key={p.patientId || p.localId || p.localPatientId}
                    onClick={() => {
                      const navId = p.patientId || p.serverPatientId || p.localId;
                      navigate(`/health-worker/patient/${navId}`);
                    }}
                    style={{
                      padding: '16px',
                      borderRadius: 12,
                      border: '1px solid #f1f5f9',
                      background: '#f8fafc',
                      cursor: 'pointer',
                      transition: 'transform 0.15s, box-shadow 0.15s',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                      <div style={{ fontWeight: 700, color: '#1e293b', fontSize: '0.95rem' }}>{p.fullName}</div>
                      {isSyncFailed ? (
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: 12,
                          background: '#fef2f2',
                          color: '#dc2626',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}>
                          Sync Failed — Will Retry
                        </span>
                      ) : isLocalPending ? (
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: 12,
                          background: '#fef3c7',
                          color: '#b45309',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}>
                          Saved Offline — Pending Synchronization
                        </span>
                      ) : (
                        <span style={{
                          padding: '3px 8px',
                          borderRadius: 12,
                          background: '#f0fdf4',
                          color: '#16a34a',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                        }}>
                          Synced
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.82rem', color: '#64748b' }}>
                      <span>Patient ID: <code style={{ color: '#0057a0', fontWeight: 600 }}>{displayId}</code></span>
                      {p.mobile && <span> • 📞 {p.mobile}</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Today's Schedule Overview */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h2 style={{ margin: 0, color: '#0f172a', fontSize: '1.25rem' }}>Today's Planned Visits</h2>
            <button onClick={() => navigate('/health-worker/daily-planner')} style={{ border: 'none', background: 'none', color: '#0057a0', fontWeight: 700, cursor: 'pointer', fontSize: '0.9rem' }}>View Full Planner →</button>
          </div>

          {loading ? (
            <p style={{ color: '#64748b' }}>Loading today's visits...</p>
          ) : todayVisits.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '40px 20px', color: '#94a3b8' }}>
              <Home size={48} color="#cbd5e1" style={{ marginBottom: 12 }} />
              <p>No visits scheduled for today. Check visit requests to schedule slots.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {todayVisits.map(v => (
                <div key={v.id} style={{ padding: '16px 20px', borderRadius: 12, border: '1px solid #f1f5f9', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontWeight: 700, color: '#1e293b' }}>{v.scheduledTime} • {v.visitType?.replace(/_/g, ' ')}</div>
                    <div style={{ fontSize: '0.85rem', color: '#64748b', marginTop: 4 }}>
                      Address: {v.patientAddress} | Reason: {v.reasonForVisit}
                    </div>
                  </div>
                  <span style={{ padding: '4px 12px', borderRadius: 20, background: '#f0fdf4', color: '#16a34a', fontSize: '0.8rem', fontWeight: 700 }}>
                    {v.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Register Patient Modal */}
        <AnimatePresence>
          {showRegModal && (
            <div style={overlayStyle}>
              <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }} style={{ ...modalStyle, maxWidth: 580, maxHeight: '90vh', overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                  <div>
                    <h2 style={{ margin: '0 0 4px', fontSize: '1.3rem' }}>Register New Patient</h2>
                    <span style={{ fontSize: '0.78rem', color: isOffline ? '#d97706' : '#16a34a', fontWeight: 600 }}>
                      {isOffline ? '⚡ Offline Mode — Local registration enabled' : '🟢 Online Mode'}
                    </span>
                  </div>
                  <button onClick={() => setShowRegModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}><X size={20} /></button>
                </div>

                {regStatus && (
                  <div style={{
                    padding: 12,
                    borderRadius: 8,
                    marginBottom: 16,
                    fontSize: '0.85rem',
                    fontWeight: 600,
                    background: regStatusType === 'success' ? '#f0fdf4' : regStatusType === 'offline' ? '#fffbeb' : '#fef2f2',
                    border: `1px solid ${regStatusType === 'success' ? '#bbf7d0' : regStatusType === 'offline' ? '#fde68a' : '#fca5a5'}`,
                    color: regStatusType === 'success' ? '#16a34a' : regStatusType === 'offline' ? '#b45309' : '#dc2626',
                  }}>
                    {regStatus}
                  </div>
                )}

                <form onSubmit={handleRegisterPatient} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div>
                    <label style={labelStyle}>Full Name *</label>
                    <input required value={regForm.fullName} onChange={e => setRegForm({ ...regForm, fullName: e.target.value })} style={inputStyle} placeholder="Patient Full Name" />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={labelStyle}>Email Address</label>
                      <input type="email" value={regForm.email} onChange={e => setRegForm({ ...regForm, email: e.target.value })} style={inputStyle} placeholder="patient@example.com (optional)" />
                    </div>
                    <div>
                      <label style={labelStyle}>Mobile Number *</label>
                      <input required value={regForm.mobile} onChange={e => setRegForm({ ...regForm, mobile: e.target.value })} style={inputStyle} placeholder="10 digit mobile" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={labelStyle}>Gender</label>
                      <select value={regForm.gender} onChange={e => setRegForm({ ...regForm, gender: e.target.value })} style={inputStyle}>
                        <option value="Male">Male</option>
                        <option value="Female">Female</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Date of Birth</label>
                      <input type="date" value={regForm.dateOfBirth} onChange={e => setRegForm({ ...regForm, dateOfBirth: e.target.value })} style={inputStyle} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    <div>
                      <label style={labelStyle}>Blood Group</label>
                      <select value={regForm.bloodGroup} onChange={e => setRegForm({ ...regForm, bloodGroup: e.target.value })} style={inputStyle}>
                        <option value="">Select blood group</option>
                        <option value="A+">A+</option>
                        <option value="A-">A-</option>
                        <option value="B+">B+</option>
                        <option value="B-">B-</option>
                        <option value="O+">O+</option>
                        <option value="O-">O-</option>
                        <option value="AB+">AB+</option>
                        <option value="AB-">AB-</option>
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Address</label>
                      <input value={regForm.address} onChange={e => setRegForm({ ...regForm, address: e.target.value })} style={inputStyle} placeholder="Village / Street" />
                    </div>
                  </div>

                  {/* Initial Basic Vitals */}
                  <div style={{ marginTop: 4, padding: 12, background: '#f8fafc', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 8 }}>Initial Vitals (Optional)</div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.72rem' }}>BP (e.g. 120/80)</label>
                        <input value={regForm.bloodPressure} onChange={e => setRegForm({ ...regForm, bloodPressure: e.target.value })} style={{ ...inputStyle, padding: '6px 8px' }} placeholder="120/80" />
                      </div>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.72rem' }}>Pulse (bpm)</label>
                        <input type="number" value={regForm.pulse} onChange={e => setRegForm({ ...regForm, pulse: e.target.value })} style={{ ...inputStyle, padding: '6px 8px' }} placeholder="72" />
                      </div>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.72rem' }}>SpO2 (%)</label>
                        <input type="number" value={regForm.oxygenSaturation} onChange={e => setRegForm({ ...regForm, oxygenSaturation: e.target.value })} style={{ ...inputStyle, padding: '6px 8px' }} placeholder="98" />
                      </div>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.72rem' }}>Height (cm)</label>
                        <input type="number" value={regForm.height} onChange={e => setRegForm({ ...regForm, height: e.target.value })} style={{ ...inputStyle, padding: '6px 8px' }} placeholder="170" />
                      </div>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.72rem' }}>Weight (kg)</label>
                        <input type="number" value={regForm.weight} onChange={e => setRegForm({ ...regForm, weight: e.target.value })} style={{ ...inputStyle, padding: '6px 8px' }} placeholder="65" />
                      </div>
                      <div>
                        <label style={{ ...labelStyle, fontSize: '0.72rem' }}>Temp (°F)</label>
                        <input type="number" step="0.1" value={regForm.temperature} onChange={e => setRegForm({ ...regForm, temperature: e.target.value })} style={{ ...inputStyle, padding: '6px 8px' }} placeholder="98.4" />
                      </div>
                    </div>
                  </div>

                  <button
                    type="submit"
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: 'none',
                      background: 'linear-gradient(135deg, #0057a0, #00b4d8)',
                      color: '#fff',
                      fontWeight: 700,
                      cursor: 'pointer',
                      marginTop: 8,
                      fontFamily: 'inherit',
                    }}
                  >
                    {isOffline ? 'Save Patient Locally (Offline)' : 'Register Patient'}
                  </button>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

const StatCard = ({ icon: Icon, label, value, color, onClick, subtitle }) => (
  <div onClick={onClick} style={{ background: '#fff', borderRadius: 16, padding: '20px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.04)', border: '1px solid #e8f0fe', display: 'flex', alignItems: 'center', gap: 16, cursor: onClick ? 'pointer' : 'default' }}>
    <div style={{ width: 48, height: 48, borderRadius: 12, background: color + '15', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <Icon size={24} color={color} />
    </div>
    <div>
      <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0f172a' }}>{value}</div>
      <div style={{ fontSize: '0.85rem', color: '#64748b' }}>{label}</div>
      {subtitle && <div style={{ fontSize: '0.72rem', color: '#0057a0', marginTop: 2 }}>{subtitle}</div>}
    </div>
  </div>
);

const overlayStyle = { position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 2000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 };
const modalStyle = { background: '#fff', borderRadius: 20, padding: 28, width: '100%', maxWidth: 500, boxShadow: '0 10px 30px rgba(0,0,0,0.2)' };
const inputStyle = { width: '100%', padding: '10px 12px', borderRadius: 8, border: '1px solid #cbd5e1', outline: 'none', boxSizing: 'border-box', fontSize: '0.9rem' };
const labelStyle = { display: 'block', fontSize: '0.8rem', fontWeight: 600, color: '#475569', marginBottom: 4 };

export default HealthWorkerDashboard;