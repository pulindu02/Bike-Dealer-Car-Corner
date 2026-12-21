'use strict';
/* Passwords, sessions and sign-in protection.
   - Passwords are stored only as scrypt hashes (random salt per password); plaintext is never stored or logged.
   - Session tokens are random 256-bit values sent in an HttpOnly, SameSite=Strict cookie; only their
     SHA-256 digest is stored, so a copy of the database cannot be used to sign in.
   - Repeated failures lock the account for a while and slow down the requesting IP address. */
const crypto = require('crypto');
const clock = require('./clock');

const SCRYPT = { N: 32768, r: 8, p: 1, keylen: 64, maxmem: 96 * 1024 * 1024 };
const COMMON = new Set(['password', 'password1', 'password123', 'password1234', 'passw0rd', 'qwerty', 'qwerty123', 'qwertyuiop', '123456789012', '1234567890', 'iloveyou', 'welcome', 'welcome123', 'welcome@123', 'admin', 'admin123', 'admin@123', 'administrator', 'letmein', 'changeme', 'hayleys', 'hayleys123', 'hayleys@123', 'demo@2026', 'srilanka', 'colombo']);

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const dk = crypto.scryptSync(String(password).normalize('NFKC'), salt, SCRYPT.keylen, { N: SCRYPT.N, r: SCRYPT.r, p: SCRYPT.p, maxmem: SCRYPT.maxmem });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString('base64')}$${dk.toString('base64')}`;
}
function verifyPassword(password, stored) {
  try {
    const [alg, N, r, p, saltB64, hashB64] = String(stored || '').split('$');
    if (alg !== 'scrypt') return false;
    const expected = Buffer.from(hashB64, 'base64');
    const dk = crypto.scryptSync(String(password).normalize('NFKC'), Buffer.from(saltB64, 'base64'), expected.length, { N: +N, r: +r, p: +p, maxmem: SCRYPT.maxmem });
    return dk.length === expected.length && crypto.timingSafeEqual(dk, expected);
  } catch { return false; }
}
/* A dummy hash so that "unknown user" takes as long as "wrong password" */
let DUMMY = null;
function burnTime(password) { if (!DUMMY) DUMMY = hashPassword(crypto.randomBytes(12).toString('hex')); verifyPassword(password, DUMMY); }

/* Policy: at least 12 characters, not a common password, not the username, not one repeated character */
function policyError(password, username = '') {
  const pw = String(password || '');
  if (pw.length < 12) return 'Use at least 12 characters.';
  if (pw.length > 128) return 'Use 128 characters or fewer.';
  const low = pw.toLowerCase();
  if (COMMON.has(low) || COMMON.has(low.replace(/[^a-z0-9@]/g, ''))) return 'This password is too common. Choose something harder to guess.';
  if (username && low.includes(String(username).toLowerCase())) return 'The password must not contain your username.';
  if (/^(.)\1+$/.test(pw)) return 'The password must not be one repeated character.';
  return '';
}
/* Temporary passwords: 4 groups of 4 from an unambiguous alphabet, e.g. "K7mP-qR4t-W9xZ-2hNc" */
function tempPassword() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.randomBytes(16); let s = '';
  for (let i = 0; i < 16; i += 1) { s += A[bytes[i] % A.length]; if (i % 4 === 3 && i < 15) s += '-'; }
  return policyError(s) ? tempPassword() : s;
}
const LOCAL = /^(127\.|::1$|::ffff:127\.)/;
const newToken = () => crypto.randomBytes(32).toString('base64url');
const digest = (token) => crypto.createHash('sha256').update(String(token)).digest('hex');

function create(store, cfg) {
  const db = store.sql;
  const q = {
    cred: db.prepare('SELECT * FROM credentials WHERE user_id = ?'),
    upsertCred: db.prepare(`INSERT INTO credentials (user_id, hash, must_change, failed, locked_until, changed_at, created_at) VALUES (?, ?, ?, 0, NULL, ?, ?)
      ON CONFLICT(user_id) DO UPDATE SET hash = excluded.hash, must_change = excluded.must_change, failed = 0, locked_until = NULL, changed_at = excluded.changed_at`),
    delCred: db.prepare('DELETE FROM credentials WHERE user_id = ?'),
    allCreds: db.prepare('SELECT user_id, must_change, failed, locked_until, changed_at, created_at FROM credentials'),
    fail: db.prepare('UPDATE credentials SET failed = ?, locked_until = ? WHERE user_id = ?'),
    okLogin: db.prepare('UPDATE credentials SET failed = 0, locked_until = NULL WHERE user_id = ?'),
    unlock: db.prepare('UPDATE credentials SET failed = 0, locked_until = NULL WHERE user_id = ?'),
    newSess: db.prepare('INSERT INTO sessions (id, user_id, created, last_seen, expires, remember, ip, ua) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'),
    getSess: db.prepare('SELECT * FROM sessions WHERE id = ?'),
    touch: db.prepare('UPDATE sessions SET last_seen = ? WHERE id = ?'),
    delSess: db.prepare('DELETE FROM sessions WHERE id = ?'),
    delUserSess: db.prepare('DELETE FROM sessions WHERE user_id = ?'),
    delUserSessExcept: db.prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?'),
    purge: db.prepare('DELETE FROM sessions WHERE expires < ? OR last_seen < ?'),
    ipGet: db.prepare('SELECT * FROM ip_attempts WHERE ip = ?'),
    ipSet: db.prepare('INSERT INTO ip_attempts (ip, count, window_start) VALUES (?, ?, ?) ON CONFLICT(ip) DO UPDATE SET count = excluded.count, window_start = excluded.window_start'),
    ipDel: db.prepare('DELETE FROM ip_attempts WHERE ip = ?'),
  };
  const idleMs = cfg.sessionIdleMinutes * 60000;
  const A = {
    hashPassword, verifyPassword, policyError, tempPassword, burnTime,
    credential: (userId) => q.cred.get(userId) || null,
    credentials: () => q.allCreds.all(),
    setPassword(userId, password, { mustChange }) { const now = clock.iso(); q.upsertCred.run(userId, hashPassword(password), mustChange ? 1 : 0, now, now); },
    deleteCredential(userId) { q.delCred.run(userId); q.delUserSess.run(userId); },
    unlock(userId) { q.unlock.run(userId); },
    /* returns { ok } or { error, locked } */
    checkPassword(userId, password) {
      const c = q.cred.get(userId);
      if (!c) { burnTime(password); return { error: 'bad' }; }
      if (c.locked_until && c.locked_until > clock.now()) { burnTime(password); return { error: 'locked', until: c.locked_until }; }
      if (verifyPassword(password, c.hash)) { q.okLogin.run(userId); return { ok: true, mustChange: !!c.must_change }; }
      const failed = (c.locked_until && c.locked_until <= clock.now() ? 0 : c.failed) + 1;
      const lock = failed >= cfg.loginMaxAttempts ? clock.now() + cfg.lockMinutes * 60000 : null;
      q.fail.run(lock ? 0 : failed, lock, userId);
      return { error: lock ? 'locked' : 'bad', until: lock, justLocked: !!lock };
    },
    /* IP throttle: at most ipMaxAttempts failed sign-ins per 15 minutes from one address */
    /* Requests arriving from this machine itself (a reverse proxy without TRUST_PROXY) all share one address,
       so the per-device limit is not applied to them; the per-account lock-out still is. */
    ipBlocked(ip) { if (LOCAL.test(ip || '')) return false; return A._ipBlocked(ip); },
    _ipBlocked(ip) { const r = q.ipGet.get(ip); return !!r && r.window_start > clock.now() - 15 * 60000 && r.count >= cfg.ipMaxAttempts; },
    ipFail(ip) { if (LOCAL.test(ip || '')) return; const r = q.ipGet.get(ip); const fresh = !r || r.window_start <= clock.now() - 15 * 60000; q.ipSet.run(ip, fresh ? 1 : r.count + 1, fresh ? clock.now() : r.window_start); },
    ipClear(ip) { q.ipDel.run(ip); },
    startSession(userId, { remember, ip, ua }) {
      const token = newToken(); const now = clock.now();
      const expires = now + (remember ? cfg.rememberDays * 86400000 : cfg.sessionMaxHours * 3600000);
      q.newSess.run(digest(token), userId, now, now, expires, remember ? 1 : 0, String(ip || '').slice(0, 64), String(ua || '').slice(0, 200));
      return { token, expires, remember: !!remember };
    },
    session(token) {
      if (!token) return null; const id = digest(token); const s = q.getSess.get(id); const now = clock.now();
      if (!s) return null;
      if (s.expires < now || (!s.remember && s.last_seen < now - idleMs)) { q.delSess.run(id); return null; }
      if (now - s.last_seen > 60000) q.touch.run(now, id);
      return { ...s, sid: id };
    },
    endSession(token) { if (token) q.delSess.run(digest(token)); },
    endUserSessions(userId, exceptSid = null) { if (exceptSid) q.delUserSessExcept.run(userId, exceptSid); else q.delUserSess.run(userId); },
    purge() { const now = clock.now(); q.purge.run(now, now - Math.max(idleMs, cfg.rememberDays * 86400000)); },
  };
  return A;
}
module.exports = { create, hashPassword, verifyPassword, policyError, tempPassword };
