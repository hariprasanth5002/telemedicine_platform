/**
 * patientIdGenerator.js
 * ─────────────────────────────────────────────────────────────────
 * Generates collision-resistant permanent Patient IDs (PAT-XXXXXXXX)
 * and internal local synchronization keys (LOCAL-PAT-YYYYMMDD-XXXX).
 *
 * Uses cryptographically strong randomness via window.crypto.getRandomValues.
 */

// Safe Crockford-style Base32 alphabet (no ambiguous chars: 0, O, 1, I)
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ID_LENGTH = 8;

/**
 * Generates a permanent, collision-resistant patient ID.
 * Format: PAT-XXXXXXXX (e.g. PAT-7K4M9X2Q)
 *
 * Total entropy: 32^8 = 1.0995 x 10^12 (over 1.09 trillion combinations).
 * This ID is PERMANENT and given to the patient at registration time.
 */
export const generatePermanentPatientId = () => {
  const bytes = new Uint8Array(ID_LENGTH);
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < ID_LENGTH; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let segment = '';
  for (let i = 0; i < ID_LENGTH; i++) {
    segment += ALPHABET[bytes[i] % ALPHABET.length];
  }
  return `PAT-${segment}`;
};

/**
 * Generates an internal synchronization/local-record identifier.
 * Format: LOCAL-PAT-YYYYMMDD-XXXX (e.g. LOCAL-PAT-20260818-A7F3)
 *
 * NOTE: This is purely an internal IndexedDB / synchronization tracking key.
 * It must NEVER be displayed to the user as their Patient ID.
 */
export const generateLocalId = () => {
  const dateStr = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const bytes = new Uint8Array(2);
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    bytes[0] = Math.floor(Math.random() * 256);
    bytes[1] = Math.floor(Math.random() * 256);
  }

  let hex = '';
  for (let b of bytes) {
    hex += b.toString(16).padStart(2, '0').toUpperCase();
  }
  return `LOCAL-PAT-${dateStr}-${hex}`;
};

/**
 * Returns true if the ID has the valid permanent patient format (PAT-XXXXXXXX).
 */
export const isValidPermanentPatientId = (id) => {
  if (!id || typeof id !== 'string') return false;
  return /^PAT-[A-Z0-9]{8}$/i.test(id);
};

/**
 * Returns true if the ID is an internal local synchronization identifier (LOCAL-PAT-...).
 */
export const isLocalId = (id) => {
  if (!id || typeof id !== 'string') return false;
  return id.startsWith('LOCAL-PAT-');
};
