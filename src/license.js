import { LICENSE_PUBLIC_KEY } from './licenseKey';

const { ipcRenderer } = window.require('electron');
const crypto = window.require('crypto');
const { Buffer } = window.require('buffer');

const LICENSE_CACHE_KEY = 'spotplot_license';
const SERVER_URL = 'https://spotplot-server.onrender.com';

export function getCachedLicense() {
  try {
    const cached = localStorage.getItem(LICENSE_CACHE_KEY);
    if (!cached) return null;
    return JSON.parse(cached);
  } catch(e) { return null; }
}

// Screens showing account details (the Home screen's name) listen for this to refresh
export const ACCOUNT_CHANGED_EVENT = 'spotplot-account-changed';

export function setCachedLicense(data) {
  try {
    localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify({
      ...data,
      cached_at: new Date().toISOString(),
    }));
  } catch(e) {}
  window.dispatchEvent(new Event(ACCOUNT_CHANGED_EVENT));
}

// What the server signed about this license: { key, device, until } (until = the moment it stops working, ms,
// any grace included; null = no end date). null when there isn't one, or it wasn't signed by the server for this
// license on this Mac.
let publicKey;
function signedLicense(cached) {
  try {
    if (!cached?.token || !LICENSE_PUBLIC_KEY) return null;
    if (!publicKey) publicKey = crypto.createPublicKey({ key: Buffer.from(LICENSE_PUBLIC_KEY, 'base64'), format: 'der', type: 'spki' });
    const [body, signature] = cached.token.split('.');
    if (!crypto.verify(null, Buffer.from(body), publicKey, Buffer.from(signature, 'base64url'))) return null;
    const signed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    return signed.v === 1 && signed.key === cached.license_key && signed.device === device().device_id ? signed : null;
  } catch (e) { return null; }
}

// Licenses saved before signing (0.5.1 and earlier) have no signature until the server is next reached. All of
// them end with the beta, so they're accepted unsigned until then and never after.
const UNSIGNED_UNTIL = Date.parse('2027-01-09T05:00:00Z');

// Can SpotPlot run on the license saved on this Mac (without asking the server)?
export function licenseWorks(cached) {
  if (cached?.valid !== true) return false;
  const signed = signedLicense(cached);
  if (signed) return signed.until === null || Date.now() < signed.until;
  if (cached.token && LICENSE_PUBLIC_KEY) return false;
  return Date.now() < UNSIGNED_UNTIL && !pastLastDay(cached);
}

// Past its end date, for a license that won't renew (beta, complimentary, canceled)
export function pastLastDay(cached) {
  return !!cached?.expires_at && !cached.renews_at && !cached.payment_failed && Date.now() >= new Date(cached.expires_at).getTime();
}

// The last day a license works, e.g. "Dec 31, 2026" (end dates are whole days, New York time)
export function lastDayText(expiresAt) {
  if (!expiresAt) return '';
  return new Date(new Date(expiresAt).getTime() - 1).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'America/New_York' });
}

// The beta's last day (moved from Dec 31 to Jan 8), for free licenses that end with it
export function isBetaEnd(plan, lastDay) {
  return ['beta', 'comped'].includes(plan) && ['Dec 31, 2026', 'Jan 8, 2027'].includes(lastDay);
}

// This Mac's anonymous ID and SpotPlot version, sent with every license check (2-Mac limit)
let deviceInfo = null;
function device() {
  if (!deviceInfo) {
    const info = ipcRenderer.sendSync('get-device-info');
    deviceInfo = { device_id: info.deviceId, app_version: info.appVersion };
  }
  return deviceInfo;
}

// The person's name (Home screen, Settings → Account). Kept in the license cache; a name typed on this
// Mac waits in NAME_PENDING_KEY until the license server has it (sent with the next check).
const NAME_PENDING_KEY = 'spotplot_name_pending';
export function getMyName() {
  try { return localStorage.getItem(NAME_PENDING_KEY) || getCachedLicense()?.name || ''; } catch (e) { return ''; }
}
export function setMyName(name) {
  const clean = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  if (!clean) return '';
  try {
    localStorage.setItem(NAME_PENDING_KEY, clean);
    const cached = getCachedLicense();
    if (cached) localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify({ ...cached, name: clean }));
  } catch (e) {}
  window.dispatchEvent(new Event(ACCOUNT_CHANGED_EVENT));
  if (getCachedLicense()?.license_key) validateLicense(getCachedLicense().license_key);   // tell the server now if it's reachable
  return clean;
}

export async function validateLicense(licenseKey) {
  try {
    const pending = (() => { try { return localStorage.getItem(NAME_PENDING_KEY); } catch (e) { return null; } })();
    const response = await fetch(SERVER_URL + '/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ license_key: licenseKey, ...device(), ...(pending ? { name: pending } : {}) }),
      signal: AbortSignal.timeout(15000),   // a stuck connection (hotel Wi-Fi) counts as not reached
    });
    const result = await response.json();
    if (typeof result?.valid !== 'boolean') return null;   // an error page, not an answer about the license
    // The server has the new name now (an older server ignores it: keep showing ours)
    if (pending && result?.valid) { try { if (result.name === pending) localStorage.removeItem(NAME_PENDING_KEY); } catch (e) {} }
    if (result?.valid && !result.name && pending) result.name = pending;
    return result;
  } catch(e) {
    console.error('Validation error:', e);
    return null;
  }
}

export async function activateLicense(licenseKey, email, name) {
  try {
    const response = await fetch(SERVER_URL + '/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ license_key: licenseKey, email, ...(name ? { name } : {}), ...device() }),
    });
    const data = await response.json();
    return data;
  } catch(e) {
    return null;
  }
}
// Settings → Sign Out: takes this Mac off the license on the server, so its slot is
// free for another Mac. Returns true only when the server confirmed it.
export async function deactivateLicense(licenseKey) {
  try {
    const response = await fetch(SERVER_URL + '/deactivate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ license_key: licenseKey, device_id: device().device_id }),
    });
    const data = await response.json();
    return !!data?.success;
  } catch(e) {
    return false;
  }
}
