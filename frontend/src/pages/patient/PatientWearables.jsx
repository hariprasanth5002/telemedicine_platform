import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, ArrowLeft, Battery, Footprints, HeartPulse, RefreshCw, Thermometer, Wind, Watch, Wifi, X } from 'lucide-react';
import DashboardLayout from '../../components/layout/DashboardLayout';
import WearablePairingCard from '../../components/wearable/WearablePairingCard';
import api from '../../services/api';

const card = { background:'#fff', border:'1px solid #e5e7eb', borderRadius:16, padding:20, boxShadow:'0 3px 14px rgba(15,23,42,.04)' };
const fmt = (v, digits=0) => v == null ? '--' : Number(v).toFixed(digits);
function Metric({ icon:Icon, label, value, unit, color, note }) {
  return <div style={card}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><span style={{color:'#64748b',fontWeight:600,fontSize:14}}>{label}</span><Icon size={21} color={color}/></div><div style={{fontSize:32,fontWeight:750,color:'#172b26',marginTop:12}}>{value}<small style={{fontSize:14,fontWeight:500,color:'#64748b',marginLeft:6}}>{unit}</small></div><div style={{fontSize:12,color:'#94a3b8',marginTop:6}}>{note}</div></div>;
}
export default function PatientWearables() {
  const navigate = useNavigate();
  const [latest,setLatest] = useState(null);
  const [history,setHistory] = useState([]);
  const [devices,setDevices] = useState([]);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const [updated,setUpdated] = useState(null);
  const [user,setUser] = useState(()=>{try{return JSON.parse(localStorage.getItem('user')||'null')}catch{return null}});
  const load = useCallback(async () => {
    try {
      setError('');
      const [a,b,d] = await Promise.all([api.get('/wearable/readings/latest'),api.get('/wearable/readings/history?days=7'),api.get('/wearable/devices')]);
      const latestRows = a.data?.data?.readings || [];
      const rows = b.data?.data?.readings || [];
      const allDevices = (d.data?.data || []).sort((x,y) => new Date(y.pairedAt || 0) - new Date(x.pairedAt || 0));
      const activeDevices = allDevices.filter(x => x.paired && x.status !== 'INACTIVE');
      const newestDevice = activeDevices[0] || null;
      setLatest(latestRows[0] || null);
      setHistory(rows);
      setDevices(allDevices);
      setUpdated(new Date());
    } catch(e) { setError(e.response?.data?.message || 'Could not load vital readings. Make sure the backend is updated and the gateway has uploaded readings.'); }
    finally { setLoading(false); }
  },[]);
  useEffect(()=>{api.get('/users/me').then(r=>setUser(r.data?.data||r.data)).catch(()=>{});load();const t=setInterval(load,5000);return()=>clearInterval(t)},[load]);
  const values = latest || {};
  const primaryDevice = devices.find(device => device.paired && device.status !== 'INACTIVE') || null;
  // A fresh uploaded reading is the source of truth for receiving status.
  // The device connectionStatus field can be stale if monitoring was restarted.
  const lastReadingTime = values.recordedAt || values.timestamp || values.createdAt || null;
  const lastReadingMs = lastReadingTime ? new Date(lastReadingTime).getTime() : NaN;
  const receiving = Number.isFinite(lastReadingMs) && (Date.now() - lastReadingMs) <= 30000;
  const deviceStatus = !primaryDevice ? 'No device' : receiving ? 'Receiving' :
    lastReadingMs ? 'Not receiving' : 'Waiting for data';
  const metrics = [
    {icon:HeartPulse,label:'Heart Rate',value:fmt(values.heartRate),unit:'bpm',color:'#dc5555',note:'Latest gateway reading'},
    {icon:Activity,label:'Blood Oxygen (SpO₂)',value:fmt(values.spo2),unit:'%',color:'#15966b',note:'Latest gateway reading'},
    {icon:Thermometer,label:'Body Temperature',value:fmt(values.temperatureC,1),unit:'°C',color:'#d97706',note:'Simulator / supported sensor'},
    {icon:Wind,label:'Respiratory Rate',value:fmt(values.respiratoryRate),unit:'breaths/min',color:'#7c3aed',note:'Simulator / supported sensor'},
    {icon:Footprints,label:'Steps',value:fmt(values.steps),unit:'steps',color:'#2563eb',note:'Daily simulator count'},
    {icon:Battery,label:'Gateway Status',value:deviceStatus,unit:'',color:receiving?'#0f766e':'#dc5555',note:primaryDevice?.lastSeenAt?'Last upload '+new Date(primaryDevice.lastSeenAt).toLocaleTimeString():'No upload received'}
  ];
  return <DashboardLayout user={user}><main style={{maxWidth:1240,margin:'0 auto',padding:'30px 24px',display:'grid',gap:22}}>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div><button onClick={()=>navigate('/patient/dashboard')} style={{border:0,background:'transparent',color:'#176b57',display:'flex',gap:6,alignItems:'center',cursor:'pointer',padding:0,marginBottom:12}}><ArrowLeft size={17}/> Back to dashboard</button><h1 style={{margin:0,color:'#102b24',fontSize:28}}>Wearable Management</h1><p style={{color:'#64748b',margin:'7px 0 0'}}>Monitor your connected gateway and review your vital readings.</p></div><button onClick={load} style={{border:'1px solid #dbe4e1',background:'#fff',borderRadius:10,padding:'10px 14px',display:'flex',gap:8,alignItems:'center',cursor:'pointer'}}><RefreshCw size={16}/> Refresh</button></div>
    <WearablePairingCard/>
    <section style={card}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:10,flexWrap:"wrap"}}>
        <div><h2 style={{margin:0,fontSize:19,color:"#173b32"}}>My connected devices</h2><p style={{margin:"5px 0 0",fontSize:13,color:"#64748b"}}>Connect and manage multiple Android gateways for this patient account.</p></div>
        <span style={{fontSize:13,color:"#64748b"}}>{devices.filter(device => device.paired && device.status !== 'INACTIVE').length + ' connected gateway' + (devices.filter(device => device.paired && device.status !== 'INACTIVE').length === 1 ? '' : 's')}</span>
      </div>
      {devices.length===0?<p style={{color:"#64748b"}}>No gateway registered yet. Generate a pairing QR to connect your Android gateway.</p>:
        <div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:12,marginTop:14}}>
          {devices.map(device=><div key={device.deviceId} style={{border:"1px solid #e5e7eb",borderRadius:12,padding:14}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:8,alignItems:"center"}}><strong>{device.deviceName || "Wearable Gateway"}</strong><span style={{fontSize:12,color:device.paired && device.status !== 'INACTIVE'?"#15803d":device.status === 'INACTIVE'?"#b91c1c":"#64748b"}}>{!device.paired || device.status === 'INACTIVE' ? 'Removed' : (device.connectionStatus || 'Paired')}</span></div>
            <div style={{fontSize:12,color:"#64748b",marginTop:7,wordBreak:"break-all"}}>Device ID: {device.deviceId}</div>
            <div style={{fontSize:12,color:"#64748b",marginTop:5}}>Paired: {device.pairedAt?new Date(device.pairedAt).toLocaleString():"—"}{device.deactivatedAt ? ' · Removed: '+new Date(device.deactivatedAt).toLocaleString() : ''}</div>
            {device.paired && device.status !== 'INACTIVE' && <button type="button" onClick={async()=>{
              if (!window.confirm('Remove this gateway? Other connected gateways and all historical readings will remain available.')) return;
              try { await api.delete('/wearable/devices/' + encodeURIComponent(device.deviceId)); await load(); }
              catch (e) { setError(e.response?.data?.message || 'Could not remove this gateway.'); }
            }} style={{marginTop:12,border:'1px solid #fecaca',background:'#fff',color:'#b91c1c',borderRadius:8,padding:'7px 10px',display:'inline-flex',alignItems:'center',gap:6,cursor:'pointer'}}><X size={14}/> Remove gateway</button>}
          </div>)}
        </div>}
    </section>
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'center'}}><h2 style={{margin:0,fontSize:20,color:'#173b32'}}>Vital Signs</h2><span style={{fontSize:12,color:'#64748b'}}>{updated?'Updated '+updated.toLocaleTimeString():'Not yet updated'}</span></div>
    {error&&<div role="alert" style={{background:'#fff7ed',color:'#9a3412',padding:14,borderRadius:10}}>{error}</div>}
    {loading?<p>Loading vital readings…</p>:<div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(210px,1fr))',gap:14}}>{metrics.map(m=><Metric key={m.label} {...m} />)}</div>}
    <section style={{...card,display:'flex',justifyContent:'space-between',alignItems:'center',gap:16,flexWrap:'wrap'}}>
      <div><strong style={{color:'#173b32'}}>Reading activity</strong><p style={{margin:'5px 0 0',fontSize:13,color:'#64748b'}}>Latest sample: {latest?.recordedAt ? new Date(latest.recordedAt).toLocaleString() : 'No readings received yet'}</p></div>
      <span style={{fontSize:13,fontWeight:700,color:receiving?'#15803d':'#b91c1c'}}>{deviceStatus}</span>
    </section>
    <p style={{fontSize:12,color:'#94a3b8',margin:0}}>Readings marked SIMULATOR are generated test data, not measurements from a medical-grade sensor. This page is for project demonstration and is not an emergency monitoring service.</p>
  </main></DashboardLayout>;
}
