import React, { useEffect, useMemo, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AlertCircle, CheckCircle2, Clock3, Loader2, QrCode, RefreshCw, Watch, X } from 'lucide-react';
import api from '../../services/api';

const CARD = {
  background: '#fff', border: '1px solid #e5e7eb', borderRadius: 18,
  padding: 24, boxShadow: '0 4px 18px rgba(15,23,42,.05)',
};
const PRIMARY = '#176b57';

export default function WearablePairingCard() {
  const [token, setToken] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pairedDevice, setPairedDevice] = useState(null);
  const [addAnother, setAddAnother] = useState(false);
  const [previousDeviceId, setPreviousDeviceId] = useState(null);
  const [removing, setRemoving] = useState(false);

  const qrPayload = useMemo(() => token ? JSON.stringify({
    type: 'TELEMEDICINE_WEARABLE_PAIRING',
    version: 1,
    pairingToken: token,
  }) : '', [token]);

  useEffect(() => {
    if (!expiresAt) return undefined;
    const update = () => {
      const remaining = Math.max(0, Math.ceil((new Date(expiresAt).getTime() - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining === 0) setToken('');
    };
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  useEffect(() => {
    if (token || addAnother) return undefined;
    let active = true;
    const refreshPairingStatus = async () => {
      try {
        const response = await api.get('/wearable/pairing-status');
        const status = response.data?.data;
        if (!active) return;
        if (status?.paired) setPairedDevice(status);
        else setPairedDevice(null);
      } catch {
        // Keep the last known state during temporary network failures.
      }
    };
    refreshPairingStatus();
    const timer = window.setInterval(refreshPairingStatus, 5000);
    return () => { active = false; window.clearInterval(timer); };
  }, [token, addAnother]);

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    const checkStatus = async () => {
      try {
        const response = await api.get('/wearable/pairing-status');
        const status = response.data?.data;
        if (active && status?.paired && status.deviceId !== previousDeviceId) {
          setPairedDevice(status);
          setAddAnother(false);
          setToken('');
          setExpiresAt(null);
        }
      } catch {
        // A status check can fail transiently; the next poll retries.
      }
    };
    checkStatus();
    const timer = window.setInterval(checkStatus, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [token, pairedDevice]);

  const generateQr = async () => {
    setLoading(true);
    setError('');
    setPairedDevice(null);
    setToken('');
    try {
      const response = await api.post('/wearable/pairing-token');
      const data = response.data?.data;
      if (!data?.pairingToken || !data?.expiresAt) {
        throw new Error('The server returned an incomplete pairing token.');
      }
      setToken(data.pairingToken);
      setExpiresAt(data.expiresAt);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Could not generate a pairing QR code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const minutes = Math.floor(seconds / 60);
    return minutes + ':' + String(seconds % 60).padStart(2, '0');
  };

  return (
    <section style={CARD} aria-labelledby="wearable-pairing-title">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: '#e8f3ef', color: PRIMARY, display: 'grid', placeItems: 'center' }}>
          <Watch size={23} />
        </div>
        <div>
          <h2 id="wearable-pairing-title" style={{ margin: 0, fontSize: 19, color: '#172b26' }}>Wearable Monitoring</h2>
          <p style={{ margin: '4px 0 0', color: '#64748b', fontSize: 13 }}>Connect your Android health gateway securely.</p>
        </div>
      </div>

      {pairedDevice ? (
        <div style={{ marginTop: 18, padding: 16, borderRadius: 12, background: '#ecfdf5', color: '#166534' }}>
          <CheckCircle2 size={22} />
          <strong style={{ display: 'block', marginTop: 8 }}>Device paired successfully</strong>
          <span style={{ fontSize: 14 }}>{pairedDevice.deviceName} · {pairedDevice.deviceId}</span>
          {!addAnother && <div style={{display:'flex',gap:10,flexWrap:'wrap',marginTop:14}}>
            <button type="button" onClick={()=>{if (!window.confirm("Before replacing this gateway, make sure it is online and all pending readings have uploaded. Once the new gateway is paired, the old gateway will no longer be allowed to upload.")) return; setPreviousDeviceId(pairedDevice.deviceId);setPairedDevice(null);setAddAnother(true);}} style={buttonStyle}><Watch size={16}/> Replace gateway</button>
            <button type="button" disabled={removing} onClick={async()=>{
              if (!window.confirm('Disconnect this gateway? Uploaded readings and patient health records will be preserved.')) return;
              setRemoving(true); setError('');
              try {
                await api.delete('/wearable/devices/' + encodeURIComponent(pairedDevice.deviceId));
                setPairedDevice(null); setToken(''); setExpiresAt(null); setAddAnother(false);
              } catch (err) {
                setError(err.response?.data?.message || 'Could not disconnect this gateway. Please try again.');
              } finally { setRemoving(false); }
            }} style={{...buttonStyle,background:'#fff',color:'#b91c1c',border:'1px solid #fecaca'}}>
              <X size={16}/> {removing ? 'Removing...' : 'Remove device'}
            </button>
          </div>}
        </div>
      ) : token && secondsLeft > 0 ? (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center', marginTop: 18 }}>
          <div style={{ background: '#fff', padding: 12, border: '1px solid #e5e7eb', borderRadius: 12 }}>
            <QRCodeSVG value={qrPayload} size={190} level="M" includeMargin />
          </div>
          <div style={{ flex: '1 1 220px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#b45309', fontWeight: 700 }}>
              <Clock3 size={17} /> Expires in {formatTime(secondsLeft)}
            </div>
            <p style={{ color: '#475569', lineHeight: 1.55, fontSize: 14 }}>
              Open the Telemedicine Gateway app on your Android device and scan this QR code to pair it with your patient account.
            </p>
            <button type="button" onClick={generateQr} disabled={loading} style={buttonStyle}>
              <RefreshCw size={16} /> Generate new QR
            </button>
          </div>
        </div>
      ) : (
        <div style={{ marginTop: 18 }}>
          <p style={{ color: '#475569', fontSize: 14, lineHeight: 1.55 }}>
            Generate a temporary QR code and scan it with your Android gateway. The code expires after five minutes and can only be used once.
          </p>
          <button type="button" onClick={generateQr} disabled={loading} style={buttonStyle}>
            {loading ? <Loader2 size={17} className="wearable-spin" /> : <QrCode size={17} />}
            {loading ? 'Generating...' : 'Generate pairing QR'}
          </button>
        </div>
      )}

      {error && (
        <div role="alert" style={{ display: 'flex', gap: 8, alignItems: 'flex-start', color: '#b91c1c', background: '#fef2f2', padding: 12, borderRadius: 10, marginTop: 14, fontSize: 13 }}>
          <AlertCircle size={17} /> {error}
        </div>
      )}
      <p style={{ margin: '16px 0 0', color: '#94a3b8', fontSize: 12 }}>
        Pairing QR contains a short-lived token only. Never share a screenshot of an active QR code.
      </p>
      <style>{'@keyframes wearable-spin{to{transform:rotate(360deg)}} .wearable-spin{animation:wearable-spin 1s linear infinite}'}</style>
    </section>
  );
}

const buttonStyle = {
  display: 'inline-flex', alignItems: 'center', gap: 8, border: 0, borderRadius: 10,
  padding: '11px 16px', background: PRIMARY, color: '#fff', fontWeight: 700,
  cursor: 'pointer', fontSize: 14,
};
