#!/usr/bin/env node
'use strict';
/* BIKE DEALER CAR CORNER — application server
   Serves the web app and its API from one process, with one SQLite database file.
   Requires Node.js 22.13 or newer (no other software and no npm packages). */
const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');

const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 13)) { console.error(`Node.js 22.13 or newer is required (this is ${process.versions.node}).`); process.exit(1); }

const VERSION = '2.0.0';
const clock = require('./lib/clock');
const config = require('./lib/config');
const Store = require('./lib/store');
const Auth = require('./lib/auth');
const A = require('./lib/access');
const R = require('./lib/rules');
const S = require('./shared/sync-core');

function createApp(cfg = config.load()) {
  const store = Store.open(cfg);
  const auth = Auth.create(store, cfg);
  const log = (...a) => console.log(new Date(clock.now()).toISOString(), ...a);
  const pad = (n, w) => String(n).padStart(w, '0');

  /* ---------- first start: create the Admin's one-time password ---------- */
  function ensureInitialAdmin() {
    const admins = A.accounts(store.doc).filter((a) => a.role === 'admin');
    if (admins.some((a) => auth.credential(a.id))) return null;
    const admin = admins[0] || A.BOOTSTRAP_ADMIN;
    let pw = cfg.initialAdminPassword;
    if (!pw || auth.policyError(pw, admin.username)) pw = auth.tempPassword();
    auth.setPassword(admin.id, pw, { mustChange: true });
    const file = path.join(cfg.dataDir, 'INITIAL-ADMIN-PASSWORD.txt');
    fs.writeFileSync(file, `BIKE DEALER CAR CORNER — first sign-in\r\n\r\nUsername: ${admin.username}\r\nOne-time password: ${pw}\r\n\r\nYou will be asked to choose a new password at the first sign-in.\r\nThis file is deleted automatically once the password has been changed.\r\n`, { mode: 0o600 });
    store.audit('initial_admin_password_created', { userId: admin.id, username: admin.username });
    return { username: admin.username, password: pw, file };
  }
  const initial = ensureInitialAdmin();

  /* ---------- server-side changes to the dataset (sign-ins, password requests) ---------- */
  function serverCommit(build) {
    const doc = store.doc; if (!doc) return;
    const seq = { ...((doc.meta || {}).seq || {}) }; const changes = [];
    build({ doc, seq, changes, now: clock.iso() });
    if (!changes.length) return;
    changes.push({ op: 'put', path: 'meta', value: { ...(doc.meta || {}), seq } });
    store.commit(changes);
  }
  const activityOp = (seq, entry, actor) => { seq.activity = (+seq.activity || 0) + 1; const id = `ACT-${pad(seq.activity, 6)}`; return { op: 'put', path: S.join(['activity', id]), front: true, value: { id, ts: clock.iso(), by: actor.name, byId: actor.id, rmId: '', dealerId: '', chassis: '', prev: '', next: '', remarks: '', ...entry } }; };

  /* ---------- daily maintenance: done once per day by the server, before any data is served ----------
     Locks the previous days' vehicle verifications (read-only after midnight Sri Lanka time), clears old
     remark drafts and expires password requests left without action for 7 days. */
  let maintainedFor = null;
  function dailyMaintenance() {
    const today = R.todayISO(); if (maintainedFor === today || !store.doc) return;
    maintainedFor = today;
    serverCommit(({ doc, seq, changes, now }) => {
      const sys = { id: 'SYSTEM', name: 'System' };
      Object.keys(doc.verifDrafts || {}).filter((d) => d < today).forEach((d) => Object.keys(doc.verifDrafts[d] || {}).forEach((vid) => changes.push({ op: 'del', path: S.join(['verifDrafts', d, vid]) })));
      Object.keys(doc.verifications || {}).filter((d) => d < today).sort().forEach((d) => Object.entries(doc.verifications[d] || {}).forEach(([vid, r]) => {
        if (!r || r.locked) return;
        changes.push({ op: 'put', path: S.join(['verifications', d, vid]), value: { ...r, locked: true, lockedAt: now } });
        changes.push(activityOp(seq, { action: 'Verification record locked', rmId: r.rm || '', dealerId: r.dealerId || '', chassis: r.chassis || '', leadDay: d, prev: r.available ? 'Available' : 'Not Available', next: 'Locked (read-only)', remarks: 'Reporting date ended at midnight Sri Lanka time' }, sys));
      }));
      const week = clock.now() - 7 * 86400000;
      (((doc.settings || {}).pwRequests) || []).forEach((r) => { if (r && r.status === 'Pending' && Date.parse(r.at) < week) changes.push({ op: 'put', path: S.join(['settings', 'pwRequests', r.id]), value: { ...r, status: 'Expired', history: [...(r.history || []), { at: now, status: 'Expired', by: 'System', note: 'No action within 7 days' }] } }); });
    });
  }

  /* ---------- HTTP helpers ---------- */
  const isSecure = (req) => !!req.socket.encrypted || (cfg.trustProxy && String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https');
  const clientIp = (req) => (cfg.trustProxy && req.headers['x-forwarded-for'] ? String(req.headers['x-forwarded-for']).split(',')[0].trim() : req.socket.remoteAddress) || '';
  const cookies = (req) => Object.fromEntries(String(req.headers.cookie || '').split(';').map((c) => c.trim().split('=')).filter((x) => x[0]).map(([k, ...v]) => [k, decodeURIComponent(v.join('='))]));
  const COOKIE = 'bdcc_sid';
  const cookieFlags = (req) => `Path=/; HttpOnly; SameSite=Strict${cfg.cookieSecure === 'true' || (cfg.cookieSecure === 'auto' && isSecure(req)) ? '; Secure' : ''}`;
  function setCookie(req, res, token, sess) { res.setHeader('Set-Cookie', `${COOKIE}=${token}; ${cookieFlags(req)}${sess.remember ? `; Max-Age=${Math.floor((sess.expires - clock.now()) / 1000)}` : ''}`); }
  const clearCookie = (req, res) => res.setHeader('Set-Cookie', `${COOKIE}=; ${cookieFlags(req)}; Max-Age=0`);
  function securityHeaders(req, res) {
    const fonts = cfg.googleFonts ? ' https://fonts.googleapis.com' : ''; const fontSrc = cfg.googleFonts ? ' https://fonts.gstatic.com' : '';
    res.setHeader('Content-Security-Policy', `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'${fonts}; font-src 'self' data:${fontSrc}; img-src 'self' data: blob:; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`);
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('X-Frame-Options', 'DENY'); res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()'); res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    if (isSecure(req)) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
  }
  function send(req, res, code, obj) {
    let body = Buffer.from(JSON.stringify(obj));
    res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store');
    if (body.length > 2048 && /\bgzip\b/.test(req.headers['accept-encoding'] || '')) { body = zlib.gzipSync(body); res.setHeader('Content-Encoding', 'gzip'); }
    res.writeHead(code); res.end(body);
  }
  const fail = (req, res, code, message, extra = {}) => send(req, res, code, { error: message, ...extra });
  function readJson(req, limitMb) {
    return new Promise((resolve, reject) => {
      const limit = limitMb * 1024 * 1024; let size = 0; const chunks = [];
      req.on('data', (c) => { size += c.length; if (size > limit) { reject(Object.assign(new Error('The request is too large.'), { status: 413 })); req.destroy(); } else chunks.push(c); });
      req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch { reject(Object.assign(new Error('Invalid request.'), { status: 400 })); } });
      req.on('error', reject);
    });
  }
  /* Requests that change something must come from this site's own pages */
  function sameOrigin(req) {
    if (req.headers['x-bdcc'] !== '1') return false;
    if (!/^application\/json/i.test(req.headers['content-type'] || '')) return false;
    const origin = req.headers.origin; if (!origin) return true;
    const host = (cfg.trustProxy && req.headers['x-forwarded-host']) || req.headers.host;
    try { const o = new URL(origin); return o.host === host || (cfg.publicUrl && o.origin === new URL(cfg.publicUrl).origin); } catch { return false; }
  }
  function who(req) {
    const s = auth.session(cookies(req)[COOKIE]); if (!s) return null;
    const acct = A.account(store.doc, s.user_id);
    if (!acct || A.blockReason(acct)) { auth.endUserSessions(s.user_id); return null; }
    const cred = auth.credential(acct.id);
    return { sess: s, acct, mustChange: !cred || !!cred.must_change };
  }
  const pubUser = (a) => ({ id: a.id, role: a.role, rmId: a.rmId || null, username: a.username, name: a.name });

  /* ---------- static files ---------- */
  const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
  const cache = new Map();
  function serveStatic(req, res, pathname) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); res.end(); return; }
    let rel = decodeURIComponent(pathname); if (rel === '/' || rel === '') rel = '/index.html';
    const file = path.normalize(path.join(cfg.publicDir, rel));
    if (!file.startsWith(cfg.publicDir + path.sep)) { res.writeHead(403); res.end(); return; }
    let st; try { st = fs.statSync(file); } catch { st = null; }
    if (!st || !st.isFile()) { if (!path.extname(rel)) return serveStatic(req, res, '/index.html'); res.writeHead(404, { 'Content-Type': 'text/plain' }); res.end('Not found'); return; }
    const etag = `"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
    res.setHeader('ETag', etag); res.setHeader('Cache-Control', rel.startsWith('/vendor/') ? 'public, max-age=604800' : 'no-cache');
    res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
    if (req.headers['if-none-match'] === etag) { res.writeHead(304); res.end(); return; }
    const gz = /\bgzip\b/.test(req.headers['accept-encoding'] || '') && /^(text|application\/json|image\/svg)/.test(res.getHeader('Content-Type'));
    const key = `${file}|${etag}|${gz}`; let body = cache.get(key);
    if (!body) {
      body = fs.readFileSync(file);
      if (!cfg.googleFonts && rel === '/index.html') body = Buffer.from(body.toString('utf8').split('\n').filter((l) => !/fonts\.(googleapis|gstatic)\.com/.test(l)).join('\n'));
      if (gz) body = zlib.gzipSync(body); if (body.length < 8 * 1024 * 1024) cache.set(key, body);
    }
    if (gz) res.setHeader('Content-Encoding', 'gzip');
    res.writeHead(200); res.end(req.method === 'HEAD' ? undefined : body);
  }

  /* ---------- API ---------- */
  async function api(req, res, p, url) {
    const ip = clientIp(req); const method = req.method;
    if (method !== 'GET' && !sameOrigin(req)) return fail(req, res, 403, 'This request was blocked. Please reload the page.');
    if (p === '/api/health') return send(req, res, 200, { ok: true, version: VERSION });
    if (p === '/api/public' && method === 'GET') { const d = store.doc || {}; return send(req, res, 200, { version: VERSION, stats: { dealers: (d.dealers || []).length, rms: (d.rms || []).length, vehicles: (d.vehicles || []).length } }); }

    if (p === '/api/login' && method === 'POST') {
      const body = await readJson(req, 1);
      if (auth.ipBlocked(ip)) { store.audit('login_blocked_ip', { ip }); return fail(req, res, 429, 'Too many sign-in attempts from this device. Please wait 15 minutes and try again.'); }
      const acct = A.findLogin(store.doc, body.username);
      const generic = 'Incorrect username or password. Please check your details and try again.';
      if (!acct) { auth.burnTime(String(body.password || '')); auth.ipFail(ip); store.audit('login_failed', { username: String(body.username || '').slice(0, 80), ip, detail: 'unknown user' }); return fail(req, res, 401, generic); }
      const r = auth.checkPassword(acct.id, String(body.password || ''));
      if (r.error === 'locked') { auth.ipFail(ip); store.audit(r.justLocked ? 'account_locked' : 'login_locked', { userId: acct.id, username: acct.username, ip }); return fail(req, res, 423, `Too many failed attempts. This account is locked for ${cfg.lockMinutes} minutes. The Admin can unlock it sooner.`); }
      if (r.error) { auth.ipFail(ip); store.audit('login_failed', { userId: acct.id, username: acct.username, ip, detail: 'wrong password' }); return fail(req, res, 401, generic); }
      const reason = A.blockReason(acct);
      if (reason) { store.audit('login_refused', { userId: acct.id, username: acct.username, ip, detail: reason }); return fail(req, res, 403, reason); }
      auth.ipClear(ip);
      const sess = auth.startSession(acct.id, { remember: !!body.remember, ip, ua: req.headers['user-agent'] });
      setCookie(req, res, sess.token, sess);
      serverCommit(({ doc, seq, changes, now }) => {
        const u = (doc.users || []).find((x) => x && x.id === acct.id);
        if (u) changes.push({ op: 'put', path: S.join(['users', u.id]), value: { ...u, lastLogin: now } });
        if (acct.role === 'rm') changes.push(activityOp(seq, { action: 'Signed in', rmId: acct.rmId, next: `Signed in as ${acct.username}` }, acct));
      });
      store.audit('login', { userId: acct.id, username: acct.username, ip });
      const mustChange = !!r.mustChange;
      return send(req, res, 200, { user: pubUser(acct), mustChange, ...(mustChange ? {} : { rev: store.rev, state: A.view(store.doc, acct) }) });
    }
    if (p === '/api/forgot' && method === 'POST') {
      const body = await readJson(req, 1);
      const msg = 'If an active account matches these details, the Admin has been notified and will contact you with a temporary password.';
      if (auth.ipBlocked(ip)) return send(req, res, 200, { message: msg });
      const acct = A.findLogin(store.doc, body.identifier);
      if (acct && !A.blockReason(acct) && store.doc) {
        const open = (((store.doc.settings || {}).pwRequests) || []).some((x) => x && x.userId === acct.id && ['Pending', 'Approved'].includes(x.status));
        if (!open) {
          serverCommit(({ doc, seq, changes, now }) => {
            seq.pw = (+seq.pw || 0) + 1; const id = `PR-${pad(seq.pw, 4)}`;
            changes.push({ op: 'put', path: S.join(['settings', 'pwRequests', id]), front: true, value: { id, userId: acct.id, name: acct.name, username: acct.username, role: acct.role, at: now, status: 'Pending', source: 'Login page', history: [{ at: now, status: 'Pending', by: acct.name, note: 'Submitted from the sign-in page' }] } });
            changes.push(activityOp(seq, { action: 'Password reset requested', rmId: acct.rmId || '', next: `${id} · ${acct.name} (${acct.username})`, remarks: 'Login page' }, acct));
            const t = (((doc.settings || {}).templates) || []).find((x) => x && x.key === 'pw_request');
            if (t && t.active !== false) (doc.users || []).filter((u) => u && u.type === 'admin' && u.status !== 'inactive').forEach((u) => {
              seq.notif = (+seq.notif || 0) + 1; const nid = `NT-${pad(seq.notif, 6)}`;
              const fill = (s) => String(s || '').replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => ({ rm_name: acct.name, reporting_date: R.todayISO() }[k] || m));
              changes.push({ op: 'put', path: S.join(['notifs', nid]), front: true, value: { id: nid, key: 'pw_request', type: t.type, title: fill(t.title), body: fill(t.body), to: u.id, at: now, channel: 'inapp', status: 'Delivered in-app', test: false, read: false } });
            });
          });
          store.audit('forgot_password', { userId: acct.id, username: acct.username, ip });
        }
      }
      return send(req, res, 200, { message: msg });
    }

    dailyMaintenance();
    const me = who(req);
    if (p === '/api/logout' && method === 'POST') { if (me) { auth.endSession(cookies(req)[COOKIE]); store.audit('logout', { userId: me.acct.id, username: me.acct.username, ip }); } clearCookie(req, res); return send(req, res, 200, { ok: true }); }
    if (!me && p === '/api/session' && method === 'GET') return send(req, res, 200, { user: null, version: VERSION });
    if (!me) { clearCookie(req, res); return fail(req, res, 401, 'Your session has ended. Please sign in again.', { signedOut: true }); }
    const { acct } = me;
    if (p === '/api/session' && method === 'GET') return send(req, res, 200, { user: pubUser(acct), mustChange: me.mustChange, version: VERSION });
    if (p === '/api/me/password' && method === 'POST') {
      const body = await readJson(req, 1); const cred = auth.credential(acct.id);
      if (!cred || !auth.verifyPassword(String(body.current || ''), cred.hash)) { store.audit('password_change_failed', { userId: acct.id, username: acct.username, ip }); return fail(req, res, 400, 'The current password is not correct.', { field: 'current' }); }
      const next = String(body.next || ''); const err = auth.policyError(next, acct.username);
      if (err) return fail(req, res, 400, err, { field: 'next' });
      if (auth.verifyPassword(next, cred.hash)) return fail(req, res, 400, 'Choose a password different from the current one.', { field: 'next' });
      auth.setPassword(acct.id, next, { mustChange: false });
      auth.endUserSessions(acct.id, me.sess.sid);
      const f = path.join(cfg.dataDir, 'INITIAL-ADMIN-PASSWORD.txt'); if (acct.role === 'admin' && fs.existsSync(f)) fs.unlinkSync(f);
      serverCommit(({ seq, changes }) => changes.push(activityOp(seq, { action: 'Password changed', rmId: acct.rmId || '', next: `${acct.name} (${acct.username})`, remarks: 'Other sessions signed out' }, acct)));
      store.audit('password_changed', { userId: acct.id, username: acct.username, ip });
      return send(req, res, 200, { ok: true, rev: store.rev, state: A.view(store.doc, acct) });
    }
    if (me.mustChange) return fail(req, res, 403, 'Please choose a new password first.', { mustChange: true });

    if (p === '/api/state' && method === 'GET') return send(req, res, 200, { rev: store.rev, state: A.view(store.doc, acct) });
    if (p === '/api/changes' && method === 'GET') { const since = Number(url.searchParams.get('since')); const ch = A.changes(store, acct, since); return send(req, res, 200, { rev: store.rev, ...ch }); }
    if (p === '/api/sync' && method === 'POST') {
      const body = await readJson(req, cfg.maxBodyMb);
      if (!Array.isArray(body.ops)) return fail(req, res, 400, 'Invalid request.');
      if (body.ops.length > 200000) return fail(req, res, 413, 'Too many changes in one request.');
      const before = store.rev;
      const out = A.applySync(store, acct, body.ops, { ip });
      if (out.bulk && store.hasData()) { try { store.backup('before-bulk-change'); } catch (e) { log('backup failed', e.message); } }
      if (out.commit.length) store.commit(out.commit);
      out.afterCommit.forEach((x) => { if (x.deleteUser) { auth.deleteCredential(x.deleteUser); store.audit('user_deleted', { userId: acct.id, username: acct.username, ip, detail: x.deleteUser }); } });
      const real = out.rejected.filter((x) => !x.conflict);
      if (real.length && acct.role !== 'admin') store.audit('change_refused', { userId: acct.id, username: acct.username, ip, detail: real.map((x) => `${x.path.replace(/\u001f/g, '/')}: ${x.message}`).join(' | ') });
      return send(req, res, 200, { rev: store.rev, stale: Number(body.rev) < before, records: out.records, renamed: out.renamed, rejected: out.rejected });
    }

    /* ---- Admin-only ---- */
    if (!p.startsWith('/api/admin/')) return fail(req, res, 404, 'Not found.');
    if (acct.role !== 'admin') { store.audit('admin_api_refused', { userId: acct.id, username: acct.username, ip, detail: p }); return fail(req, res, 403, 'Admin access is required.'); }
    if (p === '/api/admin/credentials' && method === 'GET') {
      return send(req, res, 200, { users: auth.credentials().map((c) => ({ userId: c.user_id, hasPassword: true, mustChange: !!c.must_change, locked: !!(c.locked_until && c.locked_until > clock.now()), lockedUntil: c.locked_until, changedAt: c.changed_at })) });
    }
    let m = /^\/api\/admin\/users\/([^/]+)\/(temp-password|unlock)$/.exec(p);
    if (m && method === 'POST') {
      const target = A.account(store.doc, decodeURIComponent(m[1]));
      if (!target || !store.doc) return fail(req, res, 404, 'User not found.');
      if (m[2] === 'unlock') { auth.unlock(target.id); store.audit('account_unlocked', { userId: acct.id, username: acct.username, ip, detail: target.username }); serverCommit(({ seq, changes }) => changes.push(activityOp(seq, { action: 'Account unlocked', rmId: target.rmId || '', next: `${target.name} (${target.username})` }, acct))); return send(req, res, 200, { ok: true, rev: store.rev }); }
      const pw = auth.tempPassword();
      auth.setPassword(target.id, pw, { mustChange: true });
      auth.endUserSessions(target.id, target.id === acct.id ? me.sess.sid : null);
      serverCommit(({ doc, seq, changes, now }) => {
        ((doc.settings || {}).pwRequests || []).filter((x) => x && x.userId === target.id && ['Pending', 'Approved'].includes(x.status)).forEach((x) => {
          changes.push({ op: 'put', path: S.join(['settings', 'pwRequests', x.id]), value: { ...x, status: 'Completed', history: [...(x.history || []), { at: now, status: 'Completed', by: acct.name, note: 'Temporary password issued by the Admin' }] } });
        });
        changes.push(activityOp(seq, { action: 'Temporary password issued', rmId: target.rmId || '', next: `${target.name} (${target.username})`, remarks: 'Must be changed at next sign-in · password not recorded' }, acct));
      });
      store.audit('temp_password_issued', { userId: acct.id, username: acct.username, ip, detail: target.username });
      return send(req, res, 200, { password: pw, username: target.username, rev: store.rev });
    }
    if (p === '/api/admin/system' && method === 'GET') {
      let bytes = 0; try { bytes = fs.statSync(store.file).size; } catch { /* ignore */ }
      return send(req, res, 200, { version: VERSION, node: process.versions.node, rev: store.rev, dbBytes: bytes, lastBackup: store.kv.get('lastBackup'), backups: store.backups().length, keepDays: cfg.backupKeepDays, backupHour: cfg.backupHour });
    }
    if (p === '/api/admin/backup' && method === 'POST') { const f = store.backup('manual'); store.audit('backup', { userId: acct.id, username: acct.username, ip, detail: path.basename(f) }); return send(req, res, 200, { ok: true, lastBackup: store.kv.get('lastBackup') }); }
    if (p === '/api/admin/security-log' && method === 'GET') return send(req, res, 200, { events: store.auditList(500) });
    return fail(req, res, 404, 'Not found.');
  }

  async function handler(req, res) {
    const url = new URL(req.url, 'http://local'); const p = url.pathname;
    securityHeaders(req, res);
    try {
      if (p.startsWith('/api/')) return await api(req, res, p, url);
      return serveStatic(req, res, p);
    } catch (e) {
      if (e.status) return fail(req, res, e.status, e.message);
      log('error', req.method, p, e.stack || e.message);
      return fail(req, res, 500, 'Something went wrong on the server. Please try again.');
    }
  }

  /* ---------- housekeeping: daily backup + session clean-up ---------- */
  function housekeeping() {
    try {
      auth.purge(); dailyMaintenance();
      const hour = +new Intl.DateTimeFormat('en-GB', { timeZone: R.TZ, hour: '2-digit', hourCycle: 'h23' }).format(new Date(clock.now()));
      const last = store.kv.get('lastBackup'); const today = R.todayISO();
      const lastDay = last ? R.isoOf(Date.parse(last.at)) : null;
      if (store.hasData() && hour >= cfg.backupHour && lastDay !== today) { const f = store.backup('daily'); log('daily backup', path.basename(f)); }
    } catch (e) { log('housekeeping failed', e.message); }
  }
  return { cfg, store, auth, handler, initial, housekeeping, version: VERSION };
}

function start() {
  const app = createApp();
  const { cfg } = app;
  if (!fs.existsSync(path.join(cfg.publicDir, 'index.html'))) { console.error(`The web app files are missing from ${cfg.publicDir}.`); process.exit(1); }
  const server = cfg.tlsCert && cfg.tlsKey
    ? https.createServer({ cert: fs.readFileSync(cfg.tlsCert), key: fs.readFileSync(cfg.tlsKey) }, app.handler)
    : http.createServer(app.handler);
  server.requestTimeout = 120000; server.headersTimeout = 30000;
  server.listen(cfg.port, cfg.host, () => {
    console.log(`BIKE DEALER CAR CORNER ${app.version} — listening on ${cfg.tlsCert ? 'https' : 'http'}://${cfg.host}:${cfg.port}`);
    console.log(`Data folder: ${cfg.dataDir}${cfg.configFile ? `  ·  settings: ${cfg.configFile}` : ''}`);
    if (app.initial) {
      console.log('\n================================================================');
      console.log(' FIRST START — Admin sign-in');
      console.log(`   Username:           ${app.initial.username}`);
      console.log(`   One-time password:  ${app.initial.password}`);
      console.log(' You must choose a new password at the first sign-in.');
      console.log(` (Also saved in ${app.initial.file} until then.)`);
      console.log('================================================================\n');
    }
  });
  setInterval(app.housekeeping, 10 * 60000).unref(); setTimeout(app.housekeeping, 5000).unref();
  const stop = () => { server.close(() => { app.store.close(); process.exit(0); }); setTimeout(() => process.exit(0), 5000).unref(); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
  return { app, server };
}

if (require.main === module) start();
module.exports = { createApp, start, VERSION };
