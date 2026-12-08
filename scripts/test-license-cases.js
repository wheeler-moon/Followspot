// License cases, end to end: the app's own license code (src/license.js) against a private copy of the license
// server (../spotplot-server) on this Mac, with a throwaway signing key and data folder. Never touches real licenses.
//   node scripts/test-license-cases.js      (prints ALL PASSED)
const crypto = require('crypto'), fs = require('fs'), path = require('path'), { spawn } = require('child_process');
const os = require('os');
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'spotplot-lic-')); const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519');
const PUB = publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
const PASS = crypto.randomBytes(12).toString('hex'), PORT = 47911, URL = 'http://127.0.0.1:' + PORT;
let server;
function startServer() {
  server = spawn('node', ['server.js'], { cwd: path.join(__dirname, '..', '..', 'spotplot-server'), env: { PATH: process.env.PATH, PORT, DATA_PATH: DIR, ADMIN_PASSWORD: PASS, LICENSE_SIGNING_KEY: privateKey.export({ format: 'der', type: 'pkcs8' }).toString('base64') }, stdio: ['ignore', 'pipe', 'pipe'] });
  return new Promise(r => { server.stdout.on('data', d => { if (/running/.test(d)) r(); }); server.stderr.on('data', d => process.stderr.write('[server] ' + d)); });
}
// The app's own license code, with the test key and server
function loadApp(deviceId) {
  let src = fs.readFileSync(path.join(__dirname, '..', 'src', 'license.js'), 'utf8');
  src = src.replace(/import \{ LICENSE_PUBLIC_KEY \} from '\.\/licenseKey';/, `const LICENSE_PUBLIC_KEY = '${PUB}';`)
    .replace("'https://spotplot-server.onrender.com'", `'${URL}'`).replace(/^export /gm, '');
  const store = {};
  const window = { require: m => m === 'electron' ? { ipcRenderer: { sendSync: () => ({ deviceId, appVersion: '1.0.0' }) } } : require(m), dispatchEvent() {} };
  const localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
  return new Function('window', 'localStorage', 'Event', src + '\nreturn { licenseWorks, validateLicense, activateLicense, deactivateLicense, setCachedLicense, getCachedLicense, pastLastDay };')(window, localStorage, class { constructor(t) { this.type = t; } });
}
const post = (p, body, token) => fetch(URL + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: JSON.stringify(body) }).then(r => r.json());
const editLicense = (key, fn) => { const f = DIR + '/licenses.json'; const db = JSON.parse(fs.readFileSync(f)); fn(db.licenses.find(l => l.license_key === key)); fs.writeFileSync(f, JSON.stringify(db)); };
let fails = 0; const check = (name, ok, extra = '') => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (ok ? '' : '  ' + JSON.stringify(extra))); if (!ok) fails++; };

(async () => {
  await startServer();
  const { token } = await post('/admin/login', { password: PASS });
  const created = await post('/admin/create-license', { email: 'tester@example.com', plan: 'standard', name: 'Test Person' }, token);
  const KEY = created.license_key || created.license?.license_key;
  check('admin creates a license', !!KEY, created);
  const A = loadApp('mac-aaaa-1111'), B = loadApp('mac-bbbb-2222'), C = loadApp('mac-cccc-3333');

  let r = await A.activateLicense('SPOT-XXXX-XXXX-XXXX', 'tester@example.com');
  check('wrong key is refused', r && r.success === false && /Invalid/.test(r.reason), r);
  r = await A.activateLicense(KEY, 'someone@else.com');
  check('wrong email is refused', r && r.success === false && /Email/.test(r.reason), r);
  r = await A.activateLicense(KEY, 'TESTER@example.com');
  check('right key + email (any capitals) signs in', r?.success === true && !!r.token, r);
  A.setCachedLicense({ ...r, valid: true, license_key: KEY });
  check('Mac A: license works offline from its signed token', A.licenseWorks(A.getCachedLicense()));
  r = await B.activateLicense(KEY, 'tester@example.com');
  check('second Mac signs in', r?.success === true, r);
  B.setCachedLicense({ ...r, valid: true, license_key: KEY });
  r = await C.activateLicense(KEY, 'tester@example.com');
  check('third Mac gets device_limit', r?.code === 'device_limit', r);
  check('Mac A token copied to Mac C does not work', !C.licenseWorks(A.getCachedLicense()));
  const tampered = { ...A.getCachedLicense(), token: A.getCachedLicense().token.replace(/^./, c => c === 'e' ? 'f' : 'e') };
  check('tampered token does not work', !A.licenseWorks(tampered));
  r = await A.deactivateLicense(KEY);
  check('sign out on Mac A is confirmed', r === true, r);
  r = await C.activateLicense(KEY, 'tester@example.com');
  check('after A signs out, Mac C can sign in', r?.success === true, r);
  C.setCachedLicense({ ...r, valid: true, license_key: KEY });

  r = await B.validateLicense(KEY);
  check('validate: active license is valid with a token', r?.valid === true && !!r.token, r);

  editLicense(KEY, l => { l.expires_at = new Date(Date.now() + 3 * 86400000).toISOString(); });
  r = await B.validateLicense(KEY);
  B.setCachedLicense({ ...r, license_key: KEY });
  check('validate: license with an end date sends expires_at', r?.valid === true && !!r.expires_at, r);

  editLicense(KEY, l => { l.expires_at = new Date(Date.now() - 86400000).toISOString(); });
  r = await B.validateLicense(KEY);
  check('ended license: code expired', r?.valid === false && r.code === 'expired', r);

  editLicense(KEY, l => { delete l.expires_at; l.status = 'revoked'; });
  r = await B.validateLicense(KEY);
  check('turned-off license: code revoked', r?.valid === false && r.code === 'revoked', r);
  r = await C.activateLicense(KEY, 'tester@example.com');
  check('turned-off license cannot sign in again', r?.success === false && r.code === 'revoked', r);

  // Offline: a token whose end has passed stops working without the server
  const expiredTok = (() => { const body = Buffer.from(JSON.stringify({ v: 1, key: KEY, device: 'mac-bbbb-2222', until: Date.now() - 1000, at: Date.now() })).toString('base64url'); return body + '.' + crypto.sign(null, Buffer.from(body), privateKey).toString('base64url'); })();
  check('offline: signed end date in the past stops it', !B.licenseWorks({ valid: true, license_key: KEY, token: expiredTok }));

  server.kill(); await new Promise(r => setTimeout(r, 300));
  r = await C.validateLicense(KEY);
  check('server unreachable: validate returns null (not "invalid")', r === null, r);
  check('server unreachable: signed-in Mac keeps working', C.licenseWorks(C.getCachedLicense()));
  r = await C.deactivateLicense(KEY);
  check('server unreachable: sign out is not confirmed (license kept)', r !== true, r);

  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); server && server.kill(); process.exit(1); });
