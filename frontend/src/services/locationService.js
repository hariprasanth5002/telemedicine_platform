/**
 * locationService.js
 *
 * Provides:
 *  - Browser geolocation (getCurrentPosition wrapper)
 *  - Nominatim reverse-geocoding (lat,lng → address fields)
 *  - Nominatim forward search (text → [{lat,lng,label}])
 *  - Profile home-location save/fetch via existing /api/v1/profile endpoint
 *
 * Nominatim usage policy: max 1 request / second; must not be used for
 * high-volume automated requests.  Debounce and throttle are applied by
 * the LocationPicker component.
 */

import api from './api';

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'TelemedicinePlatform/1.0 (contact@telemedicine.local)';

// ── Browser Geolocation ───────────────────────────────────────────────────────

/**
 * Resolves with {latitude, longitude} or rejects with a human-readable message.
 */
export const getCurrentPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      return reject('Geolocation is not supported by your browser.');
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
      (err) => {
        switch (err.code) {
          case err.PERMISSION_DENIED:
            return reject('Location permission was denied. Please allow location access and try again.');
          case err.POSITION_UNAVAILABLE:
            return reject('Location information is unavailable. Please try again.');
          case err.TIMEOUT:
            return reject('Location request timed out. Please try again.');
          default:
            return reject('An unknown error occurred while fetching your location.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
    );
  });

// ── Nominatim Reverse Geocoding ───────────────────────────────────────────────

/**
 * Given lat/lng, returns a LocationInfo-shaped object with address fields.
 * Returns null on any error.
 */
export const reverseGeocode = async (latitude, longitude) => {
  try {
    const url =
      `${NOMINATIM_BASE}/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}` +
      `&addressdetails=1&accept-language=en`;

    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
    });
    if (!res.ok) throw new Error('Nominatim request failed');
    const data = await res.json();

    const addr = data.address || {};

    // Build a structured LocationInfo object from the Nominatim address
    return {
      fullAddress: data.display_name || '',
      latitude,
      longitude,
      landmark: addr.amenity || addr.building || addr.tourism || '',
      village:
        addr.village || addr.hamlet || addr.suburb || addr.quarter || '',
      city:
        addr.city || addr.town || addr.municipality || addr.county || '',
      district:
        addr.county || addr.district || addr.state_district || '',
      state: addr.state || '',
      pincode: addr.postcode || '',
    };
  } catch {
    return null;
  }
};

// ── Nominatim Forward Search ──────────────────────────────────────────────────

/**
 * Searches Nominatim for the given text query.
 * Returns an array of { lat, lng, label, raw } objects.
 */
export const searchAddress = async (query) => {
  if (!query || query.trim().length < 3) return [];
  try {
    const url =
      `${NOMINATIM_BASE}/search?format=jsonv2&q=${encodeURIComponent(query)}` +
      `&addressdetails=1&limit=6&accept-language=en&countrycodes=in`;

    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, 'Accept-Language': 'en' },
    });
    if (!res.ok) throw new Error('Nominatim search failed');
    const data = await res.json();

    return data.map((item) => ({
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      label: item.display_name,
      raw: item,
    }));
  } catch {
    return [];
  }
};

// ── Profile Home-Location API helpers ────────────────────────────────────────

/**
 * Fetches the logged-in patient's profile and returns their saved homeLocation.
 * Returns null if not set.
 */
export const getHomeLocation = async () => {
  try {
    const res = await api.get('/profile');
    return res.data?.data?.roleSpecificDetails?.homeLocation ?? null;
  } catch {
    return null;
  }
};

/**
 * Saves a LocationInfo object as the patient's home location.
 * Uses the existing PUT /api/v1/profile endpoint via roleSpecificDetails.
 * Merges with the current roleSpecificDetails to avoid wiping other fields.
 */
export const saveHomeLocation = async (locationInfo, currentRoleSpecificDetails = {}) => {
  const payload = {
    roleSpecificDetails: {
      ...currentRoleSpecificDetails,
      homeLocation: locationInfo,
    },
  };
  const res = await api.put('/profile', payload);
  return res.data;
};
