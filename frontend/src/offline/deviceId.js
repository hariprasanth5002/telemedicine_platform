/**
 * Generates and persists a stable client device ID in localStorage.
 */
export const getDeviceId = () => {
  let deviceId = localStorage.getItem('telemed_device_id');
  if (!deviceId) {
    const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(8)))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
    deviceId = `DEV-${Date.now()}-${randomHex}`;
    localStorage.setItem('telemed_device_id', deviceId);
  }
  return deviceId;
};

export default getDeviceId;
