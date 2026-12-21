'use strict';
/* Storage: one SQLite database file (built into Node.js — no extra software).
   The operational dataset is stored one row per record, so a save writes only what changed.
   Credentials, sessions and the security audit trail live in their own tables and are never
   sent to browsers. */
const fs = require('fs');
const path = require('path');
const S = require('../shared/sync-core');
const clock = require('./clock');

/* node:sqlite prints an "experimental" notice on some Node versions; it is stable for this use. */
const origEmit = process.emitWarning;
process.emitWarning = function (w, ...rest) { if (String((w && w.message) || w).includes('SQLite')) return; return origEmit.call(process, w, ...rest); };
const { DatabaseSync } = require('node:sqlite');

function open(cfg) {
  fs.mkdirSync(cfg.dataDir, { recursive: true });
  fs.mkdirSync(path.join(cfg.dataDir, 'backups'), { recursive: true });
  const file = path.join(cfg.dataDir, 'bdcc.db');
  const sql = new DatabaseSync(file);
  sql.exec(`PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000; PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS records (path TEXT PRIMARY KEY, ord REAL NOT NULL DEFAULT 0, rev INTEGER NOT NULL, json TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS tombstones (path TEXT PRIMARY KEY, rev INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS credentials (user_id TEXT PRIMARY KEY, hash TEXT NOT NULL, must_change INTEGER NOT NULL DEFAULT 1, failed INTEGER NOT NULL DEFAULT 0, locked_until INTEGER, changed_at TEXT, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS sessions (id TEXT PRIMARY KEY, user_id TEXT NOT NULL, created INTEGER NOT NULL, last_seen INTEGER NOT NULL, expires INTEGER NOT NULL, remember INTEGER NOT NULL DEFAULT 0, ip TEXT, ua TEXT);
    CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
    CREATE TABLE IF NOT EXISTS ip_attempts (ip TEXT PRIMARY KEY, count INTEGER NOT NULL, window_start INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS audit (id INTEGER PRIMARY KEY AUTOINCREMENT, at TEXT NOT NULL, user_id TEXT, username TEXT, ip TEXT, event TEXT NOT NULL, detail TEXT);
    CREATE INDEX IF NOT EXISTS records_rev ON records(rev); CREATE INDEX IF NOT EXISTS tomb_rev ON tombstones(rev);`);
  const q = {
    kvGet: sql.prepare('SELECT v FROM kv WHERE k = ?'), kvSet: sql.prepare('INSERT INTO kv (k, v) VALUES (?, ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v'),
    all: sql.prepare('SELECT path, ord, rev, json FROM records ORDER BY ord, path'),
    upsert: sql.prepare('INSERT INTO records (path, ord, rev, json) VALUES (?, ?, ?, ?) ON CONFLICT(path) DO UPDATE SET rev = excluded.rev, json = excluded.json'),
    del: sql.prepare('DELETE FROM records WHERE path = ?'),
    tomb: sql.prepare('INSERT INTO tombstones (path, rev) VALUES (?, ?) ON CONFLICT(path) DO UPDATE SET rev = excluded.rev'),
    untomb: sql.prepare('DELETE FROM tombstones WHERE path = ?'),
    tombsSince: sql.prepare('SELECT path FROM tombstones WHERE rev > ?'),
    audit: sql.prepare('INSERT INTO audit (at, user_id, username, ip, event, detail) VALUES (?, ?, ?, ?, ?, ?)'),
    auditList: sql.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT ?'),
  };
  const kv = { get: (k) => { const r = q.kvGet.get(k); return r ? JSON.parse(r.v) : null; }, set: (k, v) => q.kvSet.run(k, JSON.stringify(v)) };

  /* ---- in-memory working copy (authoritative while the process runs) ---- */
  let doc = null; const meta = new Map(); /* path -> { ord, rev } */
  let rev = kv.get('rev') || 0; const bootRev = rev; let fullRev = kv.get('fullRev') || 0;
  const rows = q.all.all();
  if (rows.length) {
    doc = {};
    rows.forEach((r) => { S.put(doc, r.path, JSON.parse(r.json), false); meta.set(r.path, { ord: r.ord, rev: r.rev }); });
  }
  const ends = new Map(); /* collection -> { min, max } order bounds */
  meta.forEach((m, p) => { const c = collectionOf(p); if (!c) return; const e = ends.get(c) || { min: 0, max: 0 }; e.min = Math.min(e.min, m.ord); e.max = Math.max(e.max, m.ord); ends.set(c, e); });
  function collectionOf(p) { const parts = S.split(p); if (parts.length < 2 || parts[parts.length - 1] === '#') return null; return parts.slice(0, -1).join(S.SEP); }

  /* changes that alter which records a Regional Manager may see: their browsers reload everything */
  const SCOPE_TOP = new Set(['dealers', 'assignments', 'allocations', 'salesExecs']);
  const store = {
    sql, file, kv,
    get doc() { return doc; },
    get rev() { return rev; },
    bootRev, get fullRev() { return fullRev; },
    hasData: () => !!doc,
    recordRev: (p) => (meta.get(p) || {}).rev || 0,
    /* Apply a list of {op:'put'|'del', path, value, front} atomically and bump the revision. */
    commit(changes) {
      if (!changes.length) return rev;
      if (!doc) doc = {};
      const next = rev + 1; let scope = false;
      sql.exec('BEGIN IMMEDIATE');
      try {
        changes.forEach((c) => {
          const top = S.split(c.path)[0]; if (SCOPE_TOP.has(top)) scope = true;
          if (c.op === 'del') { S.del(doc, c.path); meta.delete(c.path); q.del.run(c.path); q.tomb.run(c.path, next); return; }
          S.put(doc, c.path, c.value, !!c.front);
          let m = meta.get(c.path);
          if (!m) { const col = collectionOf(c.path); const e = col ? (ends.get(col) || { min: 0, max: 0 }) : null; const ord = e ? (c.front ? e.min - 1 : e.max + 1) : 0; if (e) { if (c.front) e.min = ord; else e.max = ord; ends.set(col, e); } m = { ord, rev: next }; meta.set(c.path, m); }
          m.rev = next; q.upsert.run(c.path, m.ord, next, JSON.stringify(c.value === undefined ? null : c.value)); q.untomb.run(c.path);
        });
        rev = next; kv.set('rev', rev); if (scope) { fullRev = rev; kv.set('fullRev', rev); }
        sql.exec('COMMIT');
      } catch (e) { sql.exec('ROLLBACK'); throw e; }
      return rev;
    },
    /* Paths changed or deleted after a given revision */
    changedSince(since) { const puts = []; meta.forEach((m, p) => { if (m.rev > since) puts.push(p); }); const dels = q.tombsSince.all(since).map((r) => r.path); return { puts, dels }; },
    audit(event, { userId = null, username = null, ip = null, detail = '' } = {}) { try { q.audit.run(clock.iso(), userId, username, ip, event, String(detail).slice(0, 1000)); } catch { /* never fail a request because of the audit trail */ } },
    auditList: (n = 200) => q.auditList.all(n),
    /* Consistent copy of the whole database file (safe while running) */
    backup(label = 'manual') {
      const stamp = new Date(clock.now()).toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const out = path.join(cfg.dataDir, 'backups', `bdcc-${stamp}-${label}.db`);
      sql.exec(`VACUUM INTO '${out.replace(/'/g, "''")}'`);
      kv.set('lastBackup', { at: clock.iso(), file: path.basename(out), label });
      store.pruneBackups(); return out;
    },
    pruneBackups() {
      const dir = path.join(cfg.dataDir, 'backups'); const cut = clock.now() - cfg.backupKeepDays * 86400000;
      fs.readdirSync(dir).filter((f) => /^bdcc-.*\.db$/.test(f)).forEach((f) => { const st = fs.statSync(path.join(dir, f)); if (st.mtimeMs < cut) fs.unlinkSync(path.join(dir, f)); });
    },
    backups() { const dir = path.join(cfg.dataDir, 'backups'); return fs.readdirSync(dir).filter((f) => /^bdcc-.*\.db$/.test(f)).sort().reverse().map((f) => ({ file: f, bytes: fs.statSync(path.join(dir, f)).size })); },
    close() { try { sql.close(); } catch { /* already closed */ } },
  };
  return store;
}
module.exports = { open };
