/**
 * LocationPicker.jsx
 *
 * A fully-featured, reusable location picker supporting:
 *  - Browser geolocation (Detect My Location)
 *  - Nominatim address search with suggestions dropdown
 *  - Leaflet interactive map with a draggable pin
 *  - Editable address form fields (fullAddress, landmark, village, city, district, state, pincode)
 *  - Address preview
 *  - Optional Save Location button
 *
 * Props:
 *   value       {Object}   Current LocationInfo value { fullAddress, latitude, longitude, ... }
 *   onChange    {Function} Called with new LocationInfo when location changes
 *   onSave      {Function} Optional — if provided, renders a "Save Location" button
 *   saving      {Boolean}  Shows spinner on the save button
 *   label       {String}   Section heading (default "Location")
 *   compact     {Boolean}  Reduces map height and hides extra form fields
 *   readOnly    {Boolean}  Display-only mode (no inputs, no map interaction)
 *   showMap     {Boolean}  Whether to show the Leaflet map (default true)
 *   className   {String}   Extra CSS class on the root element
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin, Navigation, Search, Loader, CheckCircle, AlertCircle,
  ChevronDown, Save, RefreshCw, X,
} from 'lucide-react';
import {
  getCurrentPosition,
  reverseGeocode,
  searchAddress,
} from '../../services/locationService';

// ── Helpers ───────────────────────────────────────────────────────────────────

const DEFAULT_CENTER = { lat: 20.5937, lng: 78.9629 }; // Centre of India
const DEFAULT_ZOOM = 5;
const PINNED_ZOOM = 15;

function useDebounce(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

// ── Styles (vanilla CSS-in-JS, no Tailwind) ───────────────────────────────────

const S = {
  root: {
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    display: 'flex',
    flexDirection: 'column',
    gap: 0,
  },
  sectionHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: '0.95rem',
    fontWeight: 700,
    color: '#1a1a2e',
  },
  sectionSubtitle: {
    fontSize: '0.8rem',
    color: '#64748b',
    marginTop: 2,
  },

  // Action buttons row
  actionsRow: {
    display: 'flex',
    gap: 10,
    marginBottom: 14,
    flexWrap: 'wrap',
  },
  btnBase: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    padding: '8px 14px',
    borderRadius: 10,
    border: 'none',
    cursor: 'pointer',
    fontSize: '0.82rem',
    fontWeight: 600,
    transition: 'all 0.15s ease',
    whiteSpace: 'nowrap',
  },
  btnPrimary: {
    background: 'linear-gradient(135deg, #0057a0, #0077cc)',
    color: '#fff',
    boxShadow: '0 2px 8px rgba(0,87,160,0.25)',
  },
  btnOutline: {
    background: '#f8fafc',
    color: '#334155',
    border: '1.5px solid #e2e8f0',
  },
  btnGreen: {
    background: 'linear-gradient(135deg, #16a34a, #22c55e)',
    color: '#fff',
    boxShadow: '0 2px 8px rgba(22,163,74,0.25)',
  },
  btnDisabled: {
    opacity: 0.55,
    cursor: 'not-allowed',
  },

  // Search
  searchWrapper: {
    position: 'relative',
    marginBottom: 14,
  },
  searchInput: {
    width: '100%',
    padding: '10px 14px 10px 38px',
    borderRadius: 10,
    border: '1.5px solid #e2e8f0',
    fontSize: '0.875rem',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color 0.15s',
  },
  searchIcon: {
    position: 'absolute',
    left: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    color: '#94a3b8',
    pointerEvents: 'none',
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    right: 0,
    background: '#fff',
    borderRadius: 10,
    border: '1.5px solid #e2e8f0',
    boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
    zIndex: 9999,
    overflow: 'hidden',
    marginTop: 4,
  },
  dropdownItem: {
    padding: '10px 14px',
    cursor: 'pointer',
    fontSize: '0.82rem',
    color: '#334155',
    borderBottom: '1px solid #f1f5f9',
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    transition: 'background 0.1s',
  },

  // Map container
  mapContainer: {
    borderRadius: 14,
    overflow: 'hidden',
    border: '1.5px solid #e2e8f0',
    marginBottom: 14,
    position: 'relative',
    boxShadow: '0 2px 12px rgba(0,0,0,0.07)',
  },
  mapOverlay: {
    position: 'absolute',
    bottom: 10,
    right: 10,
    zIndex: 1000,
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },

  // Address form
  formGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 10,
    marginBottom: 14,
  },
  formGridFull: {
    gridColumn: '1 / -1',
  },
  fieldLabel: {
    display: 'block',
    fontSize: '0.76rem',
    fontWeight: 600,
    color: '#64748b',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 4,
  },
  fieldInput: {
    width: '100%',
    padding: '9px 12px',
    borderRadius: 8,
    border: '1.5px solid #e2e8f0',
    fontSize: '0.875rem',
    outline: 'none',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    transition: 'border-color 0.15s',
    background: '#fff',
  },

  // Status / error
  alert: (type) => ({
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    padding: '10px 14px',
    borderRadius: 10,
    marginBottom: 12,
    fontSize: '0.82rem',
    background: type === 'error' ? '#fef2f2' : type === 'success' ? '#f0fdf4' : '#eff6ff',
    border: `1px solid ${type === 'error' ? '#fca5a5' : type === 'success' ? '#bbf7d0' : '#bfdbfe'}`,
    color: type === 'error' ? '#dc2626' : type === 'success' ? '#16a34a' : '#1d4ed8',
  }),

  // Location preview card
  preview: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
    padding: '12px 14px',
    background: '#f0f9ff',
    border: '1.5px solid #bae6fd',
    borderRadius: 10,
    marginBottom: 14,
  },
  previewText: {
    fontSize: '0.85rem',
    color: '#0c4a6e',
    lineHeight: 1.5,
    flex: 1,
  },
};

// ── LeafletMap sub-component ─────────────────────────────────────────────────

const LeafletMap = ({ lat, lng, onDragEnd, height, readOnly }) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;
    const L = window.L;
    if (!L) return;

    const center = (lat && lng) ? [lat, lng] : [DEFAULT_CENTER.lat, DEFAULT_CENTER.lng];
    const zoom = (lat && lng) ? PINNED_ZOOM : DEFAULT_ZOOM;

    const map = L.map(mapRef.current, {
      center,
      zoom,
      zoomControl: true,
      attributionControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    // Custom marker icon to avoid Leaflet's broken default icon path issue in bundlers
    const icon = L.divIcon({
      className: '',
      html: `<div style="
        width:32px;height:32px;
        background:linear-gradient(135deg,#ef4444,#dc2626);
        border:3px solid #fff;
        border-radius:50% 50% 50% 0;
        transform:rotate(-45deg);
        box-shadow:0 3px 12px rgba(220,38,38,0.4);
      "></div>`,
      iconSize: [32, 32],
      iconAnchor: [16, 32],
    });

    if (lat && lng) {
      const marker = L.marker([lat, lng], {
        icon,
        draggable: !readOnly,
        title: 'Drag to adjust location',
      }).addTo(map);

      if (!readOnly) {
        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          onDragEnd?.(pos.lat, pos.lng);
        });
      }

      markerRef.current = marker;
    }

    mapInstanceRef.current = map;

    // Allow click-to-place pin when not readOnly and no marker yet
    if (!readOnly) {
      map.on('click', (e) => {
        const { lat: clickLat, lng: clickLng } = e.latlng;
        if (markerRef.current) {
          markerRef.current.setLatLng([clickLat, clickLng]);
        } else {
          const m = L.marker([clickLat, clickLng], {
            icon,
            draggable: true,
            title: 'Drag to adjust location',
          }).addTo(map);
          m.on('dragend', (ev) => {
            const pos = ev.target.getLatLng();
            onDragEnd?.(pos.lat, pos.lng);
          });
          markerRef.current = m;
        }
        onDragEnd?.(clickLat, clickLng);
      });
    }

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Update marker position when lat/lng props change externally
  useEffect(() => {
    const L = window.L;
    if (!L || !mapInstanceRef.current) return;
    if (!lat || !lng) return;

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      const icon = L.divIcon({
        className: '',
        html: `<div style="
          width:32px;height:32px;
          background:linear-gradient(135deg,#ef4444,#dc2626);
          border:3px solid #fff;
          border-radius:50% 50% 50% 0;
          transform:rotate(-45deg);
          box-shadow:0 3px 12px rgba(220,38,38,0.4);
        "></div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 32],
      });
      const marker = L.marker([lat, lng], {
        icon,
        draggable: !readOnly,
        title: 'Drag to adjust location',
      }).addTo(mapInstanceRef.current);
      if (!readOnly) {
        marker.on('dragend', (e) => {
          const pos = e.target.getLatLng();
          onDragEnd?.(pos.lat, pos.lng);
        });
      }
      markerRef.current = marker;
    }
    mapInstanceRef.current.flyTo([lat, lng], PINNED_ZOOM, { animate: true, duration: 0.8 });
  }, [lat, lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return <div ref={mapRef} style={{ width: '100%', height }} />;
};

// ── Main LocationPicker Component ─────────────────────────────────────────────

const LocationPicker = ({
  value = null,
  onChange,
  onSave,
  saving = false,
  label = 'Location',
  compact = false,
  readOnly = false,
  showMap = true,
  className = '',
}) => {
  const mapHeight = compact ? '200px' : '280px';

  // Local editable state (mirrors value prop)
  const [loc, setLoc] = useState({
    fullAddress: '', latitude: null, longitude: null,
    landmark: '', village: '', city: '', district: '', state: '', pincode: '',
    ...(value || {}),
  });

  // Sync when parent value changes
  useEffect(() => {
    if (value) {
      setLoc((prev) => ({ ...prev, ...value }));
    }
  }, [value]);

  const [geoStatus, setGeoStatus]       = useState(null); // 'loading' | 'success' | 'error'
  const [geoMessage, setGeoMessage]     = useState('');
  const [searchQuery, setSearchQuery]   = useState('');
  const [suggestions, setSuggestions]   = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const debouncedSearch = useDebounce(searchQuery, 500);
  const searchRef = useRef(null);

  // Emit changes to parent
  const emit = useCallback((newLoc) => {
    setLoc(newLoc);
    onChange?.(newLoc);
  }, [onChange]);

  // ── Detect My Location ───────────────────────────────────────────────────────
  const handleDetect = async () => {
    setGeoStatus('loading');
    setGeoMessage('Detecting your location…');
    try {
      const { latitude, longitude } = await getCurrentPosition();
      setGeoStatus('loading');
      setGeoMessage('Fetching address…');
      const addr = await reverseGeocode(latitude, longitude);
      const newLoc = addr
        ? { ...loc, ...addr, latitude, longitude }
        : { ...loc, latitude, longitude };
      setGeoStatus('success');
      setGeoMessage('Location detected!');
      emit(newLoc);
      setTimeout(() => setGeoStatus(null), 3000);
    } catch (err) {
      setGeoStatus('error');
      setGeoMessage(typeof err === 'string' ? err : 'Could not detect location.');
    }
  };

  // ── Nominatim search suggestions ─────────────────────────────────────────────
  useEffect(() => {
    if (!debouncedSearch || debouncedSearch.length < 3) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    setSearchLoading(true);
    searchAddress(debouncedSearch).then((res) => {
      if (!cancelled) {
        setSuggestions(res);
        setShowDropdown(res.length > 0);
        setSearchLoading(false);
      }
    });
    return () => { cancelled = true; };
  }, [debouncedSearch]);

  const handleSelectSuggestion = async (sug) => {
    setSearchQuery('');
    setSuggestions([]);
    setShowDropdown(false);
    setGeoStatus('loading');
    setGeoMessage('Fetching address details…');
    const addr = await reverseGeocode(sug.lat, sug.lng);
    const newLoc = addr
      ? { ...loc, ...addr, latitude: sug.lat, longitude: sug.lng }
      : { ...loc, latitude: sug.lat, longitude: sug.lng, fullAddress: sug.label };
    setGeoStatus('success');
    setGeoMessage('Address selected!');
    emit(newLoc);
    setTimeout(() => setGeoStatus(null), 2500);
  };

  // ── Map pin drag ─────────────────────────────────────────────────────────────
  const handleDragEnd = async (lat, lng) => {
    const addr = await reverseGeocode(lat, lng);
    const newLoc = addr
      ? { ...loc, ...addr, latitude: lat, longitude: lng }
      : { ...loc, latitude: lat, longitude: lng };
    emit(newLoc);
  };

  // ── Field change ─────────────────────────────────────────────────────────────
  const handleField = (field, val) => emit({ ...loc, [field]: val });

  // ── Close dropdown on outside click ─────────────────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const hasCoords = loc.latitude != null && loc.longitude != null;

  if (readOnly) {
    // ── Read-only display ───────────────────────────────────────────────────────
    return (
      <div style={S.root} className={className}>
        {loc.fullAddress || loc.village ? (
          <div style={S.preview}>
            <MapPin size={16} color="#0369a1" style={{ flexShrink: 0, marginTop: 2 }} />
            <div style={S.previewText}>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>{loc.fullAddress || [loc.village, loc.city, loc.district].filter(Boolean).join(', ')}</div>
              {loc.landmark && <div>📍 {loc.landmark}</div>}
              {loc.pincode && <div style={{ color: '#0c4a6e', fontSize: '0.8rem' }}>PIN: {loc.pincode}</div>}
              {hasCoords && (
                <div style={{ fontSize: '0.75rem', color: '#64748b', marginTop: 4 }}>
                  {loc.latitude.toFixed(5)}, {loc.longitude.toFixed(5)}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div style={S.alert('info')}>
            <AlertCircle size={15} />
            No location saved yet.
          </div>
        )}
        {showMap && hasCoords && (
          <div style={{ ...S.mapContainer }}>
            <LeafletMap lat={loc.latitude} lng={loc.longitude} height={mapHeight} readOnly />
          </div>
        )}
      </div>
    );
  }

  // ── Interactive mode ─────────────────────────────────────────────────────────
  return (
    <div style={S.root} className={className}>

      {/* Section header */}
      <div style={S.sectionHeader}>
        <MapPin size={18} color="#0057a0" />
        <div>
          <div style={S.sectionTitle}>{label}</div>
          {!compact && (
            <div style={S.sectionSubtitle}>
              Detect, search, or drag the map pin to set your location
            </div>
          )}
        </div>
      </div>

      {/* Status alert */}
      <AnimatePresence>
        {geoStatus && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            style={S.alert(geoStatus)}
          >
            {geoStatus === 'loading' && <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} />}
            {geoStatus === 'success' && <CheckCircle size={14} />}
            {geoStatus === 'error' && <AlertCircle size={14} />}
            <span>{geoMessage}</span>
            {geoStatus === 'error' && (
              <button
                onClick={() => setGeoStatus(null)}
                style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'inherit' }}
              >
                <X size={13} />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Action buttons */}
      <div style={S.actionsRow}>
        <button
          style={{
            ...S.btnBase,
            ...S.btnPrimary,
            ...(geoStatus === 'loading' ? S.btnDisabled : {}),
          }}
          onClick={handleDetect}
          disabled={geoStatus === 'loading'}
          title="Use your device's GPS to detect your current location"
        >
          {geoStatus === 'loading'
            ? <Loader size={14} style={{ animation: 'spin 1s linear infinite' }} />
            : <Navigation size={14} />}
          Detect My Location
        </button>
        {hasCoords && (
          <button
            style={{ ...S.btnBase, ...S.btnOutline }}
            onClick={() => emit({ ...loc, latitude: null, longitude: null, fullAddress: '' })}
            title="Clear location"
          >
            <RefreshCw size={14} /> Clear
          </button>
        )}
      </div>

      {/* Address search */}
      <div style={S.searchWrapper} ref={searchRef}>
        <Search size={15} style={S.searchIcon} />
        <input
          style={S.searchInput}
          type="text"
          placeholder="Search for an address…"
          value={searchQuery}
          onChange={(e) => { setSearchQuery(e.target.value); setShowDropdown(true); }}
          onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
        />
        {searchLoading && (
          <Loader
            size={14}
            style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', animation: 'spin 1s linear infinite' }}
          />
        )}
        <AnimatePresence>
          {showDropdown && suggestions.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              style={S.dropdown}
            >
              {suggestions.map((sug, i) => (
                <div
                  key={i}
                  style={S.dropdownItem}
                  onMouseDown={() => handleSelectSuggestion(sug)}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#f8fafc')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = '')}
                >
                  <MapPin size={13} color="#94a3b8" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span style={{ lineHeight: 1.4 }}>{sug.label}</span>
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Leaflet Map */}
      {showMap && (
        <div style={S.mapContainer}>
          <LeafletMap
            lat={loc.latitude}
            lng={loc.longitude}
            onDragEnd={handleDragEnd}
            height={mapHeight}
            readOnly={false}
          />
          {!hasCoords && (
            <div
              style={{
                position: 'absolute', inset: 0, display: 'flex', alignItems: 'center',
                justifyContent: 'center', background: 'rgba(248,250,252,0.7)',
                pointerEvents: 'none', flexDirection: 'column', gap: 8,
              }}
            >
              <MapPin size={28} color="#94a3b8" />
              <span style={{ color: '#64748b', fontSize: '0.82rem', fontWeight: 500 }}>
                Detect location or search above to place pin
              </span>
            </div>
          )}
        </div>
      )}

      {/* Coordinates display */}
      {hasCoords && (
        <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
          <div style={{
            flex: 1, background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8,
            padding: '6px 12px', fontSize: '0.78rem', color: '#0369a1', fontFamily: 'monospace',
          }}>
            📍 {loc.latitude.toFixed(6)}, {loc.longitude.toFixed(6)}
          </div>
        </div>
      )}

      {/* Address form fields */}
      <div style={S.formGrid}>
        {/* Full Address — spans full width */}
        <div style={S.formGridFull}>
          <label style={S.fieldLabel}>Full Address *</label>
          <input
            style={S.fieldInput}
            type="text"
            value={loc.fullAddress || ''}
            onChange={(e) => handleField('fullAddress', e.target.value)}
            placeholder="House No., Street, Area…"
          />
        </div>

        {/* Landmark */}
        <div>
          <label style={S.fieldLabel}>Landmark <span style={{ fontWeight: 400, color: '#94a3b8' }}>(optional)</span></label>
          <input
            style={S.fieldInput}
            type="text"
            value={loc.landmark || ''}
            onChange={(e) => handleField('landmark', e.target.value)}
            placeholder="Near school, temple…"
          />
        </div>

        {/* Village */}
        <div>
          <label style={S.fieldLabel}>Village / Locality</label>
          <input
            style={S.fieldInput}
            type="text"
            value={loc.village || ''}
            onChange={(e) => handleField('village', e.target.value)}
            placeholder="Village or locality"
          />
        </div>

        {/* City */}
        <div>
          <label style={S.fieldLabel}>City / Town</label>
          <input
            style={S.fieldInput}
            type="text"
            value={loc.city || ''}
            onChange={(e) => handleField('city', e.target.value)}
            placeholder="City or town"
          />
        </div>

        {/* District */}
        <div>
          <label style={S.fieldLabel}>District</label>
          <input
            style={S.fieldInput}
            type="text"
            value={loc.district || ''}
            onChange={(e) => handleField('district', e.target.value)}
            placeholder="District"
          />
        </div>

        {/* State */}
        <div>
          <label style={S.fieldLabel}>State</label>
          <input
            style={S.fieldInput}
            type="text"
            value={loc.state || ''}
            onChange={(e) => handleField('state', e.target.value)}
            placeholder="State"
          />
        </div>

        {/* Pincode */}
        <div>
          <label style={S.fieldLabel}>PIN Code</label>
          <input
            style={S.fieldInput}
            type="text"
            value={loc.pincode || ''}
            onChange={(e) => handleField('pincode', e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="6-digit PIN"
            maxLength={6}
          />
        </div>
      </div>

      {/* Save button */}
      {onSave && (
        <button
          style={{
            ...S.btnBase,
            ...S.btnGreen,
            width: '100%',
            justifyContent: 'center',
            padding: '12px',
            fontSize: '0.9rem',
            ...(saving ? S.btnDisabled : {}),
          }}
          onClick={onSave}
          disabled={saving || (!loc.fullAddress && !hasCoords)}
        >
          {saving
            ? <><Loader size={15} style={{ animation: 'spin 1s linear infinite' }} /> Saving…</>
            : <><Save size={15} /> Save Home Location</>}
        </button>
      )}

      {/* Spinner keyframe injected once */}
      <style>{`
        @keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default LocationPicker;
