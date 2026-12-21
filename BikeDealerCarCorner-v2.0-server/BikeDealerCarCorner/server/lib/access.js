'use strict';
/* Who may see and change what. Every change a browser sends is checked here before it is stored.
   Admin: full access (with server-side time stamps and safety checks).
   Regional Manager: sees only their currently assigned dealers and those dealers' vehicles, leads
   and verifications; may only record leads and vehicle checks for those dealers (within the
   reporting rules), clear their own notifications and add activity entries. */
const S = require('../shared/sync-core');
const R = require('./rules');
const clock = require('./clock');

const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
const pad = (n, w) => String(n).padStart(w, '0');
const str = (v, max) => String(v == null ? '' : v).slice(0, max);

/* ---------- accounts ---------- */
const BOOTSTRAP_ADMIN = { id: 'U-ADMIN', role: 'admin', username: 'admin', email: '', name: 'System Administrator', active: true, loginEnabled: true };
function accounts(doc) {
  if (!doc || !Array.isArray(doc.users) || !doc.users.length) return [BOOTSTRAP_ADMIN];
  return doc.users.filter(Boolean).map((u) => {
    if (u.type === 'admin') return { id: u.id, role: 'admin', username: String(u.username || '').toLowerCase(), email: String(u.email || '').toLowerCase(), name: u.name || 'Administrator', active: u.status !== 'inactive', loginEnabled: u.loginEnabled !== false };
    const r = (doc.rms || []).find((x) => x && x.id === u.rmId) || {};
    return { id: u.id, role: 'rm', rmId: u.rmId, username: String(u.username || '').toLowerCase(), email: String(r.email || '').toLowerCase(), name: r.name || u.username, active: r.status === 'active', loginEnabled: u.loginEnabled !== false };
  });
}
const account = (doc, id) => accounts(doc).find((a) => a.id === id) || null;
const findLogin = (doc, ident) => { const k = String(ident || '').trim().toLowerCase(); return k ? accounts(doc).find((a) => a.username === k || (a.email && a.email === k)) || null : null; };
const blockReason = (a) => (!a ? 'Incorrect username or password.' : !a.active ? 'This account is deactivated. Please contact the administrator.' : !a.loginEnabled ? 'Sign-in is disabled for this account. Please contact the administrator.' : '');

/* ---------- visibility ---------- */
function scope(doc, acct) {
  if (acct.role === 'admin') return { admin: true };
  const myDealers = new Set((doc.dealers || []).filter((d) => d && d.rmId === acct.rmId).map((d) => d.id));
  const myVehicles = new Set((doc.allocations || []).filter((a) => a && myDealers.has(a.dealerId)).map((a) => a.vehicleId));
  const mySE = new Set([...(doc.dealers || []).filter((d) => d && myDealers.has(d.id)).map((d) => d.seId), ...(doc.assignments || []).filter((a) => a && myDealers.has(a.dealerId)).map((a) => a.seId)].filter(Boolean));
  const adminIds = new Set((doc.users || []).filter((u) => u && u.type === 'admin').map((u) => u.id));
  return { admin: false, myDealers, myVehicles, mySE, adminIds };
}
const MIN_USER = (u) => ({ id: u.id, type: u.type, rmId: u.rmId, name: u.name, status: u.status, loginEnabled: u.loginEnabled });
const MIN_RM = (r) => ({ id: r.id, name: r.name, color: r.color, status: r.status, seq: r.seq });
/* Returns the value as the user may see it, or undefined when hidden */
function visible(sc, acct, path, v) {
  if (sc.admin) return v;
  const p = S.split(path); const top = p[0];
  if (p[p.length - 1] === '#') return v;
  if (v == null && top !== 'meta') return undefined;
  switch (top) {
    case 'meta': return v;
    case 'users': return v.id === acct.id ? v : MIN_USER(v);
    case 'rms': return v.id === acct.rmId ? v : MIN_RM(v);
    case 'dealers': return sc.myDealers.has(v.id) ? v : undefined;
    case 'assignments': case 'allocations': return sc.myDealers.has(v.dealerId) ? v : undefined;
    case 'vehicles': return sc.myVehicles.has(v.id) ? v : undefined;
    case 'movements': return sc.myVehicles.has(v.vehicleId) ? v : undefined;
    case 'leads': return sc.myDealers.has(p[1]) ? v : undefined;
    case 'verifications': return sc.myDealers.has(v.dealerId) ? v : undefined;
    case 'verifDrafts': return sc.myVehicles.has(p[2]) ? v : undefined;
    case 'activity': return sc.myDealers.has(v.dealerId) || (v.rmId && v.rmId === acct.rmId) || v.byId === acct.id ? v : undefined;
    case 'notifs': return v.to === acct.id ? v : undefined;
    case 'salesExecs': return sc.mySE.has(v.id) ? v : undefined;
    case 'models': case 'colours': case 'brands': case 'variants': return v;
    case 'settings': if (p[1] === 'pwRequests') return undefined; if (p[1] === 'extensions') return v.rmId === acct.rmId ? v : undefined; return v;
    default: return undefined;
  }
}
/* The dataset as one user may see it */
function view(doc, acct) {
  if (!doc) return null;
  if (acct.role === 'admin') return doc;
  const sc = scope(doc, acct); const out = {};
  S.flatten(doc).forEach((v, p) => { const x = visible(sc, acct, p, v); if (x !== undefined) S.put(out, p, x, false); });
  return out;
}
/* Changes since a revision, as the user may see them (or { full: true } when a full reload is needed) */
function changes(store, acct, since) {
  const doc = store.doc;
  if (!doc || !(since >= 0) || since > store.rev) return { full: true };
  if (acct.role !== 'admin' && since < store.fullRev) return { full: true };
  const { puts, dels } = store.changedSince(since);
  if (puts.length + dels.length > 4000) return { full: true };
  const sc = scope(doc, acct); const out = { puts: [], dels: [...dels] };
  puts.forEach((p) => { const v = S.get(doc, p); const x = visible(sc, acct, p, v); if (x === undefined) out.dels.push(p); else out.puts.push([p, x]); });
  return out;
}

/* ---------- applying a browser's changes ---------- */
function applySync(store, acct, ops, ctx = {}) {
  const isAdmin = acct.role === 'admin';
  const doc = store.doc || {};
  const bootstrap = !store.doc;
  const out = { records: {}, renamed: {}, rejected: [], ignored: 0 };
  if (bootstrap && !isAdmin) { out.rejected.push({ path: '', message: 'The system has not been set up yet. Ask the Admin to sign in first.' }); return out; }
  const now = clock.iso(); const today = R.todayISO();
  const sc = scope(doc, acct);
  const seq = { ...(((doc.meta || {}).seq) || {}) };
  const bump = (k) => { seq[k] = (+seq[k] || 0) + 1; return seq[k]; };
  const commit = []; const usedPaths = new Set(); const afterCommit = [];
  const reject = (op, message, conflict = false) => { out.rejected.push({ path: op.path, message, conflict }); const cur = S.get(doc, op.path); const vis = cur === undefined ? null : visible(sc, acct, op.path, cur); out.records[op.path] = vis === undefined ? null : vis; };
  const ignore = (op) => { out.ignored += 1; const cur = S.get(doc, op.path); const vis = cur === undefined ? null : visible(sc, acct, op.path, cur); out.records[op.path] = vis === undefined ? null : vis; };
  const accept = (op, path, value, front) => { commit.push({ op: value === undefined ? 'del' : 'put', path, value, front }); usedPaths.add(path); if (value !== undefined && (path !== op.path || S.json(value) !== S.json(op.value))) out.records[path] = value; if (path !== op.path) { out.renamed[op.path] = path; } };
  const userName = acct.name; const actorRm = acct.rmId || 'Admin';

  /* meta: sequence counters only ever move forward; other meta fields are Admin-only */
  const metaOp = ops.find((o) => o.path === 'meta' && o.op === 'put' && o.value && typeof o.value === 'object');
  if (metaOp && metaOp.value.seq) Object.entries(metaOp.value.seq).forEach(([k, v]) => { if (Number.isFinite(+v)) seq[k] = Math.max(+seq[k] || 0, +v); });

  /* last-active-Admin protection: simulate the user list after this batch */
  if (isAdmin && !bootstrap) {
    const users = new Map((doc.users || []).map((u) => [u.id, u]));
    ops.forEach((o) => { const p = S.split(o.path); if (p[0] !== 'users' || p.length !== 2 || p[1] === '#') return; if (o.op === 'del') users.delete(p[1]); else users.set(p[1], o.value); });
    const live = [...users.values()].filter((u) => u && u.type === 'admin' && u.status !== 'inactive' && u.loginEnabled !== false);
    if (!live.length) { ops = ops.filter((o) => { if (S.split(o.path)[0] === 'users' && S.split(o.path)[1] !== '#') { reject(o, 'At least one active Admin account must remain.'); return false; } return true; }); }
  }

  for (const op of ops) {
    if (!op || typeof op.path !== 'string' || !['put', 'del'].includes(op.op)) continue;
    if (op.path === 'meta') continue;
    const p = S.split(op.path); const top = p[0]; const marker = p[p.length - 1] === '#';
    const cur = S.get(doc, op.path);
    if (marker) { if (isAdmin && op.op === 'put') accept(op, op.path, true); else out.ignored += 1; continue; }

    /* --- what kind of record is this? --- */
    const kind = top === 'leads' && p.length === 3 ? 'lead' : top === 'verifications' && p.length === 3 ? 'verif' : top === 'verifDrafts' && p.length === 3 ? 'draft'
      : top === 'notifs' && p.length === 2 ? 'notif' : top === 'activity' && p.length === 2 ? 'activity' : top === 'users' && p.length === 2 ? 'user' : 'other';

    if (!isAdmin && kind === 'other') { ignore(op); continue; }
    if (!isAdmin && kind === 'user') { ignore(op); continue; }
    if (!isAdmin && kind === 'activity' && (op.op === 'del' || cur !== undefined)) { ignore(op); continue; }
    if (!isAdmin && kind === 'notif' && op.op === 'del') { ignore(op); continue; }
    if (!isAdmin && kind === 'notif' && cur !== undefined && cur.to !== acct.id) { ignore(op); continue; }

    /* --- concurrent edit detection (record changed by someone else since this browser loaded it) --- */
    const collide = cur !== undefined && op.base == null && op.op === 'put';
    if (op.base != null) {
      if (cur === undefined) { if (op.op === 'del') { out.ignored += 1; continue; } if (kind !== 'notif' && kind !== 'activity') { reject(op, 'This record was removed by another user.', true); continue; } }
      else if (S.hash(S.json(cur)) !== op.base) {
        if (!(kind === 'notif' && !isAdmin)) { reject(op, 'Another user changed this record at the same time. The latest version has been loaded — please check it and try again.', true); continue; }
      }
    }

    /* --- leads --- */
    if (kind === 'lead') {
      const [, D, day] = p; const d = (doc.dealers || []).find((x) => x && x.id === D);
      if (op.op === 'del') { if (isAdmin) accept(op, op.path, undefined); else reject(op, 'Lead records cannot be deleted.'); continue; }
      if (!d) { reject(op, 'Dealer not found.'); continue; }
      if (!R.DAY_RE.test(day) || day > today) { reject(op, 'Lead counts cannot be entered for future dates.'); continue; }
      const s = R.leadStart(doc, D); if (!s || day < s) { reject(op, `${d.name} was not in the campaign on this date.`); continue; }
      if (!isAdmin) {
        if (!sc.myDealers.has(D)) { reject(op, 'This dealer is not assigned to you.'); continue; }
        if (d.active === false) { reject(op, 'This dealer is inactive.'); continue; }
        const ed = +R.rules(doc, today).leadEditDays || 30; if (day < R.addDays(today, -ed)) { reject(op, `Records older than ${ed} days can only be corrected by the Admin.`); continue; }
        const blk = R.cutoffBlock(doc, acct.rmId, 'lead', day); if (blk) { reject(op, blk); continue; }
      }
      const n = Number(op.value && op.value.c);
      if (!Number.isInteger(n) || n < 0 || n > 999) { reject(op, 'Lead count must be a whole number from 0 to 999.'); continue; }
      if (cur && !collide) {
        if (cur.c === n) { out.records[op.path] = cur; continue; }
        accept(op, op.path, { ...cur, c: n, z: n === 0, mby: actorRm, mbyName: userName, mat: now });
      } else if (cur && collide) { reject(op, 'A lead count for this dealer and date was just saved by another user. The latest version has been loaded.', true); continue; }
      else {
        accept(op, op.path, { id: `LD-${pad(bump('lead'), 6)}`, dealerId: D, day, rm: (op.value && isAdmin && op.value.rm) || R.rmOfDealerOn(doc, D, day) || d.rmId || '', c: n, z: n === 0, by: actorRm, byName: userName, at: now, mby: actorRm, mbyName: userName, mat: now, ...R.stampTiming(doc, 'lead', day) });
      }
      continue;
    }
    /* --- vehicle verifications --- */
    if (kind === 'verif') {
      const [, day, vid] = p;
      if (op.op === 'del') { if (isAdmin) accept(op, op.path, undefined); else reject(op, 'Verifications cannot be deleted.'); continue; }
      const v = (doc.vehicles || []).find((x) => x && x.id === vid); const a = v ? R.allocOn(doc, vid, day) : null;
      if (!isAdmin || !cur) {
        if (day !== today) { reject(op, 'Only today\u2019s vehicles can be verified.'); continue; }
        if (!v || !a) { reject(op, 'This vehicle is not due for verification today.'); continue; }
      }
      if (!isAdmin) {
        if (!sc.myDealers.has(a.dealerId)) { reject(op, 'This dealer is not assigned to you.'); continue; }
        const blk = R.cutoffBlock(doc, acct.rmId, 'ver', day); if (blk) { reject(op, blk); continue; }
        if (cur && cur.locked) { reject(op, 'This verification is locked.'); continue; }
      }
      const val = op.value || {}; const available = !!val.available; const note = str(val.note, 500).trim();
      if (cur && !collide) {
        if (!!cur.available === available && (cur.note || '') === note) { out.records[op.path] = cur; continue; }
        accept(op, op.path, { ...cur, status: available ? 'verified' : 'unavailable', available, note, mby: actorRm, mbyName: userName, mat: now, corrections: (cur.corrections || 0) + (!!cur.available !== available ? 1 : 0) });
      } else if (cur && collide) { reject(op, 'This vehicle was just verified by another user. The latest version has been loaded.', true); continue; }
      else {
        const d = (doc.dealers || []).find((x) => x && x.id === a.dealerId) || {};
        accept(op, op.path, { id: `VR-${pad(bump('verif'), 6)}`, allocationId: a.id, vehicleId: vid, chassis: v.chassis, dealerId: a.dealerId, rm: R.rmOfDealerOn(doc, a.dealerId, day) || d.rmId || '', day, status: available ? 'verified' : 'unavailable', available, note, by: actorRm, byName: userName, at: now, mby: actorRm, mbyName: userName, mat: now, locked: false, ...R.stampTiming(doc, 'ver', day) });
      }
      continue;
    }
    /* --- verification remarks drafts (today only) --- */
    if (kind === 'draft') {
      const [, day, vid] = p;
      if (!isAdmin) { const a = R.allocOn(doc, vid, day); if (day !== today || !a || !sc.myDealers.has(a.dealerId)) { ignore(op); continue; } }
      accept(op, op.path, op.op === 'del' ? undefined : str(op.value, 500)); continue;
    }
    /* --- notifications --- */
    if (kind === 'notif') {
      if (op.op === 'del') { accept(op, op.path, undefined); continue; }
      const v = op.value || {};
      if (cur !== undefined && !collide) {
        if (isAdmin) { accept(op, op.path, v); continue; }
        const nv = { ...cur, read: !!v.read, cleared: !!v.cleared }; if (v.cleared) nv.clearedAt = cur.clearedAt || now; else delete nv.clearedAt;
        if (S.json(nv) !== S.json(cur)) accept(op, op.path, nv); else out.records[op.path] = cur; continue;
      }
      const tplKeys = new Set(((doc.settings || {}).templates || []).map((t) => t && t.key));
      if (!isAdmin) {
        const toOk = v.to === acct.id || sc.adminIds.has(v.to);
        if (!toOk || !tplKeys.has(v.key) || v.key === 'admin_reminder') { ignore(op); continue; }
      }
      if (v.dedupe && (doc.notifs || []).some((n) => n && n.dedupe === v.dedupe)) { out.records[op.path] = null; out.ignored += 1; continue; }
      const id = collide || usedPaths.has(op.path) ? `NT-${pad(bump('notif'), 6)}` : String(v.id);
      const nv = { ...v, id, title: str(v.title, 300), body: str(v.body, 3000), at: now };
      accept(op, S.join(['notifs', id]), nv, !!op.front); continue;
    }
    /* --- activity log: append-only for everyone except the Admin; the author is always the signed-in user --- */
    if (kind === 'activity') {
      if (op.op === 'del') { accept(op, op.path, undefined); continue; }
      const v = op.value || {};
      if (cur !== undefined && !collide) { accept(op, op.path, v); continue; }
      const id = collide || usedPaths.has(op.path) ? `ACT-${pad(bump('activity'), 6)}` : String(v.id);
      const clean = {}; Object.entries(v).forEach(([k, x]) => { clean[k] = typeof x === 'string' ? str(x, 1000) : x; });
      accept(op, S.join(['activity', id]), { ...clean, id, ts: now, by: userName, byId: acct.id }, !!op.front); continue;
    }
    /* --- user accounts (Admin) --- */
    if (kind === 'user') {
      if (op.op === 'del') {
        if (p[1] === acct.id) { reject(op, 'You cannot delete your own account.'); continue; }
        accept(op, op.path, undefined); afterCommit.push({ deleteUser: p[1] }); continue;
      }
      if (collide) { reject(op, 'A user with the same ID was just created by another Admin. The latest data has been loaded — please try again.', true); continue; }
      const u = op.value || {};
      const un = String(u.username || '').toLowerCase();
      if (!USERNAME_RE.test(un)) { reject(op, 'Usernames use 3–30 lowercase letters, numbers, dots, dashes or underscores.'); continue; }
      const taken = (doc.users || []).some((x) => x && x.id !== u.id && String(x.username || '').toLowerCase() === un) || ops.some((o) => o !== op && o.op === 'put' && S.split(o.path)[0] === 'users' && o.value && o.value.id !== u.id && String(o.value.username || '').toLowerCase() === un);
      if (taken) { reject(op, `The username “${un}” is already in use.`); continue; }
      if (u.id !== p[1]) { reject(op, 'Invalid user record.'); continue; }
      if (p[1] === acct.id && u.type !== 'admin') { reject(op, 'You cannot remove your own Admin access.'); continue; }
      const keep = cur ? { lastLogin: cur.lastLogin } : {};
      accept(op, op.path, { ...u, username: un, ...keep }); continue;
    }
    /* --- everything else: Admin only (already filtered above) --- */
    if (collide) { reject(op, 'A record with the same ID was just created by another user. The latest data has been loaded — please try again.', true); continue; }
    accept(op, op.path, op.op === 'del' ? undefined : op.value, !!op.front);
  }

  /* sequence counters + other meta fields */
  const curMeta = doc.meta || {};
  const nextMeta = isAdmin && metaOp ? { ...metaOp.value, seq } : { ...curMeta, seq };
  if (S.json(nextMeta) !== S.json(curMeta)) { commit.push({ op: 'put', path: 'meta', value: nextMeta }); out.records.meta = nextMeta; }
  const bulk = commit.length > 400 || commit.filter((c) => c.op === 'del').length > 40;
  out.bulk = bulk; out.commit = commit; out.afterCommit = afterCommit;
  return out;
}

module.exports = { USERNAME_RE, accounts, account, findLogin, blockReason, scope, visible, view, changes, applySync, BOOTSTRAP_ADMIN };
