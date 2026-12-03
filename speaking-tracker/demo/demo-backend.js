/* demo-backend.js — BROWSER-ONLY DEMO. Runs the real backend/Code.gs inside the page with tiny stand-ins for Google Sheets,
 * Drive and Apps Script services, and keeps all data in this browser's localStorage. No Google account, no real student data.
 * Requests from js/api.js to DEMO_URL are answered here (fetch is intercepted only for that URL). Never shipped to the real site. */
(function () {
  'use strict';
  const DEMO_URL = 'https://demo.levelup.local/api';
  const KEY = 'lu.demo.db.v2';   // v2 (03/12/2026): one sample student only
  window.LU_CONFIG = { API_URL: DEMO_URL, APP_NAME: 'Level Up IELTS Speaking Tracker — DEMO', LOGO_SRC: 'img/logo.svg', TOTAL_WEEKS: 15, REQUEST_TIMEOUT_MS: 60000, AUTOSYNC_IDLE_MS: 0 };

  /* ---- SHA-256 / HMAC (synchronous, as Apps Script's Utilities are) ---- */
  const K = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  function sha256(bytes) {
    const l = bytes.length, n = ((l + 9 + 63) >> 6) << 6, m = new Uint8Array(n); m.set(bytes); m[l] = 0x80;
    const bits = l * 8; for (let i = 0; i < 4; i++) m[n - 1 - i] = (bits >>> (8 * i)) & 255; m[n - 5] = Math.floor(bits / 4294967296) & 255;
    const H = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]), W = new Uint32Array(64);
    const r = (x, s) => (x >>> s) | (x << (32 - s));
    for (let o = 0; o < n; o += 64) {
      for (let i = 0; i < 16; i++) W[i] = (m[o + 4 * i] << 24) | (m[o + 4 * i + 1] << 16) | (m[o + 4 * i + 2] << 8) | m[o + 4 * i + 3];
      for (let i = 16; i < 64; i++) { const a = W[i - 15], b = W[i - 2]; W[i] = (W[i - 16] + (r(a, 7) ^ r(a, 18) ^ (a >>> 3)) + W[i - 7] + (r(b, 17) ^ r(b, 19) ^ (b >>> 10))) | 0; }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) | 0, t2 = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
    }
    const out = new Uint8Array(32); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) out[4 * i + j] = (H[i] >>> (24 - 8 * j)) & 255;
    return out;
  }
  const utf8 = s => new TextEncoder().encode(String(s));
  function hmac(msg, key) {
    let k = utf8(key); if (k.length > 64) k = sha256(k);
    const kp = new Uint8Array(64); kp.set(k);
    const ip = kp.map(x => x ^ 0x36), op = kp.map(x => x ^ 0x5c), mm = utf8(msg);
    const inner = new Uint8Array(64 + mm.length); inner.set(ip); inner.set(mm, 64);
    const ih = sha256(inner), outer = new Uint8Array(96); outer.set(op); outer.set(ih, 64);
    return sha256(outer);
  }
  const signed = u8 => Array.from(u8, x => (x > 127 ? x - 256 : x));
  const b64FromBytes = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.slice(i, i + 0x8000).map(x => (x < 0 ? x + 256 : x))); return btoa(s); };
  const bytesFromB64 = b => { const bin = atob(b), out = new Array(bin.length); for (let i = 0; i < bin.length; i++) { const c = bin.charCodeAt(i); out[i] = c > 127 ? c - 256 : c; } return out; };

  /* ---- persistent store ---- */
  let db = null;
  function fresh() { return { v: 1, sheets: {}, formats: {}, props: { SHEET_ID: 'demo-sheet', TEACHER_PASSCODE: 'levelup-demo' }, drive: { n: 0, files: {}, folders: {} }, cache: {} }; }
  let mem = null;          // used when the browser blocks localStorage (data then lasts until the page is closed)
  function load() { try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = mem; } if (!db) { db = fresh(); seed(); save(); } }
  function save() { mem = db; try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) { console.warn('Demo storage unavailable or full: changes are kept only until the page is closed.'); } }

  /* ---- Sheets stand-in (same behaviour as tools/gas-sim.js) ---- */
  class Range {
    constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
    getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sh.get(this.r + i, this.c + j)); o.push(row); } return o; }
    setValues(v) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh.set(this.r + i, this.c + j, v[i][j]); return this; }
    setNumberFormat(f) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh.fmt(this.r + i, this.c + j, f); return this; }
    setNumberFormats(a) { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh.fmt(this.r + i, this.c + j, a[i][j]); return this; }
    setFontWeight() { return this; }
  }
  class Sheet {
    constructor(name) { this.name = name; if (!db.sheets[name]) db.sheets[name] = []; if (!db.formats[name]) db.formats[name] = {}; }
    get cells() { return db.sheets[this.name]; }
    get(r, c) { const v = (this.cells[r - 1] || [])[c - 1]; return v === undefined || v === null ? '' : v; }
    fmt(r, c, f) { db.formats[this.name][r + ':' + c] = f; }
    set(r, c, v) {
      const f = db.formats[this.name][r + ':' + c] || 'General';
      if (f === '@' && (typeof v === 'boolean' || typeof v === 'number')) v = typeof v === 'boolean' ? String(v).toUpperCase() : String(v);
      if (v instanceof Date) v = v.toISOString();
      while (this.cells.length < r) this.cells.push([]);
      const row = this.cells[r - 1]; while (row.length < c) row.push(''); row[c - 1] = v;
    }
    getLastRow() { for (let i = this.cells.length; i >= 1; i--) if ((this.cells[i - 1] || []).some(x => x !== '' && x !== undefined && x !== null)) return i; return 0; }
    getLastColumn() { return this.cells.reduce((m, r) => Math.max(m, r.length), 0); }
    getMaxColumns() { return 50; }
    insertColumnsAfter() {}
    getRange(r, c, nr, nc) { return new Range(this, r, c, nr || 1, nc || 1); }
    deleteRow(r) { this.cells.splice(r - 1, 1); }
    setFrozenRows() {}
  }
  const ss = { getSheetByName: n => (db.sheets[n] ? new Sheet(n) : null), insertSheet: n => new Sheet(n) };
  const fileObj = f => ({ getId: () => f.id, getName: () => f.name, getBlob: () => ({ getBytes: () => bytesFromB64(f.b64), getContentType: () => f.mime }), setTrashed: t => { f.trashed = !!t; return fileObj(f); }, makeCopy: () => fileObj(f), getUrl: () => '#' });
  const folderObj = id => ({ getId: () => id, getUrl: () => '#', createFile: blob => { const f = { id: 'file-' + (++db.drive.n), b64: b64FromBytes(blob._bytes), mime: blob._mime, name: blob._name }; db.drive.files[f.id] = f; return fileObj(f); } });
  const services = {
    SpreadsheetApp: { openById: () => ss },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => (k in db.props ? db.props[k] : null), setProperty: (k, v) => { db.props[k] = String(v); } }) },
    CacheService: { getScriptCache: () => ({ get: k => { const e = db.cache[k]; return e && e.exp > Date.now() ? e.v : null; }, put: (k, v, t) => { db.cache[k] = { v: v, exp: Date.now() + (t || 600) * 1000 }; }, remove: k => { delete db.cache[k]; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock() { return true; }, releaseLock() {} }) },
    Utilities: {
      DigestAlgorithm: { SHA_256: 'sha256' },
      computeHmacSha256Signature: (m, k) => signed(hmac(m, k)),
      computeDigest: (alg, s) => signed(sha256(utf8(s))),
      getUuid: () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2) + String(Date.now())),
      sleep() {}, base64Decode: s => bytesFromB64(String(s)), base64Encode: b => b64FromBytes(b),
      newBlob: (bytes, mime, name) => ({ _bytes: bytes, _mime: mime, _name: name }),
      formatDate: d => new Date(d).toISOString().slice(0, 19).replace(/[-:]/g, '').replace('T', '-')
    },
    ContentService: { MimeType: { JSON: 'application/json' }, createTextOutput: s => ({ _s: s, setMimeType() { return this; }, getContent() { return this._s; } }) },
    Logger: { log() {} },
    DriveApp: {
      getFileById: id => { const f = db.drive.files[id]; if (!f) throw new Error('No file'); return fileObj(f); },
      getFolderById: id => { if (!db.drive.folders[id]) throw new Error('No folder'); return folderObj(id); },
      createFolder: name => { const id = 'folder-' + (++db.drive.n); db.drive.folders[id] = { name: name }; return folderObj(id); }
    }
  };
  const backend = window.__LU_CODE_GS(services);       // demo/code-gs.js (generated from backend/Code.gs)

  function seed() {
    const S = window.__LU_DEMO_SEED, H = backend.HEADERS, F = backend.NUMBER_FORMATS;
    Object.keys(H).forEach(name => {
      const sh = ss.insertSheet(name); sh.getRange(1, 1, 1, H[name].length).setValues([H[name]]);
      (S[name] || []).forEach((o, i) => H[name].forEach((h, c) => { sh.fmt(i + 2, c + 1, F[h] || '@'); const v = o[h]; sh.set(i + 2, c + 1, v === undefined || v === null ? '' : v); }));
    });
  }
  load();
  window.LU_DEMO = {
    reset() { mem = null; try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } try { Object.keys(sessionStorage).forEach(k => { if (k.indexOf('lu.') === 0) sessionStorage.removeItem(k); }); Object.keys(localStorage).forEach(k => { if (k.indexOf('lu.') === 0) localStorage.removeItem(k); }); } catch (e) { /* ignore */ } location.hash = ''; location.reload(); },
    call(raw) { load(); const out = backend.doPost({ postData: { contents: raw } }).getContent(); save(); return out; }
  };
  const realFetch = window.fetch.bind(window);
  window.fetch = function (url, opts) {
    if (String(url) !== DEMO_URL) return realFetch(url, opts);
    return new Promise(resolve => setTimeout(() => {
      let body; try { body = window.LU_DEMO.call(opts && opts.body); } catch (e) { console.error(e); body = JSON.stringify({ ok: false, error: { code: 'SERVER', message: 'Demo error' } }); }
      resolve(new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }, 120));
  };

  /* ---- demo banner ---- */
  document.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div'); bar.className = 'demo-bar';
    bar.innerHTML = '<b>BẢN DEMO</b><span>Dữ liệu chỉ lưu trên trình duyệt này, không dùng Google Sheet thật.</span>' +
      '<span>Giáo viên: <code>levelup-demo</code></span><span>Học viên mẫu: <code>LU-DEMO-7K3Q</code></span>' +
      '<button type="button" id="demo-reset">Xoá dữ liệu demo</button>';
    document.body.appendChild(bar);
    document.getElementById('demo-reset').addEventListener('click', async () => {
      const yes = window.LU && LU.confirm ? await LU.confirm({ title: 'Xoá toàn bộ dữ liệu demo?', body: 'Bài nộp, feedback và tiến độ thử nghiệm trên trình duyệt này sẽ bị xoá.', ok: 'Xoá', danger: true }) : true;
      if (yes) window.LU_DEMO.reset();
    });
  });
})();
