/* =====================================================================
   BIKE DEALER CAR CORNER — Frontend
   Hayleys Mobility · Vehicle Deployment & Lead Monitoring System

   Module map (search for "=====")
     1. Config & utilities
     2. Reference data (provinces, districts, colours, statuses)
     3. Data service  ← replace with Supabase/Firebase queries in Phase 02
     4. Auth (front-end sign-in; replace with backend authentication)
     5. UI components (toast, modal, confirm, table, kpi, skeleton…)
     6. Charts (Chart.js helpers)
     7. Shell: sidebar, header, search, notifications
     8. Router & navigation
     9. Pages: dashboards, module placeholders, profile, settings
    10. Workflows: quick verification & lead submission (RM)
    11. Login & boot
   ===================================================================== */
(() => {
'use strict';

/* ===================== 1. CONFIG & UTILITIES ===================== */
const APP = {
  name: 'BIKE DEALER CAR CORNER',
  subtitle: 'Vehicle Deployment & Lead Monitoring System',
  version: 'Version 2.0',
  tz: 'Asia/Colombo',
  dataVersion: 5,
};
const LS = {
  theme: 'bdcc.theme', session: 'bdcc.session', sidebar: 'bdcc.sidebarCollapsed', groups: 'bdcc.navGroups',
  data: 'bdcc.demoData', campaign: 'bdcc.campaignData', dataset: 'bdcc.dataset', motion: 'bdcc.reduceMotion', filters: 'bdcc.filters', lastUser: 'bdcc.lastUser', notifRead: 'bdcc.notifRead',
};
const LOGO = window.BRAND_LOGOS || { car: '' };
/* Text wordmark (replaces the logo images): playful retro serif, white */
const wordmark = (cls = '', tag = 'span') => `<${tag} class="wordmark ${cls}" aria-label="${APP.name}"><span aria-hidden="true">BIKE DEALER</span><span aria-hidden="true">CAR CORNER</span></${tag}>`;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ico = (n, attrs = '') => `<i data-lucide="${n}" ${attrs}></i>`;
const fmt = (n, d = 0) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const sum = (arr) => arr.reduce((a, b) => a + (b || 0), 0);
const by = (k) => (a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0);
const debounce = (fn, ms = 180) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
const initials = (name) => name.split(/\s+/).map((p) => p[0]).slice(0, 2).join('').toUpperCase();

const store = {
  get(k, d = null) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage unavailable */ } },
  del(k) { try { localStorage.removeItem(k); } catch { /* noop */ } },
};
const sessionStore = {
  get(k) { try { const v = sessionStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* noop */ } },
  del(k) { try { sessionStorage.removeItem(k); } catch { /* noop */ } },
};

/* --- Dates: everything operational is expressed in Sri Lanka time (UTC+05:30) --- */
function colomboParts(d = new Date()) {
  const o = {};
  new Intl.DateTimeFormat('en-GB', { timeZone: APP.tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).forEach((p) => { o[p.type] = p.value; });
  return o;
}
const todayISO = () => { const o = colomboParts(); return `${o.year}-${o.month}-${o.day}`; };
const isoOfTs = (ts) => { const o = colomboParts(new Date(ts)); return `${o.year}-${o.month}-${o.day}`; };
const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const addDays = (iso, n) => { const d = toDate(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dateRange = (from, to) => { const out = []; for (let d = from; d <= to; d = addDays(d, 1)) out.push(d); return out; };
const fmtDate = (iso, o = { day: 'numeric', month: 'short' }) => toDate(iso).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' });
const fmtLong = (iso) => fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dow = (iso) => toDate(iso).getUTCDay();
const tsAt = (iso, h, m) => new Date(`${iso}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+05:30`).toISOString();
const daysInMonth = (iso) => new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7), 0)).getUTCDate();
function fmtStamp(ts) {
  if (!ts) return '—';
  const d = isoOfTs(ts); const t = todayISO();
  const time = new Date(ts).toLocaleTimeString('en-GB', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit' });
  if (d === t) return `Today, ${time}`;
  if (d === addDays(t, -1)) return `Yesterday, ${time}`;
  return `${fmtDate(d)}, ${time}`;
}
const fullStamp = (ts) => (ts ? `${fmtDate(isoOfTs(ts), { day: 'numeric', month: 'short', year: 'numeric' })}, ${new Date(ts).toLocaleTimeString('en-GB', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit' })}` : '—');
const checkedCell = (rec) => (rec && rec.at ? `<span class="chk-at">${fullStamp(rec.at)}</span>` : '<span class="muted">Not checked</span>');
const noteCell = (rec) => (rec && rec.note ? `<span class="note-cell" data-tip="${esc(rec.note)}">${esc(rec.note)}</span>` : '<span class="muted">—</span>');
function greeting() { const h = +colomboParts().hour; return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening'; }

function mulberry32(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const reducedMotion = () => document.documentElement.classList.contains('reduce-motion') || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ===================== 2. REFERENCE & SAMPLE DATA =====================
   All names, phone numbers, employee numbers and chassis numbers are invented
   for testing. They are NOT real customer, employee or company records. */
const SL_GEO = {
  Western: ['Colombo', 'Gampaha', 'Kalutara'],
  Central: ['Kandy', 'Matale', 'Nuwara Eliya'],
  Southern: ['Galle', 'Matara', 'Hambantota'],
  Northern: ['Jaffna', 'Kilinochchi', 'Mannar', 'Vavuniya', 'Mullaitivu'],
  Eastern: ['Batticaloa', 'Ampara', 'Trincomalee'],
  'North Western': ['Kurunegala', 'Puttalam'],
  'North Central': ['Anuradhapura', 'Polonnaruwa'],
  Uva: ['Badulla', 'Monaragala'],
  Sabaragamuwa: ['Ratnapura', 'Kegalle'],
};
const PROVINCES = Object.keys(SL_GEO);
const DISTRICTS = PROVINCES.flatMap((p) => SL_GEO[p]);
const provinceOf = (d) => PROVINCES.find((p) => SL_GEO[p].includes(d)) || '';
const RM_COLORS = ['#10B981', '#6366F1', '#F0440A', '#F59E0B', '#14B8A6', '#FB7185', '#3B82F6', '#A855F7', '#84CC16', '#06B6D4'];
const rmIdOf = (n) => `RM-${String(n).padStart(3, '0')}`;
const pad = (n, w = 3) => String(n).padStart(w, '0');
const hashStr = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

const VEHICLE_MODELS = [{ id: 'KY-E04', name: 'Kaiyi E04 (E-Vibe)', short: 'Kaiyi E04', type: 'Electric' }];
const STATUS = {
  verified: { label: 'Available', cls: 'b-verified', color: '#10B981' },
  pending: { label: 'Pending', cls: 'b-pending', color: '#F59E0B' },
  mismatch: { label: 'Chassis Mismatch', cls: 'b-mismatch', color: '#EF4444' },
  unavailable: { label: 'Not Available', cls: 'b-mismatch', color: '#EF4444' },
  transferred: { label: 'Transferred', cls: 'b-transferred', color: '#3B82F6' },
};
const AVAIL = {
  available: { label: 'Available', cls: 'b-verified' },
  unconfirmed: { label: 'Not confirmed', cls: 'b-neutral' },
  unavailable: { label: 'Not available', cls: 'b-mismatch' },
  transit: { label: 'In transit', cls: 'b-transferred' },
};
const availabilityOf = (status) => ({ verified: 'available', mismatch: 'available', pending: 'unconfirmed', unavailable: 'unavailable', transferred: 'transit' }[status]);

/* Campaign data is never simulated: day roll-over only records the date. */
function extendData(db, today) { db.meta.generatedFor = today; }

/* ===================== 3. DATA SERVICE =====================
   Single access layer for the UI. In production these functions become async
   calls to Supabase/Firebase, with row-level security enforcing RM scope.
   LocalStorage is browser storage — not a shared or secure database. */
let DB = null;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const USERNAME_RE = /^[a-z0-9._-]{3,30}$/;
function normMobile(v) {
  const digits = String(v || '').replace(/[^\d+]/g, '');
  const m = digits.match(/^(?:\+?94|0)?(7[0-8]\d{7})$/);
  return m ? `+94 ${m[1].slice(0, 2)} ${m[1].slice(2, 5)} ${m[1].slice(5)}` : null;
}
const Data = {
  /* Only the campaign dataset exists: it starts empty and is filled solely by importing
     the campaign workbook in this browser. Earlier test data is cleared. */
  load() {
    const t = todayISO();
    let legacy = false; try { legacy = localStorage.getItem(LS.data) !== null; } catch { legacy = false; }
    if (legacy) { store.del(LS.data); Auth.logout(); } // clear old test data and any old session
    const c = store.get(LS.campaign);
    let db = c && c.meta && c.meta.version === APP.dataVersion ? c : emptyCampaign(t);
    if (db.meta.generatedFor < t) extendData(db, t);
    DB = db; (DB.users || []).forEach((u) => { if (u.email && /\.demo$/i.test(u.email)) u.email = ''; }); this.normalizeSettings(); this.normalizeLeads(); this.normalizeVerifs(); this.save();
  },
  /* One record per Dealer ID + Reporting Date; upgrade earlier records in place (no data loss) */
  normalizeLeads() {
    DB.meta.seq.lead = DB.meta.seq.lead || 0;
    Object.entries(DB.leads || {}).forEach(([did, days]) => Object.entries(days || {}).forEach(([day, r]) => {
      if (!r) { delete days[day]; return; }
      if (!r.id) { DB.meta.seq.lead += 1; r.id = `LD-${pad(DB.meta.seq.lead, 6)}`; }
      r.dealerId = did; r.day = day; r.z = r.c === 0;
      if (!r.rm) r.rm = this.rmOfDealerOn(did, day) || (this.dealer(did) || {}).rmId || '';
      if (!r.mby) { r.mby = r.by; r.mat = r.at; }
    }));
  },
  datasetKey() { return LS.campaign; },
  save() { store.set(LS.campaign, DB); store.set(LS.dataset, 'campaign'); },
  hasCampaign() { return true; },
  isCampaign() { return true; },
  reset() { DB = emptyCampaign(todayISO()); this.normalizeSettings(); this.save(); },
  rm: (id) => DB.rms.find((r) => r.id === id),
  dealer: (id) => DB.dealers.find((d) => d.id === id),
  model: (id) => DB.models.find((m) => m.id === id),
  vehicle: (id) => DB.vehicles.find((v) => v.id === id),
  user: (id) => DB.users.find((u) => u.id === id),
  userOfRm: (rmId) => DB.users.find((u) => u.rmId === rmId),
  dealersOfRm: (rmId) => DB.dealers.filter((d) => d.active && d.rmId === rmId),
  assignmentOf: (dealerId) => DB.assignments.find((a) => a.dealerId === dealerId && !a.to),
  /* Historical attribution: which RM owned a dealer on a given day (effective-dated) */
  rmOfDealerOn(dealerId, day) { const a = DB.assignments.find((x) => x.dealerId === dealerId && x.from <= day && (!x.to || x.to >= day)); return a ? a.rmId : null; },
  /* Role scope — the UI never reads dealers outside this list */
  dealersFor(user) { return user.role === 'admin' ? DB.dealers : DB.dealers.filter((d) => d.rmId === user.rmId); },
  rmsFor(user) { return user.role === 'admin' ? DB.rms : DB.rms.filter((r) => r.id === user.rmId); },
  vehiclesOf(dealerIds) { const s = new Set(dealerIds); return DB.vehicles.filter((v) => s.has(v.dealerId)); },
  verification(vid, day) { return (DB.verifications[day] || {})[vid] || null; },
  status(vid, day) { const r = this.verification(vid, day); return r ? r.status : 'pending'; },
  lead(dealerId, day) { const r = (DB.leads[dealerId] || {})[day]; return r ? { submitted: true, count: r.c, status: r.c === 0 ? 'zero' : 'submitted', zero: r.c === 0, at: r.at, by: r.by, rec: r } : { submitted: false, count: null, status: 'pending', zero: false, at: null, by: null, rec: null }; },
  /* A dealer reports leads from the day its first vehicle was delivered (campaign participation start) */
  leadStart(d) { let s = null; DB.allocations.forEach((a) => { if (a.dealerId === d.id && a.from && (!s || a.from < s)) s = a.from; }); return s; },
  leadEligible(d, day) { if (!d || d.active === false) return false; const s = this.leadStart(d); return !!s && day >= s && day <= todayISO(); },
  leadRmOn(dealerId, day) { const r = (DB.leads[dealerId] || {})[day]; return (r && r.rm) || this.rmOfDealerOn(dealerId, day) || (this.dealer(dealerId) || {}).rmId || ''; },
  /* Frontend permission check — mirrors the rule the backend must enforce */
  leadEditable(user, d, day) {
    const t = todayISO();
    if (user.preview) return { ok: false, reason: 'Admin Preview Mode is read-only.' };
    if (day > t) return { ok: false, reason: 'Lead counts cannot be entered for future dates.' };
    const s = this.leadStart(d);
    if (!s || day < s) return { ok: false, reason: `${d.name} was not in the campaign on this date${s ? ` (first vehicle delivered ${dDate(s)})` : ''}.` };
    if (user.role === 'admin') return { ok: true };
    if (d.rmId !== user.rmId) return { ok: false, reason: 'This dealer is not assigned to you.' };
    if (d.active === false) return { ok: false, reason: 'This dealer is inactive.' };
    const ed = +this.rules(t).leadEditDays; if (day < addDays(t, -ed)) return { ok: false, reason: `Records older than ${ed} day${ed === 1 ? '' : 's'} can only be corrected by the Admin.` };
    const blk = this.cutoffBlock(user, 'lead', day); if (blk) return { ok: false, reason: blk };
    return { ok: true };
  },
  guardWrite(user) { if (user.preview) throw new Error('Admin Preview Mode is read-only'); },
  /* ---- Daily verification: obligations follow the allocation history ---- */
  notifyUnavailable(v, d, remarks) { const rmx = this.rm(d.rmId) || {}; this.notify('unavailable', this.adminRecipients(), { dealer_name: d.name, city: d.town, rm_name: rmx.name || '', vehicle_model: (this.model(v.modelId) || {}).name || '', vehicle_color: colourInfo(v.colourId).name, chassis_number: v.chassis, remarks: remarks || 'No remarks entered' }); },
  verifAlloc(v, day) { return DB.allocations.find((a) => a.vehicleId === v.id && a.from && a.from <= day && (!a.to || day < a.to)) || null; },
  verifEligible(v, day) { return !!v && day <= todayISO() && !!this.verifAlloc(v, day); },
  /* Frontend permission check — mirrors the rule the backend must enforce. Only today can be verified. */
  verifCan(user, v) {
    const t = todayISO();
    if (user.preview) return { ok: false, reason: 'Admin Preview Mode is read-only.' };
    if (!v || !this.verifEligible(v, t)) return { ok: false, reason: 'This vehicle is not due for verification today.' };
    const a = this.verifAlloc(v, t); const d = this.dealer(a.dealerId);
    if (user.role !== 'admin' && (!d || d.rmId !== user.rmId)) return { ok: false, reason: 'This dealer is not assigned to you.' };
    const blk = this.cutoffBlock(user, 'ver', t); if (blk) return { ok: false, reason: blk };
    return { ok: true, a, d };
  },
  saveVerification(user, vid, { available, note } = {}) {
    this.guardWrite(user);
    const v = this.vehicle(vid); const can = this.verifCan(user, v); if (!can.ok) throw new Error(can.reason);
    const t = todayISO(); const { a, d } = can; const now = new Date().toISOString(); const uid = user.rmId || 'Admin'; const uname = user.name;
    DB.verifications[t] = DB.verifications[t] || {}; DB.verifDrafts = DB.verifDrafts || {}; const drafts = DB.verifDrafts[t] || {};
    const old = DB.verifications[t][vid];
    const remarks = String(note !== undefined ? note : old ? old.note || '' : drafts[vid] || '').slice(0, 500).trim();
    const label = (x) => (x ? 'Available' : 'Not Available'); const status = available ? 'verified' : 'unavailable';
    const base = { rmId: d.rmId, dealerId: d.id, chassis: v.chassis, leadDay: t };
    if (old) {
      if (!!old.available === !!available && (old.note || '') === remarks) return { unchanged: true, rec: old };
      if (!!old.available !== !!available) this.log({ ...base, action: "Today's verification corrected", prev: label(old.available), next: label(available), remarks: `Original verification ${clock12(old.at)} kept${remarks !== (old.note || '') ? ` · remarks: “${old.note || ''}” → “${remarks}”` : ''}` });
      else this.log({ ...base, action: old.note ? 'RM remarks updated' : 'RM remarks added', prev: old.note || '', next: remarks, remarks: `Status ${label(available)}` });
      const corrected = !!old.available !== !!available;
      Object.assign(old, { status, available: !!available, note: remarks, mby: uid, mbyName: uname, mat: now, corrections: (old.corrections || 0) + (corrected ? 1 : 0) });
      if (corrected && !available) this.notifyUnavailable(v, d, remarks);
      this.save(); return { rec: old, corrected };
    }
    DB.meta.seq.verif = (DB.meta.seq.verif || 0) + 1;
    const rec = { id: `VR-${pad(DB.meta.seq.verif, 6)}`, allocationId: a.id, vehicleId: v.id, chassis: v.chassis, dealerId: d.id, rm: this.rmOfDealerOn(d.id, t) || d.rmId, day: t, status, available: !!available, note: remarks, by: uid, byName: uname, at: now, mby: uid, mbyName: uname, mat: now, locked: false, ...this.stampTiming('ver', t) };
    DB.verifications[t][vid] = rec; delete drafts[vid];
    if (!available) this.notifyUnavailable(v, d, remarks);
    this.log({ ...base, action: available ? 'Vehicle confirmed available' : 'Vehicle confirmed unavailable', prev: '', next: label(available), remarks: remarks ? `Remarks: ${remarks}` : '' });
    this.save(); return { rec, created: true };
  },
  /* Remarks: today only. Before YES/NO they are kept as a draft and stored with the verification. */
  saveVerifRemarks(user, vid, note) {
    this.guardWrite(user);
    const v = this.vehicle(vid); const can = this.verifCan(user, v); if (!can.ok) throw new Error(can.reason);
    const t = todayISO(); const text = String(note || '').slice(0, 500).trim(); const rec = (DB.verifications[t] || {})[vid];
    if (!rec) { DB.verifDrafts = DB.verifDrafts || {}; DB.verifDrafts[t] = DB.verifDrafts[t] || {}; if ((DB.verifDrafts[t][vid] || '') === text) return { unchanged: true, draft: true }; DB.verifDrafts[t][vid] = text; this.save(); return { draft: true }; }
    if ((rec.note || '') === text) return { unchanged: true };
    this.log({ rmId: can.d.rmId, dealerId: can.d.id, chassis: v.chassis, leadDay: t, action: rec.note ? 'RM remarks updated' : 'RM remarks added', prev: rec.note || '', next: text, remarks: `Status ${rec.available ? 'Available' : 'Not Available'}` });
    Object.assign(rec, { note: text, mby: user.rmId || 'Admin', mbyName: user.name, mat: new Date().toISOString() }); this.save(); return { rec };
  },
  /* Upgrade older records in place and lock every record whose reporting date has ended (Asia/Colombo midnight). */
  normalizeVerifs() {
    const t = todayISO(); DB.meta.seq.verif = DB.meta.seq.verif || 0; DB.verifDrafts = DB.verifDrafts || {};
    Object.keys(DB.verifDrafts).forEach((day) => { if (day < t) delete DB.verifDrafts[day]; });
    Object.keys(DB.verifications).sort().forEach((day) => Object.entries(DB.verifications[day] || {}).forEach(([vid, r]) => {
      if (!r) { delete DB.verifications[day][vid]; return; }
      const v = this.vehicle(vid); const a = v ? this.verifAlloc(v, day) || this.currentAllocation(v) || this.lastAllocation(v) : null;
      if (!r.id) { DB.meta.seq.verif += 1; r.id = `VR-${pad(DB.meta.seq.verif, 6)}`; }
      r.vehicleId = vid; r.day = day; r.available = r.available !== undefined ? !!r.available : r.status !== 'unavailable';
      if (v && !r.chassis) r.chassis = v.chassis;
      if (a) { r.allocationId = r.allocationId || a.id; r.dealerId = r.dealerId || a.dealerId; }
      if (!r.rm && r.dealerId) r.rm = this.rmOfDealerOn(r.dealerId, day) || (this.dealer(r.dealerId) || {}).rmId || '';
      if (!r.mby) { r.mby = r.by; r.mat = r.at; }
      if (day < t && !r.locked) {
        r.locked = true; r.lockedAt = new Date().toISOString();
        this.log({ action: 'Verification record locked', rmId: r.rm, dealerId: r.dealerId || '', chassis: r.chassis || '', leadDay: day, prev: r.available ? 'Available' : 'Not Available', next: 'Locked (read-only)', remarks: 'Reporting date ended at midnight Sri Lanka time', actor: { id: 'SYSTEM', name: 'System' } });
      }
    }));
  },
  saveLead(user, dealerId, day, count, { zeroConfirmed = false } = {}) {
    this.guardWrite(user);
    const d = this.dealer(dealerId); if (!d) throw new Error('Dealer not found');
    const can = this.leadEditable(user, d, day); if (!can.ok) throw new Error(can.reason);
    const n = Number(count);
    if (!Number.isInteger(n) || n < 0 || n > 999) throw new Error('Lead count must be a whole number from 0 to 999.');
    if (n === 0 && !zeroConfirmed) throw new Error('Zero leads must be confirmed.');
    DB.leads[dealerId] = DB.leads[dealerId] || {};
    const old = DB.leads[dealerId][day]; const now = new Date().toISOString(); const t = todayISO();
    const uid = user.rmId || 'Admin'; const uname = user.name;
    if (old && old.c === n) return { unchanged: true, prev: old.c };
    const prev = old ? old.c : null; let action;
    if (old) {
      action = user.role === 'admin' && (old.by !== 'Admin' || day < addDays(t, -30)) ? 'Administrative correction' : 'Lead count edited';
      Object.assign(old, { c: n, z: n === 0, mby: uid, mbyName: uname, mat: now });
    } else {
      DB.meta.seq.lead = (DB.meta.seq.lead || 0) + 1;
      DB.leads[dealerId][day] = { id: `LD-${pad(DB.meta.seq.lead, 6)}`, dealerId, day, rm: this.leadRmOn(dealerId, day), c: n, z: n === 0, by: uid, byName: uname, at: now, mby: uid, mbyName: uname, mat: now, ...this.stampTiming('lead', day) };
      action = n === 0 ? 'Zero leads confirmed' : day < t ? 'Historical lead entry' : 'New lead submission';
    }
    if (n === 0 && (!old || old.c !== 0)) { const rmx = this.rm(this.leadRmOn(dealerId, day)) || {}; this.notify('zero_leads', this.adminRecipients(), { rm_name: rmx.name || '', dealer_name: d.name, city: d.town, reporting_date: dmy(day) }); }
    this.log({ action, rmId: this.leadRmOn(dealerId, day), dealerId, leadDay: day, prev: prev ?? '', next: n, remarks: `Reporting date: ${dmy(day)}${n === 0 ? ' · zero leads confirmed' : ''}${!old && day < t && n === 0 ? ' · historical entry' : ''}` });
    this.save();
    return { prev, created: !old };
  },

  /* ---- Activity log (kept in this browser; not a production audit trail) ---- */
  log({ action, rmId = '', dealerId = '', chassis = '', prev = '', next = '', remarks = '', actor = null, leadDay = '' }) {
    const a = actor || currentActor();
    DB.meta.seq.activity += 1;
    DB.activity.unshift({ id: `ACT-${pad(DB.meta.seq.activity, 6)}`, ts: new Date().toISOString(), by: a.name, byId: a.id, rmId, dealerId, chassis, action, prev: String(prev ?? ''), next: String(next ?? ''), remarks, ...(leadDay ? { leadDay } : {}) });
    if (DB.activity.length > 2000) DB.activity.length = 2000;
  },

  /* ---- Regional Manager master ---- */
  nextRmId() { return rmIdOf(DB.meta.seq.rm + 1); },
  validateRM(p, excludeId = null, relaxed = false) {
    const e = {};
    const others = DB.rms.filter((r) => r.id !== excludeId);
    const otherUsers = DB.users.filter((u) => !(u.rmId && u.rmId === excludeId));
    if (!p.name || p.name.trim().length < 3) e.name = 'Full name is required (at least 3 characters).';
    if (!p.empNo) { if (!relaxed) e.empNo = 'Employee / EPF number is required.'; }
    else if (others.some((r) => r.empNo.toLowerCase() === p.empNo.toLowerCase())) e.empNo = `Employee number ${p.empNo} is already registered.`;
    if (!p.mobile) { if (!relaxed) e.mobile = 'Mobile number is required.'; }
    else if (!normMobile(p.mobile)) e.mobile = 'Enter a valid Sri Lankan mobile number, e.g. 077 123 4567 or +94 77 123 4567.';
    if (p.whatsapp && !normMobile(p.whatsapp)) e.whatsapp = 'Enter a valid Sri Lankan mobile number or leave blank.';
    if (!p.email) { if (!relaxed) e.email = 'Official email address is required.'; }
    else if (!EMAIL_RE.test(p.email)) e.email = 'Enter a valid email address.';
    else if (others.some((r) => r.email.toLowerCase() === p.email.toLowerCase()) || otherUsers.some((u) => (u.email || '').toLowerCase() === p.email.toLowerCase())) e.email = 'This email address is already in use.';
    if (p.province && !PROVINCES.includes(p.province)) e.province = 'Choose a province from the list.';
    if ((p.districts || []).some((d) => !DISTRICTS.includes(d))) e.districts = 'One or more districts are not recognised.';
    if (!p.username) e.username = 'Username is required.';
    else if (!USERNAME_RE.test(p.username)) e.username = 'Use 3–30 lowercase letters, numbers, dots, hyphens or underscores.';
    else if (otherUsers.some((u) => u.username.toLowerCase() === p.username.toLowerCase())) e.username = `Username “${p.username}” is already taken.`;
    if (p.joined && p.joined > todayISO()) e.joined = 'Date joined cannot be in the future.';
    return e;
  },
  clean(p) {
    return {
      name: (p.name || '').trim().replace(/\s+/g, ' '), empNo: (p.empNo || '').trim().toUpperCase(), designation: (p.designation || '').trim() || 'Regional Manager',
      mobile: normMobile(p.mobile) || (p.mobile || '').trim(), whatsapp: p.whatsapp ? (normMobile(p.whatsapp) || p.whatsapp.trim()) : '',
      email: (p.email || '').trim().toLowerCase(), photo: p.photo || '', joined: p.joined || '', province: p.province || '', districts: [...new Set(p.districts || [])],
      region: (p.region || '').trim(), reportingManager: (p.reportingManager || '').trim(), username: (p.username || '').trim().toLowerCase(),
      status: p.status === 'inactive' ? 'inactive' : 'active', loginEnabled: p.loginEnabled !== false, remarks: (p.remarks || '').trim(),
    };
  },
  createRM(raw, { remarks = '', relaxed = false } = {}) {
    const p = this.clean(raw);
    const errors = this.validateRM(p, null, relaxed);
    if (Object.keys(errors).length) return { errors };
    DB.meta.seq.rm += 1; // IDs are never reused, even after deactivation
    const id = rmIdOf(DB.meta.seq.rm); const now = new Date().toISOString();
    const rm = { id, seq: DB.meta.seq.rm, name: p.name, empNo: p.empNo, designation: p.designation, mobile: p.mobile, whatsapp: p.whatsapp, email: p.email, photo: p.photo, joined: p.joined, province: p.province, districts: p.districts, region: p.region, reportingManager: p.reportingManager, status: p.status, remarks: p.remarks, color: RM_COLORS[(DB.meta.seq.rm - 1) % RM_COLORS.length], createdAt: now, updatedAt: now };
    DB.rms.push(rm);
    DB.users.push({ id: `U-${id}`, type: 'rm', rmId: id, username: p.username, loginEnabled: p.loginEnabled, lastLogin: null, demo: true });
    this.log({ action: 'RM created', rmId: id, next: `${rm.name} · ${rm.region || 'No region'} · ${p.status === 'active' ? 'Active' : 'Inactive'}`, remarks: remarks || p.remarks });
    this.save();
    return { rm };
  },
  updateRM(id, raw) {
    const rm = this.rm(id); const user = this.userOfRm(id);
    const p = this.clean(raw);
    const errors = this.validateRM(p, id, !rm.empNo || !rm.mobile || !rm.email);
    if (Object.keys(errors).length) return { errors };
    const labels = { name: 'Full name', empNo: 'Employee number', designation: 'Designation', mobile: 'Mobile', whatsapp: 'WhatsApp', email: 'Email', joined: 'Date joined', province: 'Province', districts: 'Districts', region: 'Region', reportingManager: 'Reporting manager', remarks: 'Remarks', photo: 'Profile photo' };
    let changed = 0;
    Object.keys(labels).forEach((k) => {
      const a = Array.isArray(rm[k]) ? rm[k].join(', ') : rm[k] || ''; const b = Array.isArray(p[k]) ? p[k].join(', ') : p[k] || '';
      if (a !== b) { changed += 1; this.log({ action: 'RM information updated', rmId: id, prev: k === 'photo' ? (a ? 'Photo set' : 'No photo') : `${labels[k]}: ${a || '—'}`, next: k === 'photo' ? (b ? 'Photo updated' : 'Photo removed') : `${labels[k]}: ${b || '—'}` }); rm[k] = p[k]; }
    });
    if (user.username !== p.username) { changed += 1; this.log({ action: 'RM information updated', rmId: id, prev: `Username: ${user.username}`, next: `Username: ${p.username}` }); user.username = p.username; }
    if (rm.status !== p.status) { changed += 1; this.setStatus(id, p.status, 'Changed from edit form', true); }
    if (user.loginEnabled !== p.loginEnabled) { changed += 1; this.setLogin(id, p.loginEnabled, 'Changed from edit form', true); }
    if (changed) rm.updatedAt = new Date().toISOString();
    this.save();
    return { rm, changed };
  },
  setStatus(id, status, remarks = '', noSave = false) {
    const rm = this.rm(id); if (rm.status === status) return;
    const prev = rm.status; rm.status = status; rm.updatedAt = new Date().toISOString();
    const n = this.dealersOfRm(id).length;
    this.log({ action: status === 'active' ? 'RM activated' : 'RM deactivated', rmId: id, prev: prev === 'active' ? 'Active' : 'Inactive', next: status === 'active' ? 'Active' : 'Inactive', remarks: [remarks, n ? `${n} dealer(s) remain assigned` : ''].filter(Boolean).join(' · ') });
    if (!noSave) this.save();
  },
  setLogin(id, enabled, remarks = '', noSave = false) {
    const u = this.userOfRm(id); if (u.loginEnabled === enabled) return;
    u.loginEnabled = enabled;
    this.log({ action: enabled ? 'Login access enabled' : 'Login access disabled', rmId: id, prev: enabled ? 'Disabled' : 'Enabled', next: enabled ? 'Enabled' : 'Disabled', remarks });
    if (!noSave) this.save();
  },
  orphanDealers() { return DB.dealers.filter((d) => d.active && (this.rm(d.rmId) || {}).status === 'inactive'); },
};

/* ===================== 4. AUTH (FRONT-END SIGN-IN) =====================
   Accounts are derived from the users table. NO passwords are stored:
   every account uses the shared access password below, which only
   exists in this front-end build. Phase 03+ replaces this with Supabase Auth
   (or Firebase Auth), server-side role claims and real session revocation.     */
const DEMO_PASSWORD = 'Demo@2026';
const Auth = {
  accounts() {
    return DB.users.map((u) => {
      if (u.type === 'admin') return { id: u.id, role: 'admin', username: u.username, email: u.email, name: u.name, short: u.name === 'System Administrator' ? 'Administrator' : u.name.split(' ')[0], title: u.designation || 'Platform Administrator', region: 'All regions', loginEnabled: u.loginEnabled !== false, active: u.status !== 'inactive', photo: u.photo || '' };
      const r = Data.rm(u.rmId);
      return { id: u.id, role: 'rm', rmId: r.id, username: u.username, email: r.email, name: r.name, short: r.name.split(' ')[0], title: r.designation, region: r.region || (Data.rmCoverage ? Data.rmCoverage(r.id).provinces.join(' & ') : '') || 'No region set', loginEnabled: u.loginEnabled, active: r.status === 'active', photo: r.photo };
    });
  },
  blockReason(acct) {
    if (!acct) return 'Incorrect username or password. Please check your details and try again.';
    if (!acct.active) return 'This account is deactivated. Please contact the administrator.';
    if (!acct.loginEnabled) return 'Login access is disabled for this account. Please contact the administrator.';
    return '';
  },
  login(identifier, password, remember) {
    const id = identifier.trim().toLowerCase();
    const acct = this.accounts().find((a) => a.username === id || a.email === id);
    if (!acct || password !== DEMO_PASSWORD) return { error: this.blockReason(null) };
    const reason = this.blockReason(acct);
    if (reason) return { error: reason };
    const session = { userId: acct.id, at: new Date().toISOString(), demo: true };
    if (remember) store.set(LS.session, session); else { sessionStore.set(LS.session, session); store.del(LS.session); }
    store.set(LS.lastUser, remember ? acct.username : null);
    const u = Data.user(acct.id); u.lastLogin = session.at;
    if (acct.role === 'rm') Data.log({ action: 'Signed in', rmId: acct.rmId, next: `Signed in as ${acct.username}`, actor: { id: acct.id, name: acct.name } });
    Data.save();
    return { acct };
  },
  current() {
    const s = store.get(LS.session) || sessionStore.get(LS.session);
    if (!s) return { acct: null };
    const legacy = /^U-RM(\d{2})$/.exec(s.userId); // Phase 01 session ids (U-RM01) → U-RM-001
    if (legacy) s.userId = `U-RM-0${legacy[1]}`;
    const acct = this.accounts().find((a) => a.id === s.userId) || null;
    const reason = acct ? this.blockReason(acct) : '';
    if (!acct || reason) { this.logout(); return { acct: null, reason }; }
    return { acct };
  },
  logout() { store.del(LS.session); sessionStore.del(LS.session); },
};
function currentActor() { const u = state.realUser || state.user; return u ? { id: u.id, name: u.name } : { id: 'SYSTEM', name: 'System' }; }

/* ===================== 5. UI COMPONENTS ===================== */
function icons(root) {
  if (window.lucide && window.lucide.createIcons) {
    try { window.lucide.createIcons({ attrs: { 'stroke-width': 1.9 }, ...(root ? { root } : {}) }); } catch { window.lucide.createIcons(); }
  }
}
const badge = (cls, label, plain = false) => `<span class="badge ${cls}${plain ? ' plain' : ''}">${esc(label)}</span>`;
const statusBadge = (s) => badge(STATUS[s].cls, STATUS[s].label);
const availBadge = (a) => badge(AVAIL[a].cls, AVAIL[a].label);
function leadCell(l) {
  if (!l.submitted) return `<span class="badge b-pending plain" title="No lead report has been submitted for this day">${ico('clock')} Not submitted</span>`;
  if (l.count === 0) return `<span class="badge b-zero plain" title="Report submitted: dealer confirmed zero leads">0 · Zero reported</span>`;
  return `<span class="lead-val">${fmt(l.count)}</span>`;
}
function emptyState(icon, title, text, action = '') {
  return `<div class="empty"><div class="ill">${ico(icon)}</div><b>${esc(title)}</b><p>${esc(text)}</p>${action}</div>`;
}
const samplePill = (t = 'Sample data') => (DB && DB.meta && DB.meta.dataset === 'campaign' && /sample/i.test(t) ? `<span class="sample-pill campaign">${ico('database')}${t === 'All figures are sample data' ? 'Campaign dataset' : 'Campaign data'}</span>` : `<span class="sample-pill">${ico('flask-conical')}${esc(t)}</span>`);

/* Toasts */
const TOAST = { success: ['circle-check-big', '#10B981'], error: ['circle-x', '#EF4444'], warning: ['octagon-exclamation-point', '#F59E0B'], info: ['info', '#6366F1'] };
function toast(title, msg = '', type = 'success', timeout = 4200) {
  const [icon, c] = TOAST[type] || TOAST.info;
  const el = document.createElement('div');
  el.className = 'toast'; el.setAttribute('role', 'status');
  el.style.setProperty('--toast-c', c); el.style.setProperty('--toast-t', `${timeout}ms`);
  el.innerHTML = `<div class="ico">${ico(icon)}</div><div><b>${esc(title)}</b>${msg ? `<small>${esc(msg)}</small>` : ''}</div><button class="btn ghost sm" aria-label="Dismiss">${ico('x')}</button>`;
  $('#toasts').appendChild(el); icons(el);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 250); };
  el.querySelector('button').onclick = close;
  setTimeout(close, timeout);
}

/* Modal + confirm dialog */
let lastFocus = null;
function openModal({ title, desc = '', icon = 'info', tone = 'green', body = '', foot = '', wide = false, onMount }) {
  lastFocus = document.activeElement;
  const back = document.createElement('div');
  back.className = 'modal-backdrop';
  back.innerHTML = `<div class="modal ${wide === 'xl' ? 'wide xl' : wide ? 'wide' : ''}" role="dialog" aria-modal="true" aria-labelledby="mTitle">
    <div class="modal-head tone-${tone}"><div class="ico">${ico(icon)}</div><div><h3 id="mTitle">${esc(title)}</h3>${desc ? `<p>${desc}</p>` : ''}</div>
    <button class="btn ghost sm modal-close" data-close aria-label="Close">${ico('x')}</button></div>
    <div class="modal-body">${body}</div>${foot ? `<div class="modal-foot">${foot}</div>` : ''}</div>`;
  $('#modalRoot').appendChild(back); icons(back);
  requestAnimationFrame(() => back.classList.add('open'));
  const close = () => { back.classList.remove('open'); setTimeout(() => back.remove(), 200); document.removeEventListener('keydown', onKey); if (lastFocus && lastFocus.focus) lastFocus.focus(); };
  const onKey = (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'Tab') { // simple focus trap
      const f = $$('button, input, select, textarea, [href]', back).filter((x) => !x.disabled && x.offsetParent !== null);
      if (!f.length) return; const first = f[0]; const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  };
  document.addEventListener('keydown', onKey);
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  $$('[data-close]', back).forEach((b) => { b.onclick = close; });
  const firstInput = $('input, select, textarea', back) || $('.modal-foot .btn:last-child', back);
  setTimeout(() => firstInput && firstInput.focus(), 60);
  if (onMount) onMount(back, close);
  return { el: back, close };
}
function confirmDialog({ title, message, confirmText = 'Confirm', tone = 'primary', icon = 'circle-help' }) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal({
      title, desc: message, icon, tone: tone === 'danger' ? 'red' : 'green',
      foot: `<button class="btn" data-act="no">Cancel</button><button class="btn ${tone === 'danger' ? 'danger' : 'primary'}" data-act="yes">${esc(confirmText)}</button>`,
      onMount(el, close) {
        el.querySelector('[data-act="no"]').onclick = () => { done = true; close(); resolve(false); };
        el.querySelector('[data-act="yes"]').onclick = () => { done = true; close(); resolve(true); };
      },
    });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!done) resolve(false); } });
    obs.observe($('#modalRoot'), { childList: true });
  });
}

/* KPI card */
function trendHTML(cur, prev, { inverse = false, mode = 'abs', label = 'vs prev. day' } = {}) {
  if (prev == null || Number.isNaN(prev)) return '';
  const diff = cur - prev;
  if (diff === 0) return `<span class="trend flat" data-tip="No change ${label}">${ico('minus')}0</span>`;
  const good = inverse ? diff < 0 : diff > 0;
  const txt = mode === 'pct' ? (prev ? `${Math.abs(Math.round((diff / prev) * 100))}%` : '—') : Math.abs(diff);
  return `<span class="trend ${good ? 'up' : 'down'}" data-tip="${diff > 0 ? '+' : '−'}${Math.abs(diff)} ${label}">${ico(diff > 0 ? 'arrow-up-right' : 'arrow-down-right')}${txt}</span>`;
}
function kpi({ label, value, decimals = 0, suffix = '', icon, color = '#10B981', grad, desc = '', trend = '', bar = null, glow = false, go = null, tip = '', text = null }) {
  const g = grad || `linear-gradient(90deg, ${color}, ${color}88)`;
  return `<div class="kpi ${glow ? 'glow' : ''}" style="--kpi-c:${color};--kpi-grad:${g};--kpi-glow:${color}40" ${go ? `role="button" tabindex="0" data-go="${go}" aria-label="${esc(label)} — open details"` : ''} ${tip ? `data-tip="${esc(tip)}"` : ''}>
    <span class="kpi-fx" aria-hidden="true"></span>
    <div class="kpi-top"><div class="kpi-ico">${ico(icon)}</div>${trend}</div>
    <div class="kpi-label">${esc(label)}</div>
    <div class="kpi-value">${text != null ? `<span class="kpi-na">${esc(text)}</span>` : `<span data-count="${value}" data-dec="${decimals}">0</span>${suffix ? `<small>${suffix}</small>` : ''}`}</div>
    ${desc ? `<div class="kpi-desc">${desc}</div>` : ''}
    ${bar != null ? `<div class="kpi-bar"><i style="width:${Math.min(100, Math.max(0, bar))}%"></i></div>` : ''}
  </div>`;
}
function animateCounters(root = document) {
  $$('[data-count]', root).forEach((el) => {
    const to = parseFloat(el.dataset.count) || 0; const dec = +el.dataset.dec || 0;
    if (reducedMotion()) { el.textContent = fmt(to, dec); return; }
    const t0 = performance.now(); const dur = 900;
    const step = (t) => { const p = Math.min(1, (t - t0) / dur); const e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(to * e, dec); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  });
}
function card(title, sub, body, { actions = '', id = '', cls = '' } = {}) {
  return `<section class="card ${cls}" ${id ? `id="${id}"` : ''}><div class="card-head"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ''}</div>${actions}</div><div class="card-body">${body}</div></section>`;
}
function skeletonPage() {
  const k = Array.from({ length: 8 }, () => '<div class="skel" style="height:132px;border-radius:18px"></div>').join('');
  return `<div aria-busy="true" aria-label="Loading">
    <div class="skel" style="height:150px;border-radius:22px;margin-bottom:18px"></div>
    <div class="skel" style="height:74px;border-radius:20px;margin-bottom:18px"></div>
    <div class="kpi-grid">${k}</div>
    <div class="grid g-21"><div class="skel" style="height:340px;border-radius:20px"></div><div class="skel" style="height:340px;border-radius:20px"></div></div></div>`;
}

/* CSV export. Phase 02: server-side Excel export.
   Inside a claude.ai artifact the page uses the platform "downloads" capability;
   opened as a plain file it falls back to a normal browser download. */
let downloadsNs = null;
function warmDownloads() {
  if (!downloadsNs && window.claude && typeof window.claude.use === 'function') downloadsNs = window.claude.use('downloads').catch(() => null);
  return downloadsNs;
}
const MIME = { csv: 'text/csv;charset=utf-8', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', json: 'application/json' };
async function saveFile(filename, data, okMsg = 'File saved.') {
  const pending = warmDownloads();
  if (pending) {
    const dl = await pending;
    if (dl) {
      try { await dl.save({ filename, data }); toast('Export ready', okMsg); return true; }
      catch (err) {
        const code = err && err.code;
        if (code === 'declined') toast('Export cancelled', 'The file was not saved.', 'info', 2600);
        else if (code === 'rate_limited') toast('Please wait', 'A save prompt is already open. Try again in a moment.', 'warning');
        else toast('Export unavailable', 'Saving files is not available in this view. Open the page on a computer to export.', 'warning');
        return false;
      }
    }
    toast('Export unavailable', 'Saving files is not available in this view.', 'warning');
    return false;
  }
  const ext = filename.split('.').pop();
  const blob = new Blob([data], { type: MIME[ext] || 'application/octet-stream' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800);
  toast('Export ready', okMsg);
  return true;
}
const csvText = (headers, rows, note = 'BIKE DEALER CAR CORNER export') => {
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return `\uFEFF${[...(note ? [q(note)] : []), headers.map(q).join(','), ...rows.map((r) => r.map(q).join(','))].join('\r\n')}`;
};
function downloadCSV(filename, headers, rows, okMsg = 'CSV export saved.') { return saveFile(filename, csvText(headers, rows), okMsg); }

/* Reusable data table: search, sort, pagination, sticky header, CSV export,
   optional column chooser (persisted), striped rows, row click and live row updates */
function DataTable(mount, { columns, rows, pageSize = 8, searchPlaceholder = 'Search…', defaultSort = null, defaultDir = 1, exportName = null, toolbarLeft = '', toolbarRight = '', emptyTitle = 'No records found', emptyText = 'Try adjusting your search or filters.', emptyHTML = '', rowKey = null, columnsKey = null, striped = false, compact = false, onRowClick = null, search = true }) {
  const root = typeof mount === 'string' ? document.getElementById(mount) : mount;
  if (!root) return null;
  let data = rows;
  const st = { q: '', sort: defaultSort, dir: defaultDir, page: 1, hidden: new Set(columnsKey ? store.get(columnsKey, columns.filter((c) => c.defaultHidden).map((c) => c.key)) : []) };
  let current = [];
  root.innerHTML = `<div class="table-toolbar"><div class="left">
      ${search ? `<label class="tsearch">${ico('search')}<span class="sr-only">Search table</span><input type="search" placeholder="${esc(searchPlaceholder)}" /></label>` : ''}${toolbarLeft}</div>
      <div class="right"><span class="muted tcount"></span>${toolbarRight}${columnsKey ? `<div class="dropdown-anchor"><button class="btn sm" data-cols aria-haspopup="true">${ico('columns-3')}Columns</button><div class="dropdown cols-dd"></div></div>` : ''}${exportName ? `<button class="btn sm" data-export>${ico('download')}Export CSV</button>` : ''}</div></div>
    <div class="table-scroll"><table class="dt ${striped ? 'striped' : ''} ${compact ? 'compact' : ''}"><thead><tr></tr></thead><tbody></tbody></table></div><div class="pager"></div>`;
  const input = $('.tsearch input', root); const thead = $('thead tr', root); const tbody = $('tbody', root); const pager = $('.pager', root);
  const visible = () => columns.filter((c) => !st.hidden.has(c.key));
  const view = () => {
    let r = data;
    if (st.q) { const q = st.q.toLowerCase(); r = r.filter((x) => columns.some((c) => String(c.search ? c.search(x) : c.value ? c.value(x) : '').toLowerCase().includes(q))); }
    if (st.sort) { const c = columns.find((x) => x.key === st.sort); if (c && c.value) r = [...r].sort((a, b) => { const va = c.value(a); const vb = c.value(b); return (va > vb ? 1 : va < vb ? -1 : 0) * st.dir; }); }
    return r;
  };
  function draw() {
    const cols = visible();
    thead.innerHTML = cols.map((c) => {
      const sorted = st.sort === c.key;
      const aria = sorted ? (st.dir === 1 ? 'ascending' : 'descending') : 'none';
      return c.sortable === false || !c.value
        ? `<th scope="col"><span class="th">${esc(c.label)}</span></th>`
        : `<th scope="col" class="${sorted ? 'sorted' : ''}" aria-sort="${aria}"><button data-sort="${c.key}">${esc(c.label)}${ico(sorted ? (st.dir === 1 ? 'arrow-up' : 'arrow-down') : 'arrow-up-down')}</button></th>`;
    }).join('');
    const all = view(); const pages = Math.max(1, Math.ceil(all.length / pageSize));
    st.page = Math.min(st.page, pages);
    current = all.slice((st.page - 1) * pageSize, st.page * pageSize);
    tbody.innerHTML = current.length
      ? current.map((r, i) => `<tr data-i="${i}" ${rowKey ? `data-key="${esc(rowKey(r))}"` : ''} ${onRowClick ? 'class="clickable"' : ''}>${cols.map((c) => `<td>${c.render ? c.render(r) : esc(c.value(r))}</td>`).join('')}</tr>`).join('')
      : `<tr><td colspan="${cols.length}">${emptyHTML || emptyState('search-x', emptyTitle, emptyText)}</td></tr>`;
    $('.tcount', root).textContent = `${all.length} record${all.length === 1 ? '' : 's'}`;
    const from = all.length ? (st.page - 1) * pageSize + 1 : 0; const to = Math.min(all.length, st.page * pageSize);
    let btns = '';
    for (let i = 1; i <= pages; i++) btns += `<button class="${i === st.page ? 'on' : ''}" data-page="${i}" aria-label="Page ${i}" ${i === st.page ? 'aria-current="page"' : ''}>${i}</button>`;
    pager.innerHTML = `<span>Showing <b>${from}–${to}</b> of <b>${all.length}</b></span><div class="pages"><button data-page="${st.page - 1}" ${st.page === 1 ? 'disabled' : ''} aria-label="Previous page">${ico('chevron-left')}</button>${btns}<button data-page="${st.page + 1}" ${st.page === pages ? 'disabled' : ''} aria-label="Next page">${ico('chevron-right')}</button></div>`;
    icons(root);
  }
  if (input) input.addEventListener('input', debounce(() => { st.q = input.value.trim(); st.page = 1; draw(); }, 140));
  thead.addEventListener('click', (e) => { const b = e.target.closest('[data-sort]'); if (!b) return; const k = b.dataset.sort; if (st.sort === k) st.dir *= -1; else { st.sort = k; st.dir = 1; } draw(); });
  pager.addEventListener('click', (e) => { const b = e.target.closest('[data-page]'); if (!b || b.disabled) return; st.page = +b.dataset.page; draw(); });
  if (onRowClick) tbody.addEventListener('click', (e) => { if (e.target.closest('button, a, input, label')) return; const tr = e.target.closest('tr[data-i]'); if (tr) onRowClick(current[+tr.dataset.i]); });
  if (columnsKey) {
    const btn = $('[data-cols]', root); const dd = $('.cols-dd', root);
    const drawCols = () => { dd.innerHTML = `<div class="dd-head"><b>Visible columns</b></div>${columns.filter((c) => c.hideable !== false).map((c) => `<label class="dd-item check"><input type="checkbox" value="${c.key}" ${st.hidden.has(c.key) ? '' : 'checked'} /> ${esc(c.label)}</label>`).join('')}<button class="dd-item" data-cols-reset>${ico('rotate-ccw')}Restore defaults</button>`; icons(dd); };
    btn.addEventListener('click', (e) => { e.stopPropagation(); closeDropdowns(dd); drawCols(); dd.classList.toggle('open'); });
    dd.addEventListener('change', (e) => { const k = e.target.value; if (e.target.checked) st.hidden.delete(k); else st.hidden.add(k); store.set(columnsKey, [...st.hidden]); draw(); });
    dd.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('[data-cols-reset]')) { st.hidden = new Set(columns.filter((c) => c.defaultHidden).map((c) => c.key)); store.set(columnsKey, [...st.hidden]); drawCols(); draw(); } });
  }
  const ex = $('[data-export]', root);
  if (ex) ex.onclick = () => {
    const cols = columns.filter((c) => c.csv !== false && c.value);
    downloadCSV(`${exportName}-${todayISO()}.csv`, cols.map((c) => c.label), view().map((r) => cols.map((c) => (c.csv ? c.csv(r) : c.value(r)))), `${view().length} rows exported as CSV.`);
  };
  draw();
  return { draw, view, search(q) { if (input) input.value = q; st.q = q; st.page = 1; draw(); }, setRows(r) { data = r; draw(); }, root };
}

/* ===================== 6. CHARTS ===================== */
const Charts = {
  inst: {},
  destroyAll() { Object.values(this.inst).forEach((c) => { try { c.destroy(); } catch { /* noop */ } }); this.inst = {}; },
  make(id, config) {
    const el = document.getElementById(id);
    if (!el) return null;
    if (!window.Chart) { el.parentElement.innerHTML = emptyState('wifi-off', 'Charts unavailable', 'Chart.js could not be loaded. Check your internet connection (CDN).'); icons(); return null; }
    if (this.inst[id]) this.inst[id].destroy();
    this.inst[id] = new window.Chart(el.getContext('2d'), config);
    return this.inst[id];
  },
};
const cssVar = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function hexA(hex, a) { const h = hex.replace('#', ''); const n = parseInt(h, 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; }
function vGradient(color, a1 = 0.38, a2 = 0) {
  return (c) => { const { ctx, chartArea } = c.chart; if (!chartArea) return hexA(color, a1); const g = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom); g.addColorStop(0, hexA(color, a1)); g.addColorStop(1, hexA(color, a2)); return g; };
}
function hGradient(c1, c2) {
  return (c) => { const { ctx, chartArea } = c.chart; if (!chartArea) return c1; const g = ctx.createLinearGradient(chartArea.left, 0, chartArea.right, 0); g.addColorStop(0, c1); g.addColorStop(1, c2); return g; };
}
function setupChartDefaults() {
  if (!window.Chart) return;
  const C = window.Chart;
  C.defaults.font.family = 'Inter, system-ui, sans-serif';
  C.defaults.font.size = 12;
  C.defaults.color = cssVar('--text-3');
  C.defaults.plugins.tooltip.backgroundColor = '#0B1322';
  C.defaults.plugins.tooltip.borderColor = 'rgba(148,163,184,.25)';
  C.defaults.plugins.tooltip.borderWidth = 1;
  C.defaults.plugins.tooltip.padding = 12;
  C.defaults.plugins.tooltip.cornerRadius = 10;
  C.defaults.plugins.tooltip.titleFont = { family: 'Plus Jakarta Sans', weight: '700', size: 13 };
  C.defaults.plugins.tooltip.bodyFont = { family: 'Inter', size: 12 };
  C.defaults.plugins.tooltip.boxPadding = 6;
  C.defaults.plugins.tooltip.usePointStyle = true;
  C.defaults.plugins.legend.display = false;
  C.defaults.animation = reducedMotion() ? false : { duration: 900, easing: 'easeOutQuart' };
}
function axes({ yTitle = '', stacked = false, horizontal = false, max = null } = {}) {
  const grid = cssVar('--chart-grid'); const text = cssVar('--text-3');
  const valueAxis = { beginAtZero: true, grid: { color: grid }, border: { display: false }, ticks: { color: text, precision: 0, padding: 6 }, title: yTitle ? { display: true, text: yTitle, color: text, font: { size: 11, weight: '600' } } : undefined, stacked, ...(max != null ? { max } : {}) };
  const catAxis = { grid: { display: false }, border: { display: false }, ticks: { color: text, maxRotation: 0, autoSkipPadding: 14 }, stacked };
  return horizontal ? { x: valueAxis, y: { ...catAxis, ticks: { ...catAxis.ticks, autoSkip: false } } } : { x: catAxis, y: valueAxis };
}
const baseOpts = (extra = {}) => ({ responsive: true, maintainAspectRatio: false, interaction: { mode: 'index', intersect: false }, animation: reducedMotion() ? false : { duration: 900, easing: 'easeOutQuart' }, animations: { colors: false }, ...extra });

/* ===================== 7. STATE, VIEW MODEL & METRICS ===================== */
const state = { user: null, route: 'dashboard', filters: null, table: null, navToken: 0 };
function defaultFilters() { return { asOf: todayISO(), range: '30', from: '', to: '', rm: 'all', dealer: 'all', district: 'all', model: 'all', vstatus: 'all', avail: 'all' }; }
function loadFilters() {
  const f = { ...defaultFilters(), ...(store.get(`${LS.filters}.${state.user.id}`) || {}) };
  f.asOf = todayISO(); // always open on today's operations
  if (state.user.role !== 'admin') f.rm = 'all';
  return f;
}
const saveFilters = () => { if (!state.user.preview) store.set(`${LS.filters}.${state.user.id}`, { ...state.filters, asOf: undefined }); };
const filtersActive = (f) => ['rm', 'dealer', 'district', 'model', 'vstatus', 'avail'].some((k) => f[k] !== 'all') || f.asOf !== todayISO() || f.range !== '30';

function resolveRange(f) {
  const latest = f.asOf; const earliest = DB.meta.firstLeadDay;
  let from; let to = latest;
  switch (f.range) {
    case '7': from = addDays(latest, -6); break;
    case '14': from = addDays(latest, -13); break;
    case 'mtd': from = `${latest.slice(0, 8)}01`; break;
    case 'custom': from = f.from || addDays(latest, -6); to = f.to && f.to < latest ? f.to : latest; break;
    default: from = addDays(latest, -29);
  }
  if (from < earliest) from = earliest;
  if (to < earliest) to = earliest;
  if (from > to) from = to;
  return dateRange(from, to);
}
const RANGE_LABEL = { 7: 'Last 7 days', 14: 'Last 14 days', 30: 'Last 30 days', mtd: 'Month to date', custom: 'Custom range' };

function buildView(user, f) {
  const asOf = f.asOf; const leadDay = asOf;
  let dealers = Data.dealersFor(user).filter((d) => d.active);
  if (user.role === 'admin' && f.rm !== 'all') dealers = dealers.filter((d) => d.rmId === f.rm);
  if (f.dealer !== 'all') dealers = dealers.filter((d) => d.id === f.dealer);
  if (f.district !== 'all') dealers = dealers.filter((d) => d.district === f.district);
  let vehicles = Data.vehiclesOf(dealers.map((d) => d.id)).filter((v) => !v.allocatedOn || v.allocatedOn <= asOf);
  if (f.model !== 'all') vehicles = vehicles.filter((v) => v.modelId === f.model);
  if (f.vstatus !== 'all') vehicles = vehicles.filter((v) => Data.status(v.id, asOf) === f.vstatus);
  if (f.avail !== 'all') vehicles = vehicles.filter((v) => availabilityOf(Data.status(v.id, asOf)) === f.avail);
  if (f.model !== 'all' || f.vstatus !== 'all' || f.avail !== 'all') { const ids = new Set(vehicles.map((v) => v.dealerId)); dealers = dealers.filter((d) => ids.has(d.id)); }
  const days = resolveRange(f);
  const rmIds = [...new Set(dealers.map((d) => d.rmId))];
  const narrowed = f.dealer !== 'all' || f.district !== 'all' || f.model !== 'all' || f.vstatus !== 'all' || f.avail !== 'all';
  const rmsInView = user.role !== 'admin' ? DB.rms.filter((r) => r.id === user.rmId)
    : f.rm !== 'all' ? DB.rms.filter((r) => r.id === f.rm)
      : narrowed ? DB.rms.filter((r) => rmIds.includes(r.id)) : DB.rms.filter((r) => r.status === 'active' || rmIds.includes(r.id));
  return { user, f, asOf, leadDay, days, dealers, vehicles, rms: rmsInView, isToday: asOf === todayISO() };
}
const countStatus = (vehicles, day, s) => vehicles.filter((v) => Data.status(v.id, day) === s).length;
const leadsOnDay = (dealers, day) => sum(dealers.map((d) => Data.lead(d.id, day).count));
const leadSeries = (dealers, days) => days.map((d) => leadsOnDay(dealers, d));
const dealerTotal = (d, days) => sum(days.map((x) => Data.lead(d.id, x).count));
function compliance(dealers, vehicles, day) {
  // Daily reporting compliance = (lead reports received for the day + vehicles verified for the day) ÷ expected submissions
  // Only eligible obligations count: a dealer owes a lead report from the day its first vehicle was delivered;
  // a confirmed zero counts as reported, a blank does not. A vehicle owes a daily verification from its allocation date.
  const leadDay = day;
  const dueVehicles = vehicles.filter((v) => Data.verifEligible(v, day));
  const dueDealers = dealers.filter((d) => Data.leadEligible(d, leadDay));
  const leadOk = dueDealers.filter((d) => Data.lead(d.id, leadDay).submitted).length;
  const verOk = dueVehicles.filter((v) => Data.verification(v.id, day)).length;
  const expected = dueDealers.length + dueVehicles.length;
  return { pct: pct(leadOk + verOk, expected), leadOk, verOk, expected };
}
function mtdInfo(dealers, asOf) {
  const leadDay = asOf;
  const monthStart = `${leadDay.slice(0, 8)}01`;
  const dim = daysInMonth(leadDay);
  const elapsed = dateRange(monthStart, leadDay).filter((d) => d >= DB.meta.firstLeadDay);
  const total = sum(elapsed.map((d) => leadsOnDay(dealers, d)));
  const target = sum(dealers.map((d) => d.monthlyTarget || 0));
  const daysElapsed = +leadDay.slice(8, 10);
  const projected = daysElapsed ? Math.round((total / daysElapsed) * dim) : 0;
  return { monthStart, dim, elapsed, total, target, projected, daysElapsed, monthLabel: fmtDate(leadDay, { month: 'long', year: 'numeric' }) };
}
function monitoringRows(view) {
  return view.vehicles.map((v) => {
    const d = Data.dealer(v.dealerId); const rm = Data.rm(d.rmId); const rec = Data.verification(v.id, view.asOf);
    const status = rec ? rec.status : 'pending'; const lead = Data.lead(d.id, view.leadDay);
    const stamps = [rec && rec.at, lead.at].filter(Boolean).sort();
    return { v, d, rm, model: Data.model(v.modelId), rec, status, avail: availabilityOf(status), lead, updated: stamps[stamps.length - 1] || null };
  });
}
function attentionItems(view) {
  const { asOf, leadDay, vehicles, dealers } = view;
  const names = (arr) => arr.map((x) => (x.dealerId ? Data.dealer(x.dealerId).name : x.name));
  const pending = vehicles.filter((v) => Data.status(v.id, asOf) === 'pending');
  const mismatch = vehicles.filter((v) => Data.status(v.id, asOf) === 'mismatch');
  const unavailable = vehicles.filter((v) => Data.status(v.id, asOf) === 'unavailable');
  const missing = dealers.filter((d) => Data.leadEligible(d, leadDay) && !Data.lead(d.id, leadDay).submitted);
  const zero = dealers.filter((d) => { const l = Data.lead(d.id, leadDay); return l.submitted && l.count === 0; });
  const overdue = dealers.filter((d) => {
    const leadsLate = Data.leadEligible(d, addDays(leadDay, -1)) && !Data.lead(d.id, leadDay).submitted && !Data.lead(d.id, addDays(leadDay, -1)).submitted;
    const verLate = Data.vehiclesOf([d.id]).some((v) => !Data.verification(v.id, asOf) && !Data.verification(v.id, addDays(asOf, -1)));
    return leadsLate || verLate;
  });
  return [
    { key: 'pending', tone: 'amber', icon: 'hourglass', title: 'Pending daily confirmations', sub: 'Vehicles not yet verified', list: names(pending), action: { label: 'Review', filter: { vstatus: 'pending' } } },
    { key: 'missing', tone: 'orange', icon: 'file-clock', title: 'Missing lead submissions', sub: `No report for ${fmtDate(leadDay)}`, list: names(missing), action: { label: 'Follow up', route: 'lead-management' } },
    { key: 'zero', tone: 'blue', icon: 'circle-dashed', title: 'Dealers reporting zero leads', sub: `Reported 0 for ${fmtDate(leadDay)}`, list: names(zero), action: { label: 'View', route: 'lead-management' } },
    { key: 'unavailable', tone: 'red', icon: 'circle-x', title: 'Vehicles not available', sub: 'Marked NO by the RM', list: names(unavailable), details: unavailable.map((v) => { const d = Data.dealer(v.dealerId); const r = Data.verification(v.id, asOf); return { d, v, r, rm: Data.rm(r.rm || d.rmId) || {} }; }), action: { label: 'Review', route: 'daily-verification' } },
    { key: 'overdue', tone: 'red', icon: 'alarm-clock', title: 'Overdue submissions', sub: 'Missing for 2+ consecutive days', list: names(overdue), action: { label: 'Send reminder', remind: true } },
    ...(view.user.role === 'admin' ? [{ key: 'orphan', tone: 'red', icon: 'user-x', title: 'Dealers under inactive RMs', sub: 'Reassignment required', list: dealers.filter((d) => (Data.rm(d.rmId) || {}).status === 'inactive').map((d) => d.name), action: { label: 'Review', route: 'rm-management' } }] : []),
  ];
}

/* ===================== 8. NAVIGATION & ROUTES ===================== */
const ROUTES = {
  dashboard: { title: 'Dashboard', icon: 'layout-dashboard', roles: ['admin', 'rm'], group: 'Overview' },
  'rm-management': { title: 'RM Management', icon: 'user-cog', roles: ['admin'], group: 'Master Data' },
  'dealer-management': { title: 'Dealer Management', icon: 'store', roles: ['admin'], group: 'Master Data' },
  'rm-allocation': { title: 'RM Allocation', icon: 'network', roles: ['admin'], group: 'Master Data' },
  'vehicle-allocation': { title: 'Vehicle Allocation', icon: 'car', roles: ['admin'], group: 'Operations' },
  'daily-verification': { title: 'Daily Verification', icon: 'scan-line', roles: ['admin', 'rm'], group: 'Operations' },
  'lead-management': { title: 'Lead Management', icon: 'trending-up', roles: ['admin', 'rm'], group: 'Operations' },
  'performance-analytics': { title: 'Performance Analytics', icon: 'chart-no-axes-combined', roles: ['admin'], group: 'Analytics' },
  'admin-settings': { title: 'Settings', icon: 'settings', roles: ['admin'], group: 'Administration' },
  'my-dealers': { title: 'My Dealers', icon: 'store', roles: ['rm'], group: 'My Network' },
  'reports-history': { title: 'Reports & History', icon: 'archive', roles: ['admin', 'rm'], group: 'Reports' },
  profile: { title: 'My Profile', icon: 'circle-user', roles: ['admin', 'rm'], group: 'Account' },
  'rm-profile': { title: 'RM Profile', icon: 'id-card', roles: ['admin'], group: 'Master Data', parent: 'rm-management' },
  'dealer-profile': { title: 'Dealer Profile', icon: 'store', roles: ['admin', 'rm'], group: 'Master Data', parent: 'dealer-management' },
};
const NAV = {
  admin: [
    { group: 'Overview', items: ['dashboard'] },
    { group: 'Master Data', items: ['rm-management', 'dealer-management', 'rm-allocation'] },
    { group: 'Operations', items: ['vehicle-allocation', 'daily-verification', 'lead-management'] },
    { group: 'Analytics', items: ['performance-analytics', 'reports-history'] },
    { group: 'Administration', items: ['admin-settings'] },
    { group: 'Account', items: ['profile', 'logout'] },
  ],
  rm: [
    { group: 'Overview', items: ['dashboard'] },
    { group: 'My Network', items: ['my-dealers'] },
    { group: 'Daily Operations', items: ['daily-verification', 'lead-management'] },
    { group: 'Reports', items: ['reports-history'] },
    { group: 'Account', items: ['profile', 'logout'] },
  ],
};
function navBadges(user) {
  const t = todayISO(); const dealers = Data.dealersFor(user); const vehicles = Data.vehiclesOf(dealers.map((d) => d.id));
  const verif = vehicles.filter((v) => Data.verifEligible(v, t) && !Data.verification(v.id, t)).length;
  const leads = dealers.filter((d) => Data.leadEligible(d, t) && !Data.lead(d.id, t).submitted).length;
  const orphans = user.role === 'admin' ? DB.rms.filter((r) => r.status !== 'active' && Data.dealersOfRm(r.id).length).length : 0;
  return { 'daily-verification': verif, 'lead-management': leads, 'rm-management': orphans, 'admin-settings': user.role === 'admin' ? pendingPw() : 0 };
}
const go = (route) => { if (location.hash.replace(/^#\/?/, '') !== route) location.hash = `#${route}`; else router(); };

/* ===================== 7b. SHELL ===================== */
function renderShell() {
  const u = state.user;
  const collapsed = store.get(LS.sidebar, false) && window.innerWidth > 1024;
  $('#root').innerHTML = `
  <div class="app ${collapsed ? 'collapsed' : ''} ${u.preview ? 'previewing' : ''}" id="app">
    <aside class="sidebar" id="sidebar" aria-label="Main navigation">
      <div class="sb-brand">
        <a class="sb-wordmark" href="#dashboard" title="${APP.name}">${wordmark('wm-sb')}<span class="wm-mini" aria-hidden="true">BD<br/>CC</span></a>
        <div class="sb-app"><span>${APP.subtitle}</span></div>
      </div>
      <nav class="sb-nav" id="sbNav"></nav>
      <div class="sb-foot">
        <div class="sb-user">
          ${avatarHTML(u)}
          <div class="meta"><b>${esc(u.name)}</b><span class="role-badge ${u.role}">${u.role === 'admin' ? `${ico('shield-check')}Admin` : `${ico('map-pin')}RM · ${esc(u.region)}`}</span></div>
        </div>
        <button class="sb-collapse" id="sbCollapse" aria-label="Collapse sidebar">${ico('panel-left-close')}<span>Collapse sidebar</span></button>
      </div>
    </aside>
    <div class="mobile-scrim" id="scrim"></div>
    <div class="main">
      ${u.preview ? `<div class="preview-bar" role="status">${ico('eye')}<span><b>Admin Preview Mode</b> · Viewing as ${esc(u.name)} (${esc(u.rmId)}) · read-only, no RM password used</span><button class="btn sm" data-exit-preview>${ico('log-out')}Exit Preview – Return to Admin</button></div>` : ''}
      <header class="header" id="header">
        <button class="icon-btn hamburger" id="hamburger" aria-label="Open navigation menu">${ico('menu')}</button>
        <div class="hdr-title"><h1 id="pageTitle">Dashboard</h1><nav class="crumbs" id="crumbs" aria-label="Breadcrumb"></nav></div>
        <div class="hdr-spacer"></div>
        <div class="search" role="search">${ico('search')}<input id="globalSearch" type="search" placeholder="Search dealers, chassis, pages…" aria-label="Global search" autocomplete="off" /><kbd>/</kbd>
          <div class="dropdown search-results" id="searchResults" role="listbox"></div></div>
        <div class="clock" id="clock" aria-live="off"><b>--:--</b><span>Sri Lanka</span></div>
        <label class="hdr-range control" style="gap:0"><span class="sr-only">Date range</span>
          <select class="select" id="hdrRange" style="height:40px;width:150px" aria-label="Date range">
            ${Object.entries(RANGE_LABEL).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}
          </select></label>
        <div class="dropdown-anchor"><button class="icon-btn" id="bellBtn" aria-label="Notifications" aria-haspopup="true">${ico('bell')}<span class="dot hidden" id="bellDot"></span></button>
          <div class="dropdown notif-dd" id="notifDD"></div></div>
        <button class="icon-btn theme-toggle" id="themeBtn" aria-label="Toggle light or dark mode" data-tip="Light / dark mode">${ico('moon', 'class="moon"')}${ico('sun', 'class="sun"')}</button>
        <div class="dropdown-anchor">
          <button class="profile-btn" id="profileBtn" aria-haspopup="true" aria-label="Open profile menu">
            ${avatarHTML(u)}
            <div class="who"><b>${esc(u.role === 'admin' ? 'Administrator' : u.name)}</b><span class="role-badge ${u.role}">${u.role === 'admin' ? 'ADMIN' : 'REGIONAL MANAGER'}</span></div>
            ${ico('chevron-down')}
          </button>
          <div class="dropdown" id="profileDD" role="menu">
            <div class="dd-head"><b>${esc(u.name)}</b><div class="muted" style="font-size:12px">${esc(u.email)}</div></div>
            <button class="dd-item" data-go="profile" role="menuitem">${ico('circle-user')}My Profile</button>
            ${u.role === 'admin' ? `<button class="dd-item" data-go="admin-settings" role="menuitem">${ico('settings')}Settings</button>` : `<button class="dd-item" data-go="reports-history" role="menuitem">${ico('archive')}Reports & History</button>`}
            <button class="dd-item" data-theme-toggle role="menuitem">${ico('sun-moon')}Toggle theme</button>
            <button class="dd-item danger" data-logout role="menuitem">${ico('log-out')}${u.preview ? 'Exit preview' : 'Logout'}</button>
          </div>
        </div>
      </header>
      <main class="content" id="content" tabindex="-1"></main>
      <footer class="app-footer"><span style="margin-left:auto">${APP.version} · ${samplePill('All figures are sample data')}</span></footer>
    </div>
  </div>`;
  renderNav();
  bindShell();
  tickClock(); clearInterval(state.clockTimer); state.clockTimer = setInterval(tickClock, 1000);
  icons();
}
function renderNav() {
  const u = state.user; const closed = store.get(LS.groups, {}); const badges = navBadges(u);
  $('#sbNav').innerHTML = NAV[u.role].map((g) => `
    <div class="nav-group ${closed[g.group] ? 'closed' : ''}" data-group="${g.group}">
      <button class="nav-group-btn" aria-expanded="${!closed[g.group]}"><span>${g.group}</span>${ico('chevron-down')}</button>
      <div class="nav-items">${g.items.map((k) => {
        if (k === 'logout') return `<button class="nav-item logout" data-logout data-tip="${u.preview ? 'Exit preview' : 'Logout'}">${ico('log-out')}<span class="label">${u.preview ? 'Exit preview' : 'Logout'}</span></button>`;
        const r = ROUTES[k]; const b = badges[k];
        return `<a class="nav-item" href="#${k}" data-route="${k}" data-tip="${r.title}">${ico(r.icon)}<span class="label">${r.title}</span>${b ? `<span class="nav-badge ${k === 'lead-management' ? 'amber' : ''}" aria-label="${b} items need attention">${b}</span>` : ''}</a>`;
      }).join('')}</div>
    </div>`).join('');
  icons($('#sbNav'));
  markActive();
}
function markActive() { let cur = (ROUTES[state.route] && ROUTES[state.route].parent) || state.route; if (state.user && state.user.role === 'rm' && cur === 'dealer-management') cur = 'my-dealers'; $$('.nav-item[data-route]').forEach((a) => { const on = a.dataset.route === cur; a.classList.toggle('active', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); }
function tickClock() {
  const el = $('#clock'); if (!el) return;
  const now = new Date();
  el.querySelector('b').textContent = now.toLocaleTimeString('en-GB', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });
  el.querySelector('span').textContent = `${now.toLocaleDateString('en-GB', { timeZone: APP.tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · Sri Lanka`;
}
function closeDropdowns(except) { $$('.dropdown.open').forEach((d) => { if (d !== except) d.classList.remove('open'); }); }
function bindShell() {
  const app = $('#app');
  $('#sbCollapse').onclick = () => { app.classList.toggle('collapsed'); store.set(LS.sidebar, app.classList.contains('collapsed')); setTimeout(() => Object.values(Charts.inst).forEach((c) => c.resize()), 320); };
  $('#hamburger').onclick = () => app.classList.add('mobile-open');
  $('#scrim').onclick = () => app.classList.remove('mobile-open');
  $('#sbNav').addEventListener('click', (e) => {
    const gb = e.target.closest('.nav-group-btn');
    if (gb && !app.classList.contains('collapsed')) {
      const g = gb.parentElement; g.classList.toggle('closed'); gb.setAttribute('aria-expanded', !g.classList.contains('closed'));
      const closed = store.get(LS.groups, {}); closed[g.dataset.group] = g.classList.contains('closed'); store.set(LS.groups, closed);
    }
    if (e.target.closest('.nav-item')) app.classList.remove('mobile-open');
  });
  document.addEventListener('click', onDocClick);
  $('#themeBtn').onclick = toggleTheme;
  $('#bellBtn').onclick = (e) => { e.stopPropagation(); const dd = $('#notifDD'); closeDropdowns(dd); renderNotifications(); dd.classList.toggle('open'); if (dd.classList.contains('open')) { store.set(`${LS.notifRead}.${state.user.id}`, todayISO()); $('#bellDot').classList.add('hidden'); } };
  $('#profileBtn').onclick = (e) => { e.stopPropagation(); const dd = $('#profileDD'); closeDropdowns(dd); dd.classList.toggle('open'); };
  $('#hdrRange').value = state.filters.range;
  $('#hdrRange').onchange = (e) => { state.filters.range = e.target.value; saveFilters(); if (state.route === 'dashboard') { syncFilterControls(); renderDashBody(); } else toast('Date range updated', `${RANGE_LABEL[e.target.value]} will apply to dashboards and analytics.`, 'info', 2600); };
  bindSearch();
  updateBell(); runNotifSchedule(); clearInterval(state.notifTick); state.notifTick = setInterval(runNotifSchedule, 60000);
}
function onDocClick(e) {
  const goEl = e.target.closest('[data-go]');
  if (goEl && !goEl.closest('.kpi')) { closeDropdowns(); go(goEl.dataset.go); return; }
  if (e.target.closest('[data-logout]')) { closeDropdowns(); logout(); return; }
  if (e.target.closest('[data-exit-preview]')) { closeDropdowns(); exitPreview(); return; }
  const cp = e.target.closest('[data-copy]'); if (cp) { e.stopPropagation(); copyText(cp.dataset.copy); return; }
  if (e.target.closest('[data-dm-import]')) { openDealerImport(); return; }
  if (e.target.closest('[data-theme-toggle]')) { closeDropdowns(); toggleTheme(); return; }
  if (!e.target.closest('.dropdown') && !e.target.closest('.search')) closeDropdowns();
}
function updateBell() {
  const n = notifications().length; const read = store.get(`${LS.notifRead}.${state.user.id}`) === todayISO();
  const msgs = Data.myNotifs(state.user).filter((x) => !x.read).length;
  const dot = $('#bellDot'); if (!dot) return;
  const total = (read ? 0 : n) + msgs; dot.textContent = total; dot.classList.toggle('hidden', !total);
}
function notifications() {
  const v = buildView(state.user, { ...defaultFilters() }); const cleared = Data.alertCleared(state.user);
  return attentionItems(v).filter((a) => a.list.length && !(cleared[a.key] >= a.list.length)).map((a) => ({ ...a, text: `${a.list.length} · ${a.list.slice(0, 2).join(', ')}${a.list.length > 2 ? '…' : ''}` }));
}
function renderNotifications() {
  const dd = $('#notifDD'); const list = notifications(); const msgs = Data.myNotifs(state.user).slice(0, 15);
  const canClear = !state.user.preview; const any = msgs.length || list.length;
  dd.innerHTML = `<div class="dd-head nt-head"><b>Notifications</b>${canClear && any ? `<button type="button" class="link-btn nt-clearall" data-nclear="all">${ico('trash-2')}Clear all</button>` : samplePill('Today')}</div>
    ${msgs.length ? `<div class="notif-sec"><span>Messages</span>${canClear ? '<button type="button" class="link-btn" data-nclear="msgs">Clear</button>' : ''}</div>${msgs.map((m) => `<div class="notif msg ${m.read ? '' : 'unread'} ${m.route ? 'go' : ''}" ${m.route ? `data-msgroute="${m.route}" role="button" tabindex="0"` : ''}><div class="ico">${ico(m.key === 'admin_reminder' ? 'bell-ring' : 'mail')}</div><div class="nt-txt"><b>${esc(m.title)}</b><small class="msg-body">${esc(m.body).replace(/\n/g, '<br/>')}</small><small class="muted">${fmtStamp(m.at)}${m.fromName ? ` · from ${esc(m.fromName)}` : ''}${m.test ? ' · test' : ''}</small></div>${canClear ? `<button type="button" class="nt-x" data-nclear="${esc(m.id)}" aria-label="Clear this notification" title="Clear">${ico('x')}</button>` : ''}</div>`).join('')}` : ''}
    ${list.length ? `${msgs.length ? `<div class="notif-sec"><span>Today's alerts</span>${canClear ? '<button type="button" class="link-btn" data-nclear="alerts">Clear</button>' : ''}</div>` : ''}${list.map((n) => `<button class="notif tone-${n.tone}" data-notif="${n.key}"><div class="ico">${ico(n.icon)}</div><div><b>${esc(n.title)}</b><small>${esc(n.text)}</small></div></button>`).join('')}${!msgs.length && canClear ? '' : ''}`
      : emptyState('bell-off', 'All caught up', msgs.length ? 'No operational alerts for today.' : 'No messages or alerts right now.')}`;
  icons(dd);
  $$('[data-msgroute]', dd).forEach((b) => {
    const open = () => { closeDropdowns(); go(b.dataset.msgroute); };
    b.onclick = (e) => { if (!e.target.closest('[data-nclear]')) open(); };
    b.onkeydown = (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === b) { e.preventDefault(); open(); } };
  });
  $$('[data-notif]', dd).forEach((b) => { b.onclick = () => { closeDropdowns(); const a = list.find((x) => x.key === b.dataset.notif); runAlertAction(a); }; });
  $$('[data-nclear]', dd).forEach((b) => { b.onclick = (e) => {
    e.stopPropagation(); const k = b.dataset.nclear; let what = '';
    if (k === 'all' || k === 'msgs') { const c = Data.clearAllNotifs(state.user); if (c) what = `${c} message${c === 1 ? '' : 's'}`; }
    if (k === 'all' || k === 'alerts') { if (list.length) { Data.clearAlerts(state.user, list); what = what ? `${what} and today's alerts` : "today's alerts"; } }
    if (!['all', 'msgs', 'alerts'].includes(k)) { Data.clearNotif(state.user, k); what = '1 message'; }
    renderNotifications(); updateBell();
    if (what) toast('Notifications cleared', what, 'info', 1800);
    const f = $('[data-nclear], .notif', dd); if (f) f.focus();
  }; });
  if (!state.user.preview && msgs.some((m) => !m.read)) { Data.myNotifs(state.user).forEach((m) => { m.read = true; }); Data.save(); }
}

/* Global search */
function searchIndex() {
  const u = state.user; const out = [];
  Object.entries(ROUTES).filter(([, r]) => r.roles.includes(u.role)).forEach(([k, r]) => out.push({ type: 'Page', icon: r.icon, label: r.title, sub: r.group, run: () => go(k) }));
  Data.dealersFor(u).forEach((d) => out.push({ type: 'Dealer', icon: 'store', label: d.name, sub: `${d.id} · ${d.town} · ${d.district}`, run: () => openDealerProfile(d.id) }));
  Data.vehiclesOf(Data.dealersFor(u).map((d) => d.id)).forEach((v) => out.push({ type: 'Chassis', icon: 'hash', label: v.chassis, sub: `${colourInfo(v.colourId).name} · ${Data.dealer(v.dealerId).name}`, chip: colourChip(v.colourId, { title: false }), mono: true, run: () => openDealerProfile(v.dealerId) }));
  Data.rmsFor(u).forEach((r) => u.role === 'admin' && out.push({ type: 'RM', icon: 'user-round', label: r.name, sub: `${r.id} · ${r.empNo} · ${r.region || 'No region'}${r.status !== 'active' ? ' · inactive' : ''}`, run: () => openRmProfile(r.id) }));
  [...new Set(Data.dealersFor(u).map((d) => d.district))].forEach((dist) => out.push({ type: 'District', icon: 'map-pin', label: dist, sub: 'Filter dashboard by district', run: () => applyFilterAndGo({ district: dist }) }));
  return out;
}
function bindSearch() {
  const input = $('#globalSearch'); const box = $('#searchResults'); let results = []; let idx = -1;
  const draw = () => {
    const q = input.value.trim().toLowerCase();
    if (!q) { box.classList.remove('open'); return; }
    results = searchIndex().filter((r) => `${r.label} ${r.sub} ${r.type}`.toLowerCase().includes(q)).slice(0, 8);
    idx = results.length ? 0 : -1;
    box.innerHTML = results.length ? results.map((r, i) => `<button class="dd-item ${i === idx ? 'kb' : ''}" data-i="${i}" role="option">${ico(r.icon)}<span style="flex:1;min-width:0"><b class="${r.mono ? 'mono' : ''}" style="display:block;color:var(--text)">${esc(r.label)}</b><small class="muted">${r.chip ? `${r.chip} · ` : ''}${esc(r.chip ? r.sub.split(' · ').slice(1).join(' · ') : r.sub)}</small></span><span class="chip">${r.type}</span></button>`).join('')
      : emptyState('search-x', 'No matches', 'Try a dealer name, district, RM or chassis number.');
    box.classList.add('open'); icons(box);
  };
  const pick = (i) => { const r = results[i]; if (!r) return; input.value = ''; box.classList.remove('open'); input.blur(); r.run(); };
  input.addEventListener('input', debounce(draw, 90));
  input.addEventListener('focus', draw);
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!results.length) return; idx = (idx + (e.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length; $$('.dd-item', box).forEach((b, i) => b.classList.toggle('kb', i === idx)); }
    if (e.key === 'Enter') { e.preventDefault(); pick(idx); }
    if (e.key === 'Escape') { box.classList.remove('open'); input.blur(); }
  });
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) pick(+b.dataset.i); });
}
function applyFilterAndGo(patch, tableQuery = '') {
  state.filters = { ...state.filters, ...patch }; saveFilters(); state.pendingTableQuery = tableQuery;
  if (state.route === 'dashboard') { syncFilterControls(); renderDashBody(); scrollToTable(); } else { state.scrollToTable = true; go('dashboard'); }
}
const scrollToTable = () => setTimeout(() => { const t = $('#monitorCard'); if (t) t.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }, 80);

/* Theme */
function applyTheme(t) { document.documentElement.setAttribute('data-theme', t); store.set(LS.theme, t); }
function toggleTheme() {
  applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
  setupChartDefaults();
  if (state.route === 'dashboard') renderDashBody(true);
}
function applyMotionPref() { document.documentElement.classList.toggle('reduce-motion', !!store.get(LS.motion, false)); }

async function logout() {
  if (state.user && state.user.preview) { exitPreview(); return; }
  const ok = await confirmDialog({ title: 'Sign out?', message: 'You will be returned to the login screen.', confirmText: 'Logout', tone: 'danger', icon: 'log-out' });
  if (!ok) return;
  if (SERVER) { try { await Sync.flush(); } catch { /* the server reports problems itself */ } }
  Auth.logout(); Charts.destroyAll(); clearInterval(state.clockTimer);
  document.removeEventListener('click', onDocClick);
  state.user = null; history.replaceState(null, '', location.pathname + location.search);
  renderLogin(); toast('Signed out', 'You have been signed out.', 'info', 2800);
}

/* Router */
function router() {
  if (!state.user) { renderLogin(); return; }
  let key = (location.hash.replace(/^#\/?/, '').split('?')[0]) || 'dashboard';
  if (key === 'reports-exports') { history.replaceState(null, '', '#reports-history'); key = 'reports-history'; }
  if (!ROUTES[key]) { history.replaceState(null, '', '#dashboard'); router(); return; }
  state.route = key;
  const r = ROUTES[key];
  Charts.destroyAll();
  $('#pageTitle').textContent = r.title;
  document.title = `${r.title} · ${APP.name}`;
  const parentKey = r.parent && state.user.role === 'rm' && r.parent === 'dealer-management' ? 'my-dealers' : r.parent;
  const parentCrumb = parentKey ? `${ico('chevron-right')}<a href="#${parentKey}">${esc(ROUTES[parentKey].title)}</a>` : '';
  const dpId = state.dealerId || sessionStore.get('bdcc.dealerId');
  const leaf = key === 'rm-profile' && state.profileRmId && Data.rm(state.profileRmId) ? `${Data.rm(state.profileRmId).name} (${state.profileRmId})` : key === 'dealer-profile' && dpId && Data.dealer(dpId) ? `${Data.dealer(dpId).name} (${dpId})` : r.title;
  $('#crumbs').innerHTML = `<a href="#dashboard" aria-label="Dashboard">${ico('house')}</a>${ico('chevron-right')}<span>${esc(r.group)}</span>${parentCrumb}${key !== 'dashboard' ? `${ico('chevron-right')}<span style="color:var(--text-2)">${esc(leaf)}</span>` : ''}`;
  icons($('#crumbs'));
  markActive();
  $('#app').classList.remove('mobile-open');
  closeDropdowns(); rpCloseMsel(); document.body.classList.remove('rp-noscroll');
  if (SERVER && Sync.hasRemote()) Sync.applyRemote(false); /* bring in other users' changes when moving between pages */
  const content = $('#content');
  if (!r.roles.includes(state.user.role)) { content.innerHTML = restrictedPage(r); icons(content); return; }
  const token = ++state.navToken;
  content.innerHTML = skeletonPage();
  window.scrollTo({ top: 0 });
  setTimeout(() => {
    if (token !== state.navToken) return;
    content.innerHTML = '';
    const page = document.createElement('div'); page.className = 'page'; content.appendChild(page);
    if (key === 'dashboard') renderDashboard(page);
    else if (key === 'profile') renderProfile(page);
    else if (key === 'rm-management') renderRmManagement(page);
    else if (key === 'rm-profile') renderRmProfile(page);
    else if (key === 'dealer-management') renderDealerMgmt(page);
    else if (key === 'vehicle-allocation') renderVehicleAlloc(page);
    else if (key === 'rm-allocation') renderRmAllocation(page);
    else if (key === 'my-dealers') renderMyDealers(page);
    else if (key === 'dealer-profile') renderDealerProfile(page);
    else if (key === 'lead-management') renderLeadMgmt(page);
    else if (key === 'daily-verification') renderDailyVerif(page);
    else if (key === 'admin-settings') renderAdminSettings(page);
    else if (key === 'reports-history') renderReports(page);
    else renderModule(page, key);
    icons(page);
    if (state.scrollToTable) { state.scrollToTable = false; scrollToTable(); }
  }, reducedMotion() ? 0 : 320);
}
function restrictedPage(r) {
  return `<div class="card restricted page"><div class="ill">${ico('shield-x')}</div><h2>Access restricted</h2>
    <p class="muted" style="margin:8px 0 18px">“${esc(r.title)}” is available to Admin users only. Regional Managers can only view and operate within their assigned dealer network.</p>
    <button class="btn primary" data-go="dashboard">${ico('layout-dashboard')}Back to my dashboard</button></div>`;
}

/* ===================== 9. PAGES ===================== */

/* ---- Dashboard (shared shell for Admin & RM) ---- */
function renderDashboard(page) {
  const u = state.user; const admin = u.role === 'admin';
  const t = todayISO(); const scopeDealers = Data.dealersFor(u);
  page.innerHTML = `
    <section class="banner">
      <div>
        <div class="hello">${ico('sparkles')}${admin ? 'EXECUTIVE OVERVIEW' : `REGIONAL MANAGER · ${esc(u.region.toUpperCase())}`}</div>
        <h2>${greeting()}, ${esc(u.short)}.</h2>
        <p>${admin ? "Here's what's happening across your dealer network today." : `Here's what's happening across your ${scopeDealers.length} assigned dealers today.`}</p>
        <div class="banner-meta">
          <span class="bm">${ico('calendar')}${fmtLong(t)}</span>
          <span class="bm">${ico('zap')}Kaiyi E04 (E-Vibe) campaign</span>
          <span class="bm">${ico(Data.isCampaign() ? 'database' : 'flask-conical')}${Data.isCampaign() ? 'Campaign dataset' : 'Sample data'}</span>
        </div>
      </div>
      <div class="banner-side"><div class="car-stage banner-car" aria-hidden="true">${carImg()}</div>
      <div class="banner-actions">${admin
        ? `<button class="btn" data-act="export-daily">${ico('file-down')}Export Daily Report</button><button class="btn accent" data-go="vehicle-allocation">${ico('car')}Allocate Vehicle</button>`
        : `<button class="btn primary" data-act="verify">${ico('scan-line')}Quick Verification</button><button class="btn accent" data-act="leads">${ico('send')}Enter Today's Leads</button>`}</div></div>
    </section>
    <section class="card filters" id="filterBar" aria-label="Dashboard filters"></section>
    <div class="filter-summary" id="filterSummary"></div>
    <div id="dashBody"></div>`;
  page.addEventListener('click', onDashClick);
  renderFilterBar();
  renderDashBody();
}
function onDashClick(e) {
  const a = e.target.closest('[data-act]'); if (!a) return;
  const act = a.dataset.act;
  if (act === 'export-daily') exportDailyReport();
  if (act === 'verify') openVerifyModal(a.dataset.vid);
  if (act === 'leads') openLeadModal(a.dataset.did);
  if (act === 'reset') resetFilters();
  if (act === 'detail') openDetail(a.dataset.vid);
  if (act === 'tasks') { const el = $('#tasksCard'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  if (act === 'pending') applyFilterAndGo({ vstatus: 'pending' });
  if (act === 'alert') { const item = state.alerts.find((x) => x.key === a.dataset.key); runAlertAction(item); }
  if (act === 'chip') { const k = a.dataset.key; state.filters[k] = k === 'asOf' ? todayISO() : k === 'range' ? '30' : 'all'; saveFilters(); syncFilterControls(); renderDashBody(); }
}
function runAlertAction(item) {
  if (!item) return;
  const a = item.action;
  if (a.filter) applyFilterAndGo({ vstatus: 'all', avail: 'all', ...a.filter });
  else if (a.route) go(a.route);
  else if (a.remind) toast('Reminder queued', `${item.list.length} dealer${item.list.length === 1 ? '' : 's'} flagged for follow-up.`, 'info');
}

function renderFilterBar() {
  const u = state.user; const f = state.filters; const admin = u.role === 'admin';
  const min = DB.meta.firstVerifDay; const max = todayISO();
  $('#filterBar').innerHTML = `
    <div class="control"><label for="fAsOf">Date</label><input class="text-input" type="date" id="fAsOf" min="${min}" max="${max}" value="${f.asOf}" /></div>
    <div class="control"><label for="fRange">Date range</label><select class="select" id="fRange">${Object.entries(RANGE_LABEL).map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
    <div class="control range-custom-wrap ${f.range === 'custom' ? '' : 'hidden'}" id="customWrap"><label>From – To</label><div class="range-custom"><input class="text-input" type="date" id="fFrom" min="${DB.meta.firstLeadDay}" max="${addDays(max, -1)}" aria-label="From date" /><input class="text-input" type="date" id="fTo" min="${DB.meta.firstLeadDay}" max="${addDays(max, -1)}" aria-label="To date" /></div></div>
    ${admin ? `<div class="control"><label for="fRm">Regional Manager</label><select class="select" id="fRm"></select></div>` : ''}
    <div class="control"><label for="fDealer">Dealer</label><select class="select" id="fDealer"></select></div>
    <div class="control"><label for="fDistrict">District</label><select class="select" id="fDistrict"></select></div>
    <div class="control"><label for="fModel">Vehicle model</label><select class="select" id="fModel"><option value="all">All models</option>${DB.models.map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select></div>
    <div class="control"><label for="fStatus">Verification status</label><select class="select" id="fStatus"><option value="all">All statuses</option>${Object.entries(STATUS).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join('')}</select></div>
    <div class="control"><label for="fAvail">Availability</label><select class="select" id="fAvail"><option value="all">All</option>${Object.entries(AVAIL).map(([k, s]) => `<option value="${k}">${s.label}</option>`).join('')}</select></div>
    <div class="f-actions"><button class="btn" data-act="reset" style="width:100%">${ico('rotate-ccw')}Reset Filters</button></div>`;
  syncFilterControls();
  const bar = $('#filterBar');
  bar.addEventListener('change', (e) => {
    const id = e.target.id; const v = e.target.value;
    const map = { fAsOf: 'asOf', fRange: 'range', fFrom: 'from', fTo: 'to', fRm: 'rm', fDealer: 'dealer', fDistrict: 'district', fModel: 'model', fStatus: 'vstatus', fAvail: 'avail' };
    if (!map[id]) return;
    if (id === 'fAsOf' && (!v || v < min || v > max)) { e.target.value = state.filters.asOf; toast('Date out of range', `Data covers ${fmtDate(min)} – ${fmtDate(max)}.`, 'warning'); return; }
    state.filters[map[id]] = v;
    if (id === 'fRm') { state.filters.dealer = 'all'; }
    if (id === 'fRange' && $('#hdrRange')) $('#hdrRange').value = v;
    saveFilters(); syncFilterControls(); renderDashBody();
  });
  icons(bar);
}
function syncFilterControls() {
  const u = state.user; const f = state.filters; if (!$('#filterBar')) return;
  const scope = Data.dealersFor(u).filter((d) => f.rm === 'all' || d.rmId === f.rm);
  if ($('#fRm')) $('#fRm').innerHTML = `<option value="all">All RMs</option>${DB.rms.map((r) => `<option value="${r.id}">${esc(r.name)} (${r.id})${r.status !== 'active' ? ' · inactive' : ''}</option>`).join('')}`;
  $('#fDealer').innerHTML = `<option value="all">All dealers</option>${scope.map((d) => `<option value="${d.id}">${esc(d.name)}</option>`).join('')}`;
  $('#fDistrict').innerHTML = `<option value="all">All districts</option>${[...new Set(scope.map((d) => d.district))].sort().map((x) => `<option>${esc(x)}</option>`).join('')}`;
  if (f.dealer !== 'all' && !scope.some((d) => d.id === f.dealer)) f.dealer = 'all';
  if (f.district !== 'all' && !scope.some((d) => d.district === f.district)) f.district = 'all';
  const set = (id, v) => { const el = $(id); if (el) el.value = v; };
  set('#fAsOf', f.asOf); set('#fRange', f.range); set('#fRm', f.rm); set('#fDealer', f.dealer); set('#fDistrict', f.district);
  set('#fModel', f.model); set('#fStatus', f.vstatus); set('#fAvail', f.avail);
  const days = resolveRange(f); set('#fFrom', f.from || days[0]); set('#fTo', f.to || days[days.length - 1]);
  $('#customWrap').classList.toggle('hidden', f.range !== 'custom');
  if ($('#hdrRange')) $('#hdrRange').value = f.range;
}
function resetFilters() { state.filters = defaultFilters(); saveFilters(); syncFilterControls(); renderDashBody(); toast('Filters reset', 'Showing today across your full network.', 'info', 2400); }
function renderFilterSummary(view) {
  const f = state.filters; const chips = [];
  const chip = (k, label) => chips.push(`<button class="chip" data-act="chip" data-key="${k}" aria-label="Remove filter ${esc(label)}">${esc(label)} ${ico('x', 'style="width:12px;height:12px"')}</button>`);
  if (f.asOf !== todayISO()) chip('asOf', `As of ${fmtDate(f.asOf)}`);
  if (f.rm !== 'all') chip('rm', `RM: ${Data.rm(f.rm).name}`);
  if (f.dealer !== 'all') chip('dealer', Data.dealer(f.dealer).name);
  if (f.district !== 'all') chip('district', f.district);
  if (f.model !== 'all') chip('model', Data.model(f.model).short);
  if (f.vstatus !== 'all') chip('vstatus', STATUS[f.vstatus].label);
  if (f.avail !== 'all') chip('avail', AVAIL[f.avail].label);
  const d = view.days;
  $('#filterSummary').innerHTML = `${ico('calendar-range', 'style="width:15px;height:15px"')}<span>Showing <b>${RANGE_LABEL[f.range]}</b> (${fmtDate(d[0])} – ${fmtDate(d[d.length - 1])}) · operations as of <b>${fmtDate(view.asOf, { day: 'numeric', month: 'short', year: 'numeric' })}</b> · ${view.dealers.length} dealer${view.dealers.length === 1 ? '' : 's'}, ${view.vehicles.length} vehicle${view.vehicles.length === 1 ? '' : 's'}</span>${chips.join('')}`;
  icons($('#filterSummary'));
}

function renderDashBody() {
  const body = $('#dashBody'); if (!body) return;
  Charts.destroyAll();
  const view = buildView(state.user, state.filters);
  renderFilterSummary(view);
  if (!DB.dealers.length) {
    const admin = state.user.role === 'admin' && !state.user.preview;
    body.innerHTML = `<section class="card onboard"><div class="car-stage onboard-car">${carImg()}</div><div><span class="hello">${ico('rocket')}GET STARTED</span><h2>Load the campaign workbook</h2>
      <p>The dashboard is empty until the KAIYI eVibe campaign workbook is imported. Import <b>12-18_KAIYI eVibe.xlsx</b> to load the dealers, Regional Managers, sales executives and vehicle allocations.</p>
      ${admin ? `<div class="tpl-row" style="margin-top:14px"><button class="btn primary" data-dm-import>${ico('upload')}Import campaign workbook</button><button class="btn" data-go="dealer-management">${ico('store')}Dealer Management</button></div>` : ''}</div></section>`;
    $('#filterSummary').innerHTML = ''; icons(body); renderNav(); updateBell(); return;
  }
  if (!view.vehicles.length) {
    body.innerHTML = `<div class="card">${emptyCar('No vehicles match these filters', 'Adjust or reset the filters to see dealer activity.', `<button class="btn primary" data-act="reset" style="margin-top:8px">${ico('rotate-ccw')}Reset Filters</button>`)}</div>`;
    icons(body); return;
  }
  if (state.user.role === 'admin') adminBody(body, view); else rmBody(body, view);
  icons(body); animateCounters(body);
  bindKpiNav(body); bindAgeing(body);
  renderNav();
  updateBell();
}
function bindKpiNav(root) {
  $$('.kpi[data-go]', root).forEach((k) => {
    const run = () => { const g = k.dataset.go; if (g.startsWith('rmf:')) { const [key, val] = g.slice(4).split('='); rmUI.f = { ...RMF_DEFAULT, [key]: val }; renderRmFilters(); drawRmRows(); $('#rmTableCard').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); return; } if (g.startsWith('filter:')) { const [key, val] = g.slice(7).split('='); applyFilterAndGo({ vstatus: 'all', avail: 'all', [key]: val }); } else go(g); };
    k.addEventListener('click', run);
    k.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); run(); } });
  });
}

/* Shared KPI math for both dashboards */
function kpiMetrics(view) {
  const { asOf, leadDay, dealers, vehicles, days } = view; const prev = addDays(asOf, -1);
  const verified = countStatus(vehicles, asOf, 'verified'); const verifiedPrev = countStatus(vehicles, prev, 'verified');
  const pending = countStatus(vehicles, asOf, 'pending'); const pendingPrev = countStatus(vehicles, prev, 'pending');
  const mismatch = countStatus(vehicles, asOf, 'mismatch'); const mismatchPrev = countStatus(vehicles, prev, 'mismatch');
  const unavailable = countStatus(vehicles, asOf, 'unavailable'); const unavailablePrev = countStatus(vehicles, prev, 'unavailable');
  const yLeads = leadsOnDay(dealers, leadDay); const yPrev = leadsOnDay(dealers, addDays(leadDay, -1));
  const submittedY = dealers.filter((d) => Data.lead(d.id, leadDay).submitted).length;
  const zeroY = dealers.filter((d) => { const l = Data.lead(d.id, leadDay); return l.submitted && l.count === 0; }).length;
  const verDueV = vehicles.filter((v) => Data.verifEligible(v, asOf)); const verDue = verDueV.length; const verDone = verDueV.filter((v) => Data.verification(v.id, asOf)).length;
  const recsR = vehicles.flatMap((v) => [...days, asOf].filter((x, i, arr) => arr.indexOf(x) === i).map((x) => Data.verification(v.id, x)).filter(Boolean)); const availPct = recsR.length ? pct(recsR.filter((r) => r.available).length, recsR.length) : null;
  const dueY = dealers.filter((d) => Data.leadEligible(d, leadDay)).length; const prevSub = dealers.filter((d) => Data.lead(d.id, addDays(leadDay, -1)).submitted).length;
  const mtd = mtdInfo(dealers, asOf);
  const rangeTotal = sum(leadSeries(dealers, days));
  const avgPerDealer = dealers.length && days.length ? rangeTotal / dealers.length / days.length : 0;
  const comp = compliance(dealers, vehicles, asOf); const compPrev = compliance(dealers, vehicles, prev);
  return { verified, verifiedPrev, pending, pendingPrev, mismatch, mismatchPrev, unavailable, unavailablePrev, yLeads, yPrev, submittedY, zeroY, dueY, prevSub, verDue, verDone, availPct, mtd, rangeTotal, avgPerDealer, comp, compPrev };
}
const dayWord = (view) => (view.isToday ? 'Today' : `on ${fmtDate(view.asOf)}`);

function adminBody(body, view) {
  const m = kpiMetrics(view); const { dealers, vehicles, leadDay } = view;
  const notSub = dealers.length - m.submittedY;
  const hasLeads = dealers.some((d) => view.days.some((x) => Data.lead(d.id, x).submitted));
  const hasMtd = dealers.some((d) => m.mtd.elapsed.some((x) => Data.lead(d.id, x).submitted));
  const NR = 'Not Reported'; const AW = awaitingData();
  const provs = new Set(dealers.map((d) => d.province)); const dists = new Set(dealers.map((d) => d.district));
  body.innerHTML = `
    <div class="kpi-grid auto">
      ${kpi({ label: 'Regional Managers', value: state.filters.rm !== 'all' ? 1 : DB.rms.length, icon: 'users', color: '#6366F1', desc: `${DB.rms.filter((r) => r.status === 'active').length} active · ${DB.rms.filter((r) => r.status !== 'active').length} inactive`, glow: true, go: 'rm-management' })}
      ${kpi({ label: 'Total Dealers', value: dealers.length, icon: 'store', color: '#08663E', grad: 'var(--grad-northern)', desc: `${dealers.filter((d) => Data.vehiclesOf([d.id]).length).length} with vehicles`, go: 'dealer-management' })}
      ${kpi({ label: 'Vehicles Deployed', value: vehicles.length, icon: 'car', color: '#14B8A6', desc: 'Kaiyi E04 (E-Vibe) units', go: 'vehicle-allocation' })}
      ${kpi({ label: 'Provinces Covered', value: provs.size, icon: 'map', color: '#0EA5E9', desc: `of ${PROVINCES.length} provinces` })}
      ${kpi({ label: 'Districts Covered', value: dists.size, icon: 'map-pin', color: '#F59E0B', desc: `of ${DISTRICTS.length} districts` })}
      ${kpi({ label: `Available ${dayWord(view)}`, value: m.verified, icon: 'circle-check-big', color: '#10B981', trend: trendHTML(m.verified, m.verifiedPrev), desc: `${m.verDue ? `${pct(m.verified, m.verDue)}% of deployed` : 'No vehicles due'}${m.availPct != null ? ` · ${RANGE_LABEL[state.filters.range].toLowerCase()} availability ${m.availPct}%` : ''}`, bar: m.verDue ? pct(m.verified, m.verDue) : null, glow: true, go: 'daily-verification' })}
      ${kpi({ label: 'Pending Verifications', value: m.pending, icon: 'hourglass', color: '#F59E0B', trend: trendHTML(m.pending, m.pendingPrev, { inverse: true }), desc: m.verDue ? `${m.verDone}/${m.verDue} verified · ${pct(m.verDone, m.verDue)}% complete` : 'No vehicles due', go: 'daily-verification' })}
      ${(() => { const last = vehicles.map((v) => ({ v, r: Data.verification(v.id, view.asOf) })).filter((x) => x.r).sort((a, b) => b.r.at.localeCompare(a.r.at))[0];
        return kpi({ label: 'Last RM Check-in', value: 0, text: last ? new Date(last.r.at).toLocaleTimeString('en-GB', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit' }) : 'None yet', icon: 'clock', color: '#0EA5E9', desc: last ? `${esc((Data.rm(last.r.by) || { name: 'Admin' }).name)} · ${esc(Data.dealer(last.v.dealerId).name)} · ${fmtDate(view.asOf)}` : `No checks on ${fmtDate(view.asOf)}`, tip: 'Date and time are captured automatically when the RM submits' }); })()}
      ${kpi({ label: 'Vehicles Not Available', value: m.unavailable, icon: 'circle-x', color: '#EF4444', trend: trendHTML(m.unavailable, m.unavailablePrev, { inverse: true }), desc: 'Marked NO · see Attention panel', glow: m.unavailable > 0, go: 'daily-verification' })}
      ${kpi({ label: view.isToday ? "Today's Leads" : `Leads on ${fmtDate(leadDay)}`, value: m.yLeads, text: m.submittedY ? null : NR, icon: 'target', color: '#F0440A', grad: 'var(--grad-sunset)', trend: m.submittedY && m.prevSub ? trendHTML(m.yLeads, m.yPrev, { mode: 'pct', label: 'vs yesterday' }) : '', desc: `${m.submittedY}/${m.dueY} dealers reported · yesterday ${m.prevSub ? `<b>${m.yPrev}</b>` : 'not reported'}`, glow: true, go: 'lead-management' })}
      ${kpi({ label: 'Month-to-Date Leads', value: m.mtd.total, text: hasMtd ? null : NR, icon: 'trending-up', color: '#F59E0B', grad: 'var(--grad-sunset)', desc: m.mtd.target ? `${pct(m.mtd.total, m.mtd.target)}% of ${fmt(m.mtd.target)} monthly target` : `${m.mtd.monthLabel} · no target set`, bar: m.mtd.target && hasMtd ? pct(m.mtd.total, m.mtd.target) : null })}
      ${kpi({ label: 'Average Leads per Dealer', value: m.avgPerDealer, text: hasLeads ? null : NR, decimals: 1, suffix: '/day', icon: 'gauge', color: '#14B8A6', desc: `${RANGE_LABEL[state.filters.range]} · ${hasLeads ? `${fmt(m.rangeTotal)} leads total` : 'no reports yet'}`, tip: 'Total leads in the selected range ÷ dealers ÷ days' })}
      ${kpi({ label: 'Reporting Compliance', value: m.comp.pct, suffix: '%', icon: 'clipboard-check', color: '#10B981', grad: 'var(--grad-northern)', trend: trendHTML(m.comp.pct, m.compPrev.pct, { label: 'pts vs prev. day' }), desc: `Cut-off ${hm12(Data.rules().leadCutoff)} · ${m.comp.leadOk + m.comp.verOk} of ${m.comp.expected} due submissions`, bar: m.comp.pct, tip: 'Lead reports + vehicle verifications received ÷ submissions due from deployed dealers' })}
      ${kpi({ label: 'Dealers with Zero Leads', value: m.zeroY, text: m.submittedY ? null : NR, icon: 'circle-dashed', color: '#FB7185', desc: `Reported 0 · <b>${notSub}</b> not submitted`, go: 'lead-management', tip: 'Dealers who submitted a report of 0 leads — different from dealers who did not report' })}
    </div>

    <div class="grid g-21">
      ${card('Daily Lead Generation', `${RANGE_LABEL[state.filters.range]} · total leads per day with 7-day average`, hasLeads ? `<div class="chart-box lg"><canvas id="cDaily" aria-label="Daily lead generation line chart" role="img"></canvas></div>
        <div class="chart-legend"><span><i style="background:#10B981"></i>Daily leads</span><span><i style="background:#F0440A"></i>7-day average</span></div>` : AW, { actions: samplePill() })}
      ${card('Attention Required', 'Operational exceptions for the selected day', `<div class="alerts" id="alerts"></div>`, { actions: `<span class="chip">${ico('bell-ring', 'style="width:13px;height:13px"')}Live</span>` })}
    </div>

    <div class="grid g-2">
      ${card('Vehicle Colour Distribution', 'Deployed fleet by paint colour · click a colour to find it in the table', '<div class="donut-wrap"><div class="chart-box sm"><canvas id="cDashCol" role="img" aria-label="Vehicle colour distribution"></canvas><div class="donut-center"><div><b>0</b><span>vehicles</span></div></div></div><div class="legend-list" id="dashColLegend"></div></div>')}
      ${card('Dealer Network Coverage', `${provs.size} province${provs.size === 1 ? '' : 's'} · ${dists.size} district${dists.size === 1 ? '' : 's'}`, `<div class="coverage">${[...provs].sort().map((p) => { const ds = dealers.filter((d) => d.province === p); return `<div class="cov-row"><div class="top"><span><b>${esc(p)}</b> <span class="muted">· ${[...new Set(ds.map((d) => d.district))].sort().map(esc).join(', ')}</span></span><b class="num">${ds.length}</b></div><div class="prog"><i style="width:${pct(ds.length, dealers.length)}%;background:var(--grad-accent)"></i></div></div>`; }).join('') || emptyState('map', 'No dealers', 'No dealers in scope.')}</div>`, { actions: `<button class="btn sm" data-go="dealer-management">${ico('store')}Dealers</button>` })}
    </div>

    ${ageingSectionHTML(vehicles)}

    <div class="grid g-3">
      ${card('Vehicle Verification Status', `Fleet status ${view.isToday ? 'today' : `on ${fmtDate(view.asOf)}`}`, `<div class="chart-box sm"><canvas id="cVerif" role="img" aria-label="Verification status doughnut chart"></canvas><div class="donut-center"><div><b>${vehicles.length}</b><span>vehicles</span></div></div></div><div class="legend-list" id="verifLegend" style="margin-top:12px"></div>`)}
      ${card('Daily Reporting Compliance', 'Submissions received vs expected', `<div class="gauge"><canvas id="cGauge" role="img" aria-label="Overall compliance gauge"></canvas><div class="donut-center"><div><b>${m.comp.pct}%</b><span>overall</span></div></div></div><div class="progress-list" id="compList"></div>`)}
      ${card('Top 5 Performing Dealers', `${RANGE_LABEL[state.filters.range]} · by total leads`, hasLeads ? `<div class="leaderboard" id="top5"></div>` : AW)}
    </div>

    <div class="grid g-2">
      ${card('Dealer-wise Lead Performance', `${RANGE_LABEL[state.filters.range]} · total leads by dealer`, hasLeads ? `<div class="chart-box lg"><canvas id="cDealer" role="img" aria-label="Dealer-wise lead horizontal bar chart"></canvas></div>` : AW)}
      ${card('RM-wise Lead Performance', `${RANGE_LABEL[state.filters.range]} · total leads by Regional Manager`, hasLeads ? `<div class="chart-box lg"><canvas id="cRm" role="img" aria-label="RM-wise lead column chart"></canvas></div>` : AW)}
    </div>

    <div class="grid g-2">
      ${card('Weekly Lead Generation', 'Last 7 reporting days vs the previous 7', hasLeads ? `<div class="chart-box"><canvas id="cWeekly" role="img" aria-label="Weekly lead generation area chart"></canvas></div>
        <div class="chart-legend"><span><i style="background:#6366F1"></i>This week</span><span><i style="background:#14B8A6"></i>Previous week</span></div>` : AW)}
      ${card('Month-to-Date Lead Performance', `${m.mtd.monthLabel} · cumulative leads${m.mtd.target ? ' vs target pace' : ''}`, hasMtd ? `<div class="chart-box"><canvas id="cMtd" role="img" aria-label="Month to date cumulative trend chart"></canvas></div>
        <div class="chart-legend"><span><i style="background:#F0440A"></i>Actual (cumulative)</span>${m.mtd.target ? `<span><i style="background:#94A3B8"></i>Target pace</span><span>Projected month-end: <b class="num">${fmt(m.mtd.projected)}</b> / ${fmt(m.mtd.target)}</span>` : ''}</div>` : AW)}
    </div>

    ${card('Quick Actions', 'Common administrative tasks', `<div class="qa-grid">
      ${qa('Add New Dealer', 'Dealer Management', 'store', '#08663E', 'var(--grad-northern)', 'data-go="dealer-management"')}
      ${qa('Add Regional Manager', 'RM Management', 'user-plus', '#6366F1', 'linear-gradient(135deg,#312E81,#6366F1)', 'data-go="rm-management"')}
      ${qa('Allocate Vehicle', 'Vehicle Allocation', 'car', '#14B8A6', 'linear-gradient(135deg,#0F766E,#14B8A6)', 'data-go="vehicle-allocation"')}
      ${qa("Enter Today's Leads", 'Lead Management', 'send', '#F0440A', 'linear-gradient(135deg,#9A3412,#F0440A)', 'data-go="lead-management"')}
      ${qa('View Pending Verifications', `${m.pending} pending now`, 'hourglass', '#F59E0B', 'linear-gradient(135deg,#B45309,#F59E0B)', 'data-act="pending"')}
      ${qa('Export Daily Report', 'CSV · today', 'file-down', '#F0440A', 'var(--grad-sunset)', 'data-act="export-daily"')}
    </div>`, { cls: '', id: 'qaCard' })}
    <div style="height:18px"></div>
    <section class="card" id="monitorCard">
      <div class="card-head"><div><h3>Operational Monitoring</h3><p>Dealer, vehicle, verification and daily lead status · as of ${fmtDate(view.asOf, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>${samplePill()}</div>
      <div id="monitorTable"></div>
    </section>`;

  state.alerts = attentionItems(view);
  $('#alerts').innerHTML = state.alerts.map((a) => `
    <div class="alert-row tone-${a.tone}"><div class="ico">${ico(a.icon)}</div>
      <div style="min-width:0"><b>${esc(a.title)} <span class="count">${a.list.length}</span></b>
      <small style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="${esc(a.list.join(', '))}">${a.list.length ? esc(a.list.join(', ')) : `${esc(a.sub)} · none`}</small></div>
      <button class="btn sm" data-act="alert" data-key="${a.key}" ${a.list.length ? '' : 'disabled'}>${esc(a.action.label)}${ico('chevron-right')}</button></div>
    ${a.details && a.details.length ? `<div class="attn-detail">${a.details.map((x) => `<div class="attn-item"><div><b>${esc(x.d.name)}</b> <span class="muted">· ${esc(x.d.town || '')} · ${esc(x.rm.name || '—')}</span></div><div><span class="chassis">${esc(x.v.chassis)}</span> <small class="muted">${x.r ? clock12(x.r.at) : ''}</small></div><div class="attn-note">${x.r && x.r.note ? `“${esc(x.r.note)}”` : '<span class="muted">No remarks entered</span>'}</div></div>`).join('')}</div>` : ''}`).join('');

  if (hasLeads) { drawLeadTrend('cDaily', view); drawLeaderboard('#top5', view, 5); drawDealerBars('cDealer', view); drawRmBars('cRm', view); drawWeekly('cWeekly', view); }
  if (hasMtd) drawMtd('cMtd', view, m.mtd);
  drawVerifDonut('cVerif', '#verifLegend', view);
  drawCompliance(view);
  drawColourDonut('cDashCol', '#dashColLegend', vehicles, (cid) => { if (state.table) { state.table.search(colourInfo(cid).name); scrollToTable(); } });
  buildMonitorTable(view);
}
function qa(title, sub, icon, color, grad, attr) {
  return `<button class="qa" style="--qa-c:${color};--qa-grad:${grad}" ${attr}><span class="ico">${ico(icon)}</span><b>${esc(title)}</b><small>${esc(sub)}</small></button>`;
}

function rmBody(body, view) {
  const m = kpiMetrics(view); const { dealers, vehicles, leadDay } = view;
  const tasks = rmTasks(view);
  const hasLeads = dealers.some((d) => view.days.some((x) => Data.lead(d.id, x).submitted));
  const hasMtd = dealers.some((d) => m.mtd.elapsed.some((x) => Data.lead(d.id, x).submitted));
  const NR = 'Not Reported'; const AW = awaitingData('Awaiting Daily Reporting Data', 'Lead trends appear once you start entering daily lead counts for your dealers in Lead Management.');
  body.innerHTML = `
    <div class="kpi-grid">
      ${kpi({ label: 'My Assigned Dealers', value: dealers.length, icon: 'store', color: '#08663E', grad: 'var(--grad-northern)', desc: [...new Set(dealers.map((d) => d.district))].join(' · '), glow: true, go: 'my-dealers' })}
      ${kpi({ label: 'My Allocated Vehicles', value: vehicles.length, icon: 'car', color: '#14B8A6', desc: 'Kaiyi E04 (E-Vibe) · tap to verify', go: 'daily-verification' })}
      ${kpi({ label: `Available ${dayWord(view)}`, value: m.verified, icon: 'circle-check-big', color: '#10B981', trend: trendHTML(m.verified, m.verifiedPrev), bar: pct(m.verified, vehicles.length), desc: `${pct(m.verified, vehicles.length)}% of my fleet`, go: 'filter:vstatus=verified' })}
      ${kpi({ label: 'Pending Verifications', value: m.pending, icon: 'hourglass', color: '#F59E0B', trend: trendHTML(m.pending, m.pendingPrev, { inverse: true }), desc: m.pending ? `Action required today · ${m.verDone}/${m.verDue} done` : 'All confirmed', glow: m.pending > 0, go: 'daily-verification' })}
      ${kpi({ label: 'Vehicles Not Available', value: m.unavailable, icon: 'circle-x', color: '#EF4444', trend: trendHTML(m.unavailable, m.unavailablePrev, { inverse: true }), desc: 'Marked NO today', go: 'daily-verification' })}
      ${kpi({ label: view.isToday ? "Today's Leads" : `Leads on ${fmtDate(leadDay)}`, value: m.yLeads, text: m.submittedY ? null : NR, icon: 'target', color: '#F0440A', grad: 'var(--grad-sunset)', trend: m.submittedY && m.prevSub ? trendHTML(m.yLeads, m.yPrev, { mode: 'pct', label: 'vs yesterday' }) : '', desc: `${m.submittedY}/${m.dueY} reported · ${m.zeroY} zero · yesterday ${m.prevSub ? `<b>${m.yPrev}</b>` : 'not reported'}`, glow: true, go: 'lead-management' })}
      ${kpi({ label: 'Month-to-Date Leads', value: m.mtd.total, text: hasMtd ? null : NR, icon: 'trending-up', color: '#F59E0B', grad: 'var(--grad-sunset)', desc: m.mtd.target ? `${pct(m.mtd.total, m.mtd.target)}% of ${fmt(m.mtd.target)} target` : `${m.mtd.monthLabel} · no target set`, bar: m.mtd.target && hasMtd ? pct(m.mtd.total, m.mtd.target) : null })}
      ${kpi({ label: 'Reporting Compliance', value: m.comp.pct, suffix: '%', icon: 'clipboard-check', color: '#10B981', grad: 'var(--grad-northern)', trend: trendHTML(m.comp.pct, m.compPrev.pct, { label: 'pts vs prev. day' }), bar: m.comp.pct, desc: `Cut-off ${hm12(Data.rules().leadCutoff)} · ${m.comp.leadOk + m.comp.verOk} of ${m.comp.expected} submissions` })}
    </div>

    ${ageingSectionHTML(vehicles)}

    <div class="grid g-21">
      ${card('My Dealer Performance', `${RANGE_LABEL[state.filters.range]} · total leads by dealer`, hasLeads ? `<div class="chart-box"><canvas id="cDealer" role="img" aria-label="My dealer performance bar chart"></canvas></div>` : AW, { actions: samplePill() })}
      ${card('Pending Daily Tasks', `Today · ${fmtDate(todayISO(), { weekday: 'short', day: 'numeric', month: 'short' })}`, tasks.length
        ? `<div class="tasks">${tasks.map((t) => `<div class="task tone-${t.tone}"><div class="ico">${ico(t.icon)}</div><div style="min-width:0"><b>${esc(t.title)}</b><small>${esc(t.sub)}</small></div><button class="btn sm ${t.primary ? 'primary' : ''}" data-act="${t.act}" ${t.vid ? `data-vid="${t.vid}"` : ''} ${t.did ? `data-did="${t.did}"` : ''}>${esc(t.btn)}</button></div>`).join('')}</div>`
        : emptyState('party-popper', 'All caught up', 'Every vehicle is verified and every lead report is in. Great work!'), { id: 'tasksCard', actions: `<span class="chip">${tasks.length} open</span>` })}
    </div>

    <div class="grid g-21">
      ${card('Daily Lead Trend', `${RANGE_LABEL[state.filters.range]} · my network`, hasLeads ? `<div class="chart-box"><canvas id="cDaily" role="img" aria-label="Daily lead trend chart"></canvas></div>
        <div class="chart-legend"><span><i style="background:#10B981"></i>Daily leads</span><span><i style="background:#F0440A"></i>7-day average</span></div>` : AW)}
      ${card('Vehicle Verification Status', `${view.isToday ? 'Today' : fmtDate(view.asOf)}`, `<div class="chart-box sm"><canvas id="cVerif" role="img" aria-label="Verification status doughnut chart"></canvas><div class="donut-center"><div><b>${vehicles.length}</b><span>vehicles</span></div></div></div><div class="legend-list" id="verifLegend" style="margin-top:12px"></div>`)}
    </div>

    <div class="grid g-3">
      ${card('Dealer Performance Leaderboard', `${RANGE_LABEL[state.filters.range]}`, hasLeads ? `<div class="leaderboard" id="top5"></div>` : AW)}
      ${card('Recent Submissions', 'Verifications and lead reports from my network', `<div class="timeline" id="recent"></div>`)}
      ${card('Quick Actions', 'Daily RM workflow', `<div class="qa-grid" style="grid-template-columns:1fr 1fr">
        ${qa('Verify Vehicle', 'Yes / No availability', 'scan-line', '#10B981', 'var(--grad-northern)', 'data-act="verify"')}
        ${qa("Enter Today's Leads", `For ${fmtDate(todayISO())}`, 'send', '#F0440A', 'var(--grad-sunset)', 'data-act="leads"')}
        ${qa('View My Dealers', `${dealers.length} assigned`, 'store', '#6366F1', 'linear-gradient(135deg,#312E81,#6366F1)', 'data-go="my-dealers"')}
        ${qa('View Pending Tasks', `${tasks.length} open`, 'list-checks', '#F59E0B', 'linear-gradient(135deg,#B45309,#F59E0B)', 'data-act="tasks"')}
        ${qa('Reporting History', '30-day records', 'archive', '#14B8A6', 'linear-gradient(135deg,#0F766E,#14B8A6)', 'data-go="reports-history"')}
      </div>`)}
    </div>

    <section class="card" id="monitorCard">
      <div class="card-head"><div><h3>My Dealer Network</h3><p>Vehicle verification and daily lead status · as of ${fmtDate(view.asOf, { day: 'numeric', month: 'short', year: 'numeric' })}</p></div>${samplePill()}</div>
      <div id="monitorTable"></div>
    </section>`;

  if (hasLeads) { drawDealerBars('cDealer', view); drawLeadTrend('cDaily', view); drawLeaderboard('#top5', view, 10); }
  drawVerifDonut('cVerif', '#verifLegend', view);
  drawRecent(view);
  buildMonitorTable(view);
}
function rmTasks(view) {
  const t = todayISO(); const y = addDays(t, -1); const tasks = [];
  view.vehicles.forEach((v) => {
    const s = Data.status(v.id, t); const d = Data.dealer(v.dealerId);
    if (s === 'pending') tasks.push({ tone: 'amber', icon: 'scan-line', title: `Verify vehicle at ${d.name}`, sub: `${v.chassis} · is the vehicle at the dealer? Yes / No · due by ${hm12(Data.rules().verCutoff)}`, act: 'verify', vid: v.id, btn: 'Verify', primary: true });
    if (s === 'mismatch') tasks.push({ tone: 'red', icon: 'scan-line', title: `Resolve chassis mismatch — ${d.name}`, sub: 'Re-check the chassis plate and resubmit', act: 'verify', vid: v.id, btn: 'Re-verify' });
    if (s === 'transferred') tasks.push({ tone: 'blue', icon: 'truck', title: `Confirm receipt at ${d.name}`, sub: `${v.id} is in transit`, act: 'verify', vid: v.id, btn: 'Confirm' });
  });
  view.dealers.forEach((d) => { if (Data.leadEligible(d, t) && !Data.lead(d.id, t).submitted) tasks.push({ tone: 'orange', icon: 'send', title: `Enter today's leads — ${d.name}`, sub: `Lead count for today (${fmtDate(t)}) not entered yet · due by ${hm12(Data.rules().leadCutoff)}`, act: 'leads', did: d.id, btn: 'Enter', primary: true }); });
  return tasks;
}

/* ---- Chart drawers ---- */
function movingAvg(arr, n = 7) { return arr.map((_, i) => { const s = arr.slice(Math.max(0, i - n + 1), i + 1); return +(sum(s) / s.length).toFixed(1); }); }
function drawLeadTrend(id, view) {
  const data = leadSeries(view.dealers, view.days);
  Charts.make(id, {
    type: 'line',
    data: { labels: view.days.map((d) => fmtDate(d)), datasets: [
      { label: 'Daily leads', data, borderColor: '#10B981', backgroundColor: vGradient('#10B981', 0.35, 0), fill: true, tension: 0.4, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5, pointBackgroundColor: '#10B981' },
      { label: '7-day average', data: movingAvg(data), borderColor: '#F0440A', borderDash: [6, 5], borderWidth: 2, pointRadius: 0, tension: 0.4, fill: false },
    ] },
    options: baseOpts({ scales: axes({ yTitle: 'Leads' }), plugins: { tooltip: { callbacks: { title: (it) => fmtDate(view.days[it[0].dataIndex], { weekday: 'short', day: 'numeric', month: 'short' }) } } } }),
  });
}
function drawVerifDonut(id, legendSel, view) {
  const keys = Object.keys(STATUS); const counts = keys.map((k) => countStatus(view.vehicles, view.asOf, k));
  Charts.make(id, {
    type: 'doughnut',
    data: { labels: keys.map((k) => STATUS[k].label), datasets: [{ data: counts, backgroundColor: keys.map((k) => STATUS[k].color), borderColor: cssVar('--surface-solid'), borderWidth: 3, hoverOffset: 8, borderRadius: 4 }] },
    options: baseOpts({ cutout: '72%', interaction: { mode: 'nearest', intersect: true } }),
  });
  $(legendSel).innerHTML = keys.map((k, i) => `<div class="legend-row"><span class="l"><i style="background:${STATUS[k].color}"></i>${STATUS[k].label}</span><b>${counts[i]} <span class="muted" style="font-weight:500">· ${pct(counts[i], view.vehicles.length)}%</span></b></div>`).join('');
}
function drawCompliance(view) {
  const c = compliance(view.dealers, view.vehicles, view.asOf);
  Charts.make('cGauge', {
    type: 'doughnut',
    data: { datasets: [{ data: [c.pct, 100 - c.pct], backgroundColor: (ctx) => (ctx.dataIndex === 0 ? hGradient('#08663E', '#14B8A6')(ctx) : cssVar('--surface-3')), borderWidth: 0, borderRadius: 8 }] },
    options: baseOpts({ rotation: -90, circumference: 180, cutout: '78%', plugins: { tooltip: { enabled: false } } }),
  });
  const rows = view.rms.map((r) => {
    const ds = view.dealers.filter((d) => d.rmId === r.id); const vs = view.vehicles.filter((v) => ds.some((d) => d.id === v.dealerId));
    return { r, c: compliance(ds, vs, view.asOf) };
  }).sort((a, b) => b.c.pct - a.c.pct);
  $('#compList').innerHTML = rows.map(({ r, c: rc }) => `<div class="prog-row"><div class="top"><span>${esc(r.name)}</span><b>${rc.expected ? `${rc.pct}%` : '<span class="muted" style="font-weight:500">No dealers</span>'}</b></div><div class="prog" role="progressbar" aria-valuenow="${rc.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(r.name)} compliance"><i style="width:${rc.pct}%;background:linear-gradient(90deg, ${r.color}, ${r.color}AA)"></i></div></div>`).join('');
}
function drawLeaderboard(sel, view, n) {
  const ranked = view.dealers.map((d) => ({ d, total: dealerTotal(d, view.days) })).sort((a, b) => b.total - a.total).slice(0, n);
  const max = ranked.length ? ranked[0].total || 1 : 1;
  $(sel).innerHTML = ranked.length ? ranked.map(({ d, total }, i) => `<div class="lb-row"><div class="lb-rank">${i + 1}</div><div class="nm" style="min-width:0"><b>${esc(d.name)}</b><small>${esc(d.location)} · ${esc(Data.rm(d.rmId).name)}</small></div><div class="lb-val"><b>${fmt(total)}</b><small>${(total / view.days.length).toFixed(1)}/day</small></div><div class="lb-bar"><i style="width:${pct(total, max)}%"></i></div></div>`).join('')
    : emptyState('trophy', 'No leaderboard yet', 'No dealers in scope.');
}
function drawDealerBars(id, view) {
  const ranked = view.dealers.map((d) => ({ d, total: dealerTotal(d, view.days) })).sort((a, b) => b.total - a.total);
  Charts.make(id, {
    type: 'bar',
    data: { labels: ranked.map((x) => x.d.name), datasets: [{ label: 'Leads', data: ranked.map((x) => x.total), backgroundColor: hGradient('#08663E', '#14B8A6'), hoverBackgroundColor: hGradient('#10B981', '#6366F1'), borderRadius: 8, borderSkipped: false, barThickness: 'flex', maxBarThickness: 22 }] },
    options: baseOpts({ indexAxis: 'y', scales: axes({ horizontal: true }), plugins: { tooltip: { callbacks: { afterLabel: (c) => { const d = ranked[c.dataIndex].d; return `${d.location} · RM: ${Data.rm(d.rmId).name}\nAvg ${(ranked[c.dataIndex].total / view.days.length).toFixed(1)} leads/day`; } } } } }),
  });
}
function drawRmBars(id, view) {
  const rows = view.rms.map((r) => { const ds = view.dealers.filter((d) => d.rmId === r.id); return { r, total: sum(ds.map((d) => dealerTotal(d, view.days))), n: ds.length }; });
  Charts.make(id, {
    type: 'bar',
    data: { labels: rows.map((x) => x.r.name.split(' ')), datasets: [{ label: 'Leads', data: rows.map((x) => x.total), backgroundColor: (c) => (rows[c.dataIndex] ? vGradient(rows[c.dataIndex].r.color, 0.95, 0.45)(c) : '#10B981'), borderRadius: 10, borderSkipped: false, maxBarThickness: 56 }] },
    options: baseOpts({ scales: axes({ yTitle: 'Leads' }), plugins: { tooltip: { callbacks: { title: (it) => rows[it[0].dataIndex].r.name, afterLabel: (c) => `${rows[c.dataIndex].n} dealer(s) · ${rows[c.dataIndex].r.region}` } } } }),
  });
}
function drawWeekly(id, view) {
  const end = view.leadDay; const thisW = dateRange(addDays(end, -6), end); const prevW = thisW.map((d) => addDays(d, -7));
  Charts.make(id, {
    type: 'line',
    data: { labels: thisW.map((d) => fmtDate(d, { weekday: 'short' })), datasets: [
      { label: 'This week', data: thisW.map((d) => leadsOnDay(view.dealers, d)), borderColor: '#6366F1', backgroundColor: vGradient('#6366F1', 0.35, 0), fill: true, tension: 0.4, borderWidth: 2.5, pointRadius: 3, pointBackgroundColor: '#6366F1' },
      { label: 'Previous week', data: prevW.map((d) => (d >= DB.meta.firstLeadDay ? leadsOnDay(view.dealers, d) : null)), borderColor: '#14B8A6', backgroundColor: vGradient('#14B8A6', 0.18, 0), fill: true, tension: 0.4, borderWidth: 2, pointRadius: 0 },
    ] },
    options: baseOpts({ scales: axes({ yTitle: 'Leads' }), plugins: { tooltip: { callbacks: { title: (it) => `${fmtDate(thisW[it[0].dataIndex], { weekday: 'long', day: 'numeric', month: 'short' })} vs ${fmtDate(prevW[it[0].dataIndex])}` } } } }),
  });
}
function drawMtd(id, view, mtd) {
  const all = dateRange(mtd.monthStart, addDays(mtd.monthStart, mtd.dim - 1));
  let run = 0;
  const actual = all.map((d) => { if (d > view.leadDay) return null; if (d >= DB.meta.firstLeadDay) run += leadsOnDay(view.dealers, d); return run; });
  const pace = all.map((_, i) => Math.round((mtd.target / mtd.dim) * (i + 1)));
  Charts.make(id, {
    type: 'line',
    data: { labels: all.map((d) => +d.slice(8)), datasets: [
      { label: 'Actual (cumulative)', data: actual, borderColor: '#F0440A', backgroundColor: vGradient('#F0440A', 0.32, 0), fill: true, tension: 0.3, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5, spanGaps: false },
      { label: 'Target pace', data: pace, borderColor: '#94A3B8', borderDash: [5, 5], borderWidth: 1.8, pointRadius: 0, fill: false },
    ] },
    options: baseOpts({ scales: axes({ yTitle: 'Cumulative leads' }), plugins: { tooltip: { callbacks: { title: (it) => fmtDate(all[it[0].dataIndex], { weekday: 'short', day: 'numeric', month: 'short' }) } } } }),
  });
}
function drawRecent(view) {
  const items = [];
  const ids = new Set(view.dealers.map((d) => d.id));
  [todayISO(), addDays(todayISO(), -1)].forEach((day) => {
    view.vehicles.forEach((v) => { const r = Data.verification(v.id, day); if (r) items.push({ at: r.at, icon: r.status === 'verified' ? 'circle-check' : 'scan-line', color: STATUS[r.status].color, title: `${STATUS[r.status].label} · ${Data.dealer(v.dealerId).name}`, sub: `Vehicle ${v.id}` }); });
    view.dealers.forEach((d) => { const l = Data.lead(d.id, day); if (l.submitted && ids.has(d.id)) items.push({ at: l.at, icon: 'send', color: '#F0440A', title: `${l.count} lead${l.count === 1 ? '' : 's'} reported · ${d.name}`, sub: `For ${fmtDate(day)} · ${LEAD_ST[l.status].label}` }); });
  });
  items.sort((a, b) => (a.at < b.at ? 1 : -1));
  $('#recent').innerHTML = items.length ? items.slice(0, 6).map((it) => `<div class="tl-item"><div class="tl-dot" style="color:${it.color}">${ico(it.icon)}</div><div><b>${esc(it.title)}</b><small>${esc(it.sub)} · ${fmtStamp(it.at)}</small></div></div>`).join('') : emptyState('inbox', 'No submissions yet', 'Recent submissions will appear here.');
}

/* ---- Monitoring table ---- */
function buildMonitorTable(view) {
  const admin = state.user.role === 'admin';
  const rows = monitoringRows(view);
  const cols = [
    { key: 'dealer', label: 'Dealer Name', value: (r) => r.d.name, render: (r) => `<div class="cell-main"><b>${esc(r.d.name)}</b><small>${esc(r.d.id)}</small></div>`, search: (r) => `${r.d.name} ${r.d.id} ${colourInfo(r.v.colourId).name}` },
    { key: 'loc', label: 'Location', value: (r) => r.d.location },
    { key: 'district', label: 'District', value: (r) => r.d.district, defaultHidden: true },
    ...(admin ? [{ key: 'rm', label: 'Assigned RM', value: (r) => r.rm.name, render: (r) => `<span style="display:inline-flex;align-items:center;gap:8px"><span style="width:8px;height:8px;border-radius:50%;background:${r.rm.color}"></span>${esc(r.rm.name)}${r.rm.status !== 'active' ? ' <span class="badge b-mismatch plain" title="Assigned RM is inactive — dealer needs reassignment">Inactive RM</span>' : ''}</span>` }] : []),
    { key: 'model', label: 'Vehicle Model', value: (r) => r.model.name, defaultHidden: true },
    { key: 'colour', label: 'Colour', value: (r) => colourInfo(r.v.colourId).name, render: (r) => colourChip(r.v.colourId) },
    { key: 'alloc', label: 'Chassis Number', value: (r) => r.v.chassis, render: (r) => `<span class="chassis">${esc(r.v.chassis)}</span>` },
    { key: 'checked', label: 'Checked At', value: (r) => (r.rec && r.rec.at) || '', render: (r) => checkedCell(r.rec), csv: (r) => (r.rec && r.rec.at ? fullStamp(r.rec.at) : '') },
    { key: 'note', label: 'RM Notes', value: (r) => (r.rec && r.rec.note) || '', render: (r) => noteCell(r.rec) },
    { key: 'avail', label: 'Vehicle Availability', value: (r) => AVAIL[r.avail].label, render: (r) => availBadge(r.avail) },
    { key: 'status', label: 'Verification Status', value: (r) => STATUS[r.status].label, render: (r) => statusBadge(r.status) },
    { key: 'atdealer', label: 'Days at Dealer', value: (r) => Data.holdingDays(r.v) ?? -1, render: (r) => ageCell(Data.holdingDays(r.v)), csv: (r) => Data.holdingDays(r.v) ?? '', search: (r) => (bracketOf(Data.holdingDays(r.v)) || {}).label || '' },
    { key: 'vage', label: 'Vehicle Ageing', value: (r) => Data.shipmentAgeing(r.v) ?? -1, render: (r) => ageCell(Data.shipmentAgeing(r.v)), csv: (r) => Data.shipmentAgeing(r.v) ?? '', search: (r) => (bracketOf(Data.shipmentAgeing(r.v)) || {}).label || '' },
    { key: 'leads', label: view.isToday ? "Today's Leads" : `Leads ${fmtDate(view.leadDay)}`, value: (r) => (r.lead.submitted ? r.lead.count : -1), render: (r) => leadCell(r.lead), csv: (r) => (r.lead.submitted ? r.lead.count : 'Not submitted'), search: (r) => (r.lead.submitted ? (r.lead.count === 0 ? 'zero reported 0' : r.lead.count) : 'not submitted') },
    { key: 'updated', label: 'Last Updated', value: (r) => r.updated || '', render: (r) => `<span class="muted">${fmtStamp(r.updated)}</span>`, csv: (r) => (r.updated ? new Date(r.updated).toLocaleString('en-GB', { timeZone: APP.tz }) : '') },
    { key: 'action', label: 'Action', sortable: false, csv: false, render: (r) => `<div style="display:flex;gap:6px"><button class="btn sm" data-act="detail" data-vid="${r.v.id}" aria-label="View details for ${esc(r.d.name)}">${ico('eye')}View</button>${!admin && view.isToday && ['pending', 'mismatch', 'transferred'].includes(r.status) ? `<button class="btn sm primary" data-act="verify" data-vid="${r.v.id}">${ico('scan-line')}Verify</button>` : ''}</div>` },
  ];
  state.table = DataTable('monitorTable', { columns: cols, rows, pageSize: 6, defaultSort: 'dealer', columnsKey: `bdcc.monCols.${admin ? 'a' : 'r'}.v2`, striped: true, searchPlaceholder: 'Search dealer, district, chassis…', exportName: admin ? 'monitoring' : 'my-network', emptyTitle: 'No matching vehicles' });
  if (state.pendingTableQuery) { state.table.search(state.pendingTableQuery); state.pendingTableQuery = ''; }
}
function exportDailyReport() {
  const view = buildView(state.user, state.filters);
  const rows = monitoringRows(view).map((r) => [r.d.name, r.d.code, r.d.location, r.d.district, r.rm.name, r.model.name, r.v.chassis, r.rec && r.rec.at ? fullStamp(r.rec.at) : '', (r.rec && r.rec.note) || '', AVAIL[r.avail].label, STATUS[r.status].label, r.lead.submitted ? r.lead.count : 'Not submitted', r.updated ? new Date(r.updated).toLocaleString('en-GB', { timeZone: APP.tz }) : '']);
  downloadCSV(`daily-report-${view.asOf}.csv`, ['Dealer', 'Code', 'Location', 'District', 'Assigned RM', 'Vehicle Model', 'Chassis Number', 'Checked At (LK)', 'RM Notes', 'Availability', 'Verification Status', `Leads (${view.leadDay})`, 'Last Updated (LK)'], rows, `Daily report · ${rows.length} rows · ${fmtDate(view.asOf)} · CSV.`);
}
function openDetail(vid) {
  const v = Data.vehicle(vid); const d = Data.dealer(v.dealerId); const rm = Data.rm(d.rmId);
  const asOf = state.filters.asOf; const rec = Data.verification(vid, asOf); const st = rec ? rec.status : 'pending';
  const last7 = dateRange(addDays(asOf, -6), asOf); const leadVals = last7.map((x) => Data.lead(d.id, x));
  const max = Math.max(1, ...leadVals.map((l) => l.count || 0));
  const admin = state.user.role === 'admin';
  openModal({
    title: d.name, desc: `${esc(d.location)} · ${esc(d.district)} · ${esc(d.code)}`, icon: 'store', tone: 'green', wide: true,
    body: `<div style="display:flex;gap:8px;flex-wrap:wrap">${statusBadge(st)}${availBadge(availabilityOf(st))}<span class="chip">${ico('user-round', 'style="width:13px;height:13px"')}${esc(rm.name)}</span><span class="chip">${esc(Data.model(v.modelId).name)}</span>${colourChip(v.colourId)}</div>
      <div class="compare"><div><small>Chassis number</small><span class="mono">${esc(v.chassis)}</span></div><div><small>Checked at</small><span>${rec ? `${fullStamp(rec.at)} · ${esc((Data.rm(rec.by) || { name: 'Admin' }).name)}` : `Not checked on ${fmtDate(asOf)}`}</span></div></div>
      ${rec && rec.note ? `<div class="feature">${ico('message-square-text')}${esc(rec.note)}</div>` : ''}
      <div><small class="muted" style="font-weight:700;letter-spacing:.06em;text-transform:uppercase;font-size:11px">Leads · last 7 days</small>
        <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:8px;align-items:end;height:120px;margin-top:10px">${leadVals.map((l, i) => `<div style="display:grid;gap:4px;justify-items:center;align-self:end" data-tip="${fmtDate(last7[i])}: ${l.submitted ? `${l.count} leads` : 'Not submitted'}">
          <span class="num" style="font-size:12px;font-weight:700">${l.submitted ? l.count : '–'}</span>
          <div style="width:100%;height:${l.submitted ? Math.max(4, (l.count / max) * 80) : 80}px;border-radius:6px;${l.submitted ? 'background:var(--grad-accent)' : 'border:1.5px dashed var(--amber);background:rgba(245,158,11,.08)'}"></div>
          <small class="muted" style="font-size:10.5px">${fmtDate(last7[i], { weekday: 'short' })}</small></div>`).join('')}</div></div>
      <dl class="kv"><dt>Vehicle ID</dt><dd>${v.id}</dd><dt>Allocated on</dt><dd>${fmtDate(v.allocatedOn, { day: 'numeric', month: 'short', year: 'numeric' })}</dd><dt>Last verification</dt><dd>${rec ? fmtStamp(rec.at) : 'Not submitted'}</dd><dt>Dealer phone</dt><dd>${esc(d.phone)}</dd></dl>`,
    foot: `<button class="btn" data-close>Close</button>${admin ? `<button class="btn" data-act-m="remind">${ico('bell-ring')}Send reminder</button><button class="btn primary" data-go="vehicle-allocation">${ico('car')}Vehicle Allocation</button>`
      : (asOf === todayISO() ? `<button class="btn primary" data-act-m="verify">${ico('scan-line')}Verify now</button>` : '')}`,
    onMount(el, close) {
      const r = $('[data-act-m="remind"]', el); if (r) r.onclick = () => { close(); toast('Reminder queued', `${d.name} · ${rm.name} flagged for follow-up.`, 'info'); };
      const vb = $('[data-act-m="verify"]', el); if (vb) vb.onclick = () => { close(); setTimeout(() => openVerifyModal(vid), 220); };
      $$('[data-go]', el).forEach((b) => b.addEventListener('click', close));
    },
  });
}

/* ---- Module placeholder pages ---- */
const MODULES = {
  'rm-management': { desc: 'Create and manage Regional Manager accounts, contact details, regions and access status.', status: 'Planned · Phase 02', preview: 'rms',
    features: ['Create, edit and deactivate RM accounts', 'Invite RMs via secure email sign-up', 'Assign regions and districts', 'Reset passwords & enforce MFA', 'Audit log of account changes', 'Bulk import from Excel'] },
  'dealer-management': { desc: 'Maintain the two-wheeler dealer master — locations, districts, contacts and activation status.', status: 'Planned · Phase 02', preview: 'dealers',
    features: ['Add and edit dealer profiles', 'Geo-location & district mapping', 'Activate / suspend dealers', 'Dealer contact directory', 'Monthly lead targets per dealer', 'Bulk import from Excel'] },
  'rm-allocation': { desc: 'Assign dealers to Regional Managers and rebalance coverage as the network grows.', status: 'Planned · Phase 02', preview: 'allocation',
    features: ['Drag-and-drop dealer assignment', 'Coverage balancing by workload', 'Effective-dated reassignments', 'History of allocation changes', 'Automatic RM access updates'] },
  'vehicle-allocation': { desc: 'Allocate Kaiyi E04 (E-Vibe) vehicles to dealers and record the assigned chassis numbers.', status: 'Planned · Phase 02', preview: 'vehicles',
    features: ['Allocate vehicles to dealers', 'Assign & validate chassis numbers', 'Support for additional vehicle models', 'Allocation approval workflow', 'Allocation documents & photos (cloud storage)'] },
  'daily-verification': { desc: 'Daily Yes / No confirmation that each vehicle is physically at the dealer, with the date and time captured automatically and optional RM notes.', status: 'In design · Phase 02', preview: 'verification',
    features: ['Daily physical-availability checklist', 'One-tap Yes / No availability check', 'Automatic date & time capture', 'Optional RM notes', 'Escalation of not-available vehicles to Admin', 'Submission cut-off & reminders', 'Verification history per vehicle'] },
  'lead-management': { desc: 'Record today\'s lead count for every dealer, confirm zero leads, and keep the last 30 days up to date.', status: 'In design · Phase 02', preview: 'leads',
    features: ['Daily lead entry for today', 'Explicit “zero leads” confirmation', 'Late / missing submission tracking', 'Lead source breakdown', 'CRM integration for lead details', 'Automated reminder notifications'] },
  'performance-analytics': { desc: 'Deep-dive analytics on dealer and RM performance across leads, compliance and verification.', status: 'Planned · Phase 03', preview: 'performance',
    features: ['Dealer & RM scorecards', 'Conversion funnel (with CRM)', 'Period-over-period comparisons', 'District heat maps', 'Target vs actual tracking', 'Scheduled email reports'] },
  'reports-exports': { desc: 'Generate operational reports and export data for management and finance.', status: 'Partially available', preview: 'exports',
    features: ['Daily operations report (CSV — available now)', 'Excel (.xlsx) export with formatting', 'Monthly management pack (PDF)', 'Custom report builder', 'Scheduled exports to email / cloud'] },
  'admin-settings': { desc: 'System-wide configuration for the campaign, users, notifications and integrations.', status: 'Planned · Phase 03', preview: 'settings',
    features: ['Campaign & vehicle model setup', 'Submission cut-off times', 'Notification rules (email / SMS / WhatsApp)', 'Role & permission management', 'Supabase / Firebase connection', 'CRM integration settings'] },
  'my-dealers': { desc: 'The dealers assigned to you — locations, contacts and today\u2019s status.', status: 'Read-only preview', preview: 'dealers',
    features: ['Dealer profiles & contacts', 'Today’s verification and lead status', 'Visit notes & follow-ups', 'Dealer-level history'] },
  'reports-history': { desc: 'Historical verification and lead submissions for your assigned dealers.', status: 'Read-only preview', preview: 'history',
    features: ['30-day submission history', 'Export reports for assigned dealers', 'Compliance history', 'Mismatch & unavailability log'] },
};
function renderModule(page, key) {
  const r = ROUTES[key]; const m = MODULES[key]; const u = state.user;
  const roadmapNow = m.status.startsWith('Read-only') || m.status.startsWith('Partially') ? 2 : m.status.startsWith('In design') ? 1 : 0;
  const steps = ['Navigation & foundation', 'UX design & data model', 'Backend & secure roles', 'UAT & go-live'];
  const rmAction = u.role === 'rm' && key === 'daily-verification' ? `<button class="btn primary" data-pact="verify">${ico('scan-line')}Quick Verification</button>`
    : u.role === 'rm' && key === 'lead-management' ? `<button class="btn accent" data-pact="leads">${ico('send')}Submit Leads</button>`
      : key === 'reports-exports' ? `<button class="btn accent" data-pact="export">${ico('file-down')}Export Daily Report</button>` : '';
  const mf = moduleRmFilter(); const mfChip = mf && ['dealers', 'vehicles', 'performance'].includes(m.preview) ? `<p style="margin-top:8px"><button class="chip" data-pact="clear-rm" aria-label="Clear RM filter">${ico('funnel', 'style="width:13px;height:13px"')}RM filter: ${esc(Data.rm(mf).name)} (${mf}) ${ico('x', 'style="width:12px;height:12px"')}</button></p>` : '';
  page.innerHTML = `
    <section class="ph-hero"><div class="ph-icon">${ico(r.icon)}</div>
      <div><div class="muted" style="font-size:12px;font-weight:700;letter-spacing:.1em;text-transform:uppercase">${esc(r.group)}</div><h2>${esc(r.title)}</h2><p>${esc(m.desc)}</p>
        ${u.role === 'rm' ? `<p style="margin-top:8px"><span class="role-badge rm">${ico('lock')}Scoped to your ${Data.dealersFor(u).length} assigned dealers</span></p>` : ''}${mfChip}</div>
      <div style="display:grid;gap:10px;justify-items:end"><span class="status-chip">${ico('construction')}${esc(m.status)}</span>${rmAction}</div></section>
    <div class="grid g-12">
      ${card('Planned functionality', 'Scope for the full module', `<div class="feature-list" style="grid-template-columns:1fr">${m.features.map((f) => `<div class="feature">${ico('circle-check')}<span>${esc(f)}</span></div>`).join('')}</div>`)}
      <div style="display:grid;gap:18px;align-content:start">
        ${card('Development status', 'Module delivery roadmap', `<div class="roadmap">${steps.map((s, i) => `<div class="rm-step ${i < roadmapNow ? 'done' : i === roadmapNow ? 'now' : ''}"><b>${s}</b>${i < roadmapNow ? 'Complete' : i === roadmapNow ? 'In progress' : 'Upcoming'}</div>`).join('')}</div>`)}
        <section class="card" id="previewCard"><div class="card-head"><div><h3>Data preview</h3><p>Read-only · role-scoped data</p></div>${samplePill()}</div><div id="preview"></div></section>
      </div>
    </div>`;
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pact]'); if (!b) return;
    if (b.dataset.pact === 'verify') openVerifyModal(); if (b.dataset.pact === 'leads') openLeadModal(); if (b.dataset.pact === 'export') exportDailyReport();
    if (b.dataset.pact === 'clear-rm') { state.moduleRm = null; router(); }
  });
  renderPreview(m.preview, $('#preview'));
}
function renderPreview(kind, el) {
  const u = state.user; const t = todayISO(); const y = addDays(t, -1);
  const mf = moduleRmFilter();
  const dealers = Data.dealersFor(u).filter((d) => !mf || d.rmId === mf); const vehicles = Data.vehiclesOf(dealers.map((d) => d.id));
  const rmCell = (id) => { const r = Data.rm(id); return `<span style="display:inline-flex;align-items:center;gap:8px"><span style="width:8px;height:8px;border-radius:50%;background:${r.color}"></span>${esc(r.name)}</span>`; };
  const dealerCol = { key: 'dealer', label: 'Dealer', value: (r) => r.d.name, render: (r) => `<div class="cell-main"><b>${esc(r.d.name)}</b><small>${esc(r.d.location)}</small></div>` };
  const T = (columns, rows, opts = {}) => DataTable(el, { columns, rows, pageSize: 6, exportName: opts.exportName || null, searchPlaceholder: 'Search…', ...opts });
  switch (kind) {
    case 'rms': T([
      { key: 'name', label: 'Regional Manager', value: (r) => r.name, render: (r) => `<div class="cell-main"><b>${esc(r.name)}</b><small>${esc(r.email)}</small></div>` },
      { key: 'region', label: 'Region', value: (r) => r.region },
      { key: 'dealers', label: 'Dealers', value: (r) => DB.dealers.filter((d) => d.rmId === r.id).length },
      { key: 'status', label: 'Status', value: () => 'Active', render: () => badge('b-verified', 'Active') }], DB.rms, { exportName: 'rms' }); break;
    case 'dealers': T([
      dealerCol, { key: 'district', label: 'District', value: (r) => r.d.district }, { key: 'code', label: 'Code', value: (r) => r.d.code },
      ...(u.role === 'admin' ? [{ key: 'rm', label: 'RM', value: (r) => Data.rm(r.d.rmId).name, render: (r) => rmCell(r.d.rmId) }] : []),
      { key: 'today', label: 'Today', value: (r) => r.s, render: (r) => (r.s ? statusBadge(r.s) : '<span class="muted">No vehicle</span>') },
      ...(u.role === 'admin' ? [{ key: 'att', label: 'Attention', value: (r) => (Data.rm(r.d.rmId).status !== 'active' ? 1 : 0), render: (r) => (Data.rm(r.d.rmId).status !== 'active' ? badge('b-mismatch', 'RM inactive — reassign') : '<span class="muted">—</span>') }] : [])],
    dealers.map((d) => { const v = Data.vehiclesOf([d.id])[0]; return { d, s: v ? Data.status(v.id, t) : null }; }), { exportName: 'dealers' }); break;
    case 'allocation': T([
      { key: 'rm', label: 'Regional Manager', value: (r) => r.name, render: (r) => rmCell(r.id) },
      { key: 'region', label: 'Region', value: (r) => r.region },
      { key: 'list', label: 'Assigned dealers', value: (r) => DB.dealers.filter((d) => d.rmId === r.id).map((d) => d.name).join(', '), render: (r) => `<span style="white-space:normal">${DB.dealers.filter((d) => d.rmId === r.id).map((d) => `<span class="chip" style="margin:2px">${esc(d.name)}</span>`).join('')}</span>` }], DB.rms); break;
    case 'vehicles': T([
      { key: 'id', label: 'Vehicle', value: (r) => r.id, render: (r) => `<div class="cell-main"><b>${esc(Data.model(r.modelId).short)}</b><small>${esc(r.dealerId)}</small></div>` },
      { key: 'colour', label: 'Colour', value: (r) => colourInfo(r.colourId).name, render: (r) => colourChip(r.colourId) },
      { key: 'chassis', label: 'Chassis', value: (r) => r.chassis, render: (r) => `<span class="chassis">${r.chassis}</span>` },
      { key: 'dealer', label: 'Dealer', value: (r) => Data.dealer(r.dealerId).name },
      { key: 'status', label: 'Today', value: (r) => Data.status(r.id, t), render: (r) => statusBadge(Data.status(r.id, t)) }], vehicles, { exportName: 'vehicles' }); break;
    case 'verification': T([
      dealerCol, { key: 'colour', label: 'Colour', value: (r) => colourInfo(r.v.colourId).name, render: (r) => colourChip(r.v.colourId) },
      { key: 'alloc', label: 'Allocated chassis', value: (r) => r.v.chassis, render: (r) => `<span class="chassis">${esc(r.v.chassis)}</span>` },
      { key: 'note', label: 'RM notes', value: (r) => (r.rec && r.rec.note) || '', render: (r) => noteCell(r.rec) },
      { key: 'status', label: 'Status', value: (r) => r.s, render: (r) => statusBadge(r.s) }, { key: 'at', label: 'Checked at', value: (r) => (r.rec && r.rec.at) || '', render: (r) => checkedCell(r.rec) }],
    vehicles.map((v) => ({ v, d: Data.dealer(v.dealerId), rec: Data.verification(v.id, t), s: Data.status(v.id, t) }))); break;
    case 'leads': T([
      dealerCol, { key: 'y', label: `Leads ${fmtDate(y)}`, value: (r) => (r.l.submitted ? r.l.count : -1), render: (r) => leadCell(r.l) },
      { key: 'p', label: `Leads ${fmtDate(addDays(y, -1))}`, value: (r) => (r.p.submitted ? r.p.count : -1), render: (r) => leadCell(r.p) },
      { key: 'at', label: 'Reported', value: (r) => r.l.at || '', render: (r) => `<span class="muted">${fmtStamp(r.l.at)}</span>` }],
    dealers.map((d) => ({ d, l: Data.lead(d.id, y), p: Data.lead(d.id, addDays(y, -1)) }))); break;
    case 'movements': T([
      { key: 'date', label: 'Date', value: (r) => r.date, render: (r) => fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' }) },
      { key: 'v', label: 'Vehicle', value: (r) => (Data.vehicle(r.vehicleId) || {}).chassis || r.vehicleId, render: (r) => { const v = Data.vehicle(r.vehicleId); return v ? `<span class="mono">${esc(v.chassis)}</span>` : esc(r.vehicleId); } },
      { key: 'colour', label: 'Colour', value: (r) => colourInfo((Data.vehicle(r.vehicleId) || {}).colourId).name, render: (r) => colourChip((Data.vehicle(r.vehicleId) || {}).colourId) },
      { key: 'type', label: 'Type', value: (r) => r.type },
      { key: 'route', label: 'From → To', value: (r) => `${r.from} → ${r.to}`, render: (r) => `${esc(r.from)} <span class="muted">→</span> ${esc(r.to)}` },
      { key: 'st', label: 'Status', value: (r) => r.status, render: (r) => badge(r.status === 'Completed' ? 'b-verified' : r.status === 'In transit' ? 'b-transferred' : 'b-unavailable', r.status) }], DB.movements, { defaultSort: 'date', defaultDir: -1, exportName: 'movements' }); break;
    case 'performance': {
      const days = dateRange(addDays(y, -29), y);
      T([dealerCol, { key: 't', label: '30-day leads', value: (r) => r.t, render: (r) => `<span class="lead-val">${r.t}</span>` },
        { key: 'a', label: 'Avg / day', value: (r) => r.t / 30, render: (r) => (r.t / 30).toFixed(1) },
        { key: 'c', label: 'Lead reports', value: (r) => r.c, render: (r) => `${r.c}/30` }],
      dealers.map((d) => ({ d, t: dealerTotal(d, days), c: days.filter((x) => Data.lead(d.id, x).submitted).length })), { defaultSort: 't', defaultDir: -1 }); break;
    }
    case 'history': {
      const rows = [];
      dateRange(addDays(y, -13), y).forEach((day) => dealers.forEach((d) => { const v = Data.vehiclesOf([d.id])[0]; if (v) rows.push({ day, d, l: Data.lead(d.id, day), s: Data.status(v.id, addDays(day, 1)) }); }));
      T([{ key: 'day', label: 'Lead date', value: (r) => r.day, render: (r) => fmtDate(r.day, { weekday: 'short', day: 'numeric', month: 'short' }) }, dealerCol,
        { key: 'l', label: 'Leads', value: (r) => (r.l.submitted ? r.l.count : -1), render: (r) => leadCell(r.l), csv: (r) => (r.l.submitted ? r.l.count : 'Not submitted') },
        { key: 's', label: 'Verification (next day)', value: (r) => r.s, render: (r) => statusBadge(r.s) }], rows, { defaultSort: 'day', defaultDir: -1, exportName: 'my-history' }); break;
    }
    case 'exports': el.innerHTML = `<div class="card-body"><div class="feature-list" style="grid-template-columns:1fr">
        <div class="feature">${ico('file-spreadsheet')}<span><b>Daily operations report</b> — CSV, available now from the dashboard and the button above.</span></div>
        <div class="feature">${ico('table')}<span><b>Table exports</b> — every data table includes an “Export CSV” button.</span></div>
        <div class="feature">${ico('file-text')}<span><b>Excel & PDF packs</b> — planned with backend integration.</span></div></div></div>`; break;
    case 'settings': {
      const camp = Data.hasCampaign();
      el.innerHTML = `<div class="card-body settings-body">
        <div><h4>Campaign data</h4><p class="hint">All dealers, vehicles and Regional Managers come from the campaign workbook you import.</p>
          <div class="chip" style="margin-top:4px">${DB.dealers.length} dealers · ${DB.vehicles.length} vehicles · ${DB.rms.length} Regional Managers</div>
          <div class="tpl-row" style="margin-top:10px"><button class="btn sm primary" data-dm-import>${ico('upload')}Import campaign workbook</button><button class="btn sm" id="delCamp">${ico('trash')}Clear all data</button></div></div>
        <div><h4>Vehicle colour master</h4><p class="hint">Colours used for swatches everywhere in the app. Add new paint colours with their HEX code.</p>
          <div class="colour-list">${DB.colours.map((c) => `<div class="colour-row">${colourChip(c)}<span class="mono muted">${esc(c.hex)}</span>${c.review ? '<span class="badge b-pending plain">HEX to review</span>' : ''}${c.custom ? `<input type="color" value="${esc(c.hex)}" data-hex="${c.id}" aria-label="Set HEX for ${esc(c.name)}" />` : '<span class="chip xs">Standard</span>'}</div>`).join('')}</div>
          <div class="colour-add"><input class="text-input" id="newColName" placeholder="Colour name, e.g. Midnight Blue" /><input type="color" id="newColPick" value="#3B5BA9" aria-label="Pick colour" /><input class="text-input mono" id="newColHex" value="#3B5BA9" maxlength="7" aria-label="HEX code" /><button class="btn sm primary" id="newColAdd">${ico('plus')}Add colour</button></div></div>
      </div>`;
      $('#delCamp', el).onclick = async () => {
        if (!(await confirmDialog({ title: 'Clear all data?', message: SERVER ? 'All dealers, vehicles, Regional Managers (and their sign-in accounts), submissions and activity will be removed for every user. Admin accounts are kept. The server takes a backup first.' : 'All imported dealers, vehicles, Regional Managers, submissions and activity will be removed. Export first if you need a copy.', confirmText: 'Clear all data', tone: 'danger', icon: 'trash' }))) return;
        Data.reset(); Charts.destroyAll(); document.removeEventListener('click', onDocClick); state.filters = loadFilters(); renderShell(); router();
        toast('All data cleared', 'Import the campaign workbook to load data again.', 'info');
      };
      $$('[data-hex]', el).forEach((inp) => { inp.onchange = () => { const c = Data.colour(inp.dataset.hex); const prev = c.hex; c.hex = inp.value.toUpperCase(); c.from = shade(c.hex, 0.35); c.to = shade(c.hex, -0.18); delete c.review; Data.log({ action: 'Vehicle colour updated', prev: `${c.name} ${prev}`, next: `${c.name} ${c.hex}`, remarks: 'Colour master' }); Data.save(); toast('Colour updated', `${c.name} · ${c.hex}`); renderPreview('settings', el); }; });
      $('#newColPick', el).oninput = (e) => { $('#newColHex', el).value = e.target.value.toUpperCase(); };
      $('#newColHex', el).oninput = (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) $('#newColPick', el).value = e.target.value; };
      $('#newColAdd', el).onclick = () => { const res = Data.addColour($('#newColName', el).value, $('#newColHex', el).value); if (res.error) { toast('Cannot add colour', res.error, 'warning'); return; } toast('Colour added', res.colour.name); renderPreview('settings', el); };
      break;
    }
    default: el.innerHTML = '';
  }
  icons(el);
}

/* ---- Profile ---- */
function renderProfile(page) {
  const u = state.user; const reduce = !!store.get(LS.motion, false);
  const theme = document.documentElement.getAttribute('data-theme');
  page.innerHTML = `<div class="profile-grid">
    <section class="card profile-card">${avatarHTML(u)}<h2 style="font-size:20px">${esc(u.name)}</h2>
      <p class="muted" style="margin:2px 0 10px">${esc(u.title)}</p><span class="role-badge ${u.role}">${u.role === 'admin' ? 'ADMIN' : 'REGIONAL MANAGER'}</span>
</section>
    <div style="display:grid;gap:18px">
      ${card('Account details', 'Managed by the system administrator', `<dl class="kv"><dt>Full name</dt><dd>${esc(u.name)}</dd><dt>Username</dt><dd class="mono">${esc(u.username)}</dd><dt>Email</dt><dd>${u.email ? esc(u.email) : '<span class="muted">Not set</span>'}</dd><dt>Role</dt><dd>${u.role === 'admin' ? 'Admin — full operational control' : 'Regional Manager — assigned dealers only'}</dd><dt>Coverage</dt><dd>${esc(u.region)}${u.role === 'rm' ? ` · ${Data.dealersFor(u).map((d) => esc(d.name)).join(', ')}` : ''}</dd><dt>Time zone</dt><dd>Asia/Colombo (UTC+05:30)</dd></dl>`)}
      ${card('Preferences', 'Your display settings', `<div style="display:grid;gap:14px">
        <div class="control"><label>Appearance</label><div class="seg" role="radiogroup" aria-label="Theme"><button class="${theme === 'light' ? 'on' : ''}" data-theme-set="light" role="radio" aria-checked="${theme === 'light'}">${ico('sun', 'style="width:14px;height:14px;vertical-align:-2px"')} Light</button><button class="${theme === 'dark' ? 'on' : ''}" data-theme-set="dark" role="radio" aria-checked="${theme === 'dark'}">${ico('moon', 'style="width:14px;height:14px;vertical-align:-2px"')} Dark</button></div></div>
        <label class="check" style="color:var(--text)"><input type="checkbox" id="prefMotion" ${reduce ? 'checked' : ''} /> Reduce motion and animations</label></div>`)}
      ${changePasswordCard()}
    </div></div>`;
  bindChangePassword(page);
  $$('[data-theme-set]', page).forEach((b) => { b.onclick = () => { applyTheme(b.dataset.themeSet); setupChartDefaults(); renderProfile(page); icons(page); }; });
  $('#prefMotion', page).onchange = (e) => { store.set(LS.motion, e.target.checked); applyMotionPref(); setupChartDefaults(); toast('Preference saved', e.target.checked ? 'Animations reduced.' : 'Animations restored.', 'info', 2200); };
}

/* ===================== 10. RM WORKFLOWS ===================== */
function openVerifyModal(vid) {
  if (state.user.preview) { toast('Read-only preview', 'Admin Preview Mode cannot submit verifications.', 'info'); return; }
  state.dvFocus = vid || null;
  if (state.route === 'daily-verification') { renderDvToday(); if (vid) dvFocusRow(vid); state.dvFocus = null; } else go('daily-verification');
}
function openLeadModal(did) {
  if (state.user.preview) { toast('Read-only preview', 'Admin Preview Mode cannot submit lead counts.', 'info'); return; }
  if (did) openLeadEdit(did, todayISO()); else go('lead-management');
}
function refreshAfterSubmit() {
  if (state.route === 'daily-verification') { dvRefresh(); return; }
  renderNav(); updateBell();
  if (state.route === 'dashboard') renderDashBody();
  else { const prev = $('#preview'); const m = MODULES[state.route]; if (prev && m) renderPreview(m.preview, prev); }
}

/* =====================================================================
   12. PHASE 02 — REGIONAL MANAGER MANAGEMENT (Admin only)
   Master list · add/edit drawer · profile page · activation · import/export ·
   performance comparison · activity log · Admin Preview Mode.
   Role checks here are front-end controls; production security needs
   backend authorisation (e.g. Supabase row-level security).
   ===================================================================== */

/* ---- shared visuals ---- */
function avatarHTML(u, cls = '') {
  const rm = u.rmId ? Data.rm(u.rmId) : null; const photo = (rm && rm.photo) || u.photo || '';
  return `<div class="avatar ${u.role || 'rm'} ${cls}">${photo ? `<img src="${esc(photo)}" alt="" />` : esc(initials(u.name))}</div>`;
}
const rmAvatar = (r, cls = '') => `<div class="avatar rm ${cls}" style="background:linear-gradient(135deg, ${r.color}, ${r.color}B3)">${r.photo ? `<img src="${esc(r.photo)}" alt="" />` : esc(initials(r.name))}</div>`;
const carImg = (alt = '') => (LOGO.car ? `<img src="${LOGO.car}" alt="${esc(alt)}" ${alt ? '' : 'aria-hidden="true"'} />` : '');
const emptyCar = (title, text, action = '') => `<div class="empty car-empty"><div class="car-stage sm">${carImg()}</div><b>${esc(title)}</b><p>${esc(text)}</p>${action}</div>`;
const rmStatusBadge = (r) => (r.status === 'active' ? badge('b-verified', 'Active') : badge('b-mismatch', 'Inactive'));
const loginBadge = (u) => (u && u.loginEnabled ? badge('b-transferred', 'Login enabled') : badge('b-neutral', 'Login disabled'));
const colomboDate = (ts) => new Date(ts).toLocaleDateString('en-GB', { timeZone: APP.tz, day: '2-digit', month: 'short', year: 'numeric' });
const colomboTime = (ts) => new Date(ts).toLocaleTimeString('en-GB', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit', second: '2-digit' });

/* ---- navigation helpers ---- */
function openRmProfile(rmId, tab = 'overview') { state.profileRmId = rmId; state.profileTab = tab; sessionStore.set('bdcc.profileRm', rmId); go('rm-profile'); }
function moduleRmFilter() { const m = state.moduleRm; return m && m.route === state.route && Data.rm(m.rmId) ? m.rmId : null; }
function goModuleForRm(route, rmId) { state.moduleRm = { route, rmId }; go(route); }
function refreshCurrent() {
  renderNav(); updateBell();
  if (state.route === 'rm-management' && $('#rmKpis')) refreshRm();
  else if (state.route === 'rm-profile') router();
}

/* ---- Admin Preview Mode (read-only, never touches the admin session) ---- */
function enterPreview(rmId) {
  const acct = Auth.accounts().find((a) => a.rmId === rmId); if (!acct) return;
  closeMenu();
  state.realUser = state.user; state.user = { ...acct, preview: true };
  state.filters = defaultFilters();
  Charts.destroyAll(); document.removeEventListener('click', onDocClick);
  renderShell(); history.replaceState(null, '', '#dashboard'); router();
  toast('Admin Preview Mode', `Showing ${acct.name}'s dashboard (read-only).`, 'info');
}
function exitPreview() {
  if (!state.realUser) return;
  const rmId = state.user.rmId;
  state.user = state.realUser; state.realUser = null; state.filters = loadFilters();
  Charts.destroyAll(); document.removeEventListener('click', onDocClick);
  renderShell(); openRmProfile(rmId);
  toast('Preview closed', 'You are back in the Admin portal.', 'info', 2400);
}

/* ---- popover action menu ---- */
function openMenu(anchor, items) {
  closeMenu();
  const m = document.createElement('div'); m.className = 'menu-pop'; m.setAttribute('role', 'menu');
  m.innerHTML = items.map((it, i) => (it.sep ? '<div class="menu-sep" role="separator"></div>' : `<button class="dd-item ${it.danger ? 'danger' : ''}" role="menuitem" data-i="${i}">${it.html ? it.html : `${ico(it.icon)}${esc(it.label)}`}</button>`)).join('');
  document.body.appendChild(m); icons(m);
  const r = anchor.getBoundingClientRect(); const mw = m.offsetWidth; const mh = m.offsetHeight;
  let left = Math.min(window.innerWidth - mw - 8, r.right - mw); if (left < 8) left = 8;
  let top = r.bottom + 6; if (top + mh > window.innerHeight - 8) top = Math.max(8, r.top - mh - 6);
  m.style.left = `${left}px`; m.style.top = `${top}px`;
  requestAnimationFrame(() => m.classList.add('open'));
  m.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; closeMenu(); items[+b.dataset.i].run(); });
  const off = (e) => { if (!m.contains(e.target) && !anchor.contains(e.target)) closeMenu(); };
  const key = (e) => {
    if (e.key === 'Escape') { closeMenu(); anchor.focus(); }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const bs = $$('button', m); const i = bs.indexOf(document.activeElement); bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus(); }
  };
  const opened = performance.now();
  const onScroll = (e) => { if (performance.now() - opened > 250 && !m.contains(e.target)) closeMenu(); };
  setTimeout(() => document.addEventListener('mousedown', off), 0);
  document.addEventListener('keydown', key);
  window.addEventListener('scroll', onScroll, true);
  state.menu = { m, off, key, onScroll, anchor };
  anchor.setAttribute('aria-expanded', 'true');
  const first = m.querySelector('button'); if (first) first.focus({ preventScroll: true });
}
function closeMenu() {
  const s = state.menu; if (!s) return;
  s.m.remove(); document.removeEventListener('mousedown', s.off); document.removeEventListener('keydown', s.key); window.removeEventListener('scroll', s.onScroll, true);
  s.anchor.setAttribute('aria-expanded', 'false'); state.menu = null;
}

/* ---- slide-in drawer ---- */
function openDrawer({ title, sub = '', icon = 'user-plus', body, foot, onMount, beforeClose }) {
  const prevFocus = document.activeElement;
  const back = document.createElement('div'); back.className = 'drawer-backdrop';
  back.innerHTML = `<aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="dTitle">
    <header class="drawer-head"><div class="ico">${ico(icon)}</div><div style="min-width:0"><h3 id="dTitle">${esc(title)}</h3>${sub ? `<p>${sub}</p>` : ''}</div><button class="btn ghost sm modal-close" data-dclose aria-label="Close">${ico('x')}</button></header>
    <div class="drawer-body">${body}</div><footer class="drawer-foot">${foot}</footer></aside>`;
  $('#modalRoot').appendChild(back); icons(back);
  requestAnimationFrame(() => back.classList.add('open'));
  let closed = false;
  const close = async (force = false) => {
    if (closed) return;
    if (!force && beforeClose && !(await beforeClose())) return;
    closed = true; back.classList.remove('open'); document.removeEventListener('keydown', onKey);
    setTimeout(() => back.remove(), 280); if (prevFocus && prevFocus.focus) prevFocus.focus();
  };
  const onKey = (e) => { if (e.key === 'Escape' && !$('.modal-backdrop')) close(); };
  document.addEventListener('keydown', onKey);
  back.addEventListener('mousedown', (e) => { if (e.target === back) close(); });
  $$('[data-dclose]', back).forEach((b) => { b.onclick = () => close(); });
  if (onMount) onMount(back, close);
  setTimeout(() => { const f = $('.drawer-body input:not([readonly]), .drawer-body select', back); if (f) f.focus(); }, 300);
  return { el: back, close };
}

/* ---- confirmation dialog with optional remarks ---- */
function confirmRemarks({ title, message, warn = '', confirmText, tone = 'primary', icon = 'circle-help' }) {
  return new Promise((resolve) => {
    let done = false;
    const m = openModal({
      title, desc: message, icon, tone: tone === 'danger' ? 'red' : 'green',
      body: `${warn ? `<div class="alert-box warn">${ico('triangle-exclamation-point')}<div>${warn}</div></div>` : ''}
        <div class="control"><label for="cRemarks">Remarks (optional, recorded in the activity log)</label><textarea class="text-input" id="cRemarks" rows="2" maxlength="300"></textarea></div>`,
      foot: `<button class="btn" data-act="no">Cancel</button><button class="btn ${tone === 'danger' ? 'danger' : 'primary'}" data-act="yes">${esc(confirmText)}</button>`,
      onMount(el, close) {
        el.querySelector('[data-act="no"]').onclick = () => { done = true; close(); resolve(null); };
        el.querySelector('[data-act="yes"]').onclick = () => { done = true; const v = $('#cRemarks', el).value.trim(); close(); resolve(v); };
      },
    });
    const obs = new MutationObserver(() => { if (!document.body.contains(m.el)) { obs.disconnect(); if (!done) resolve(null); } });
    obs.observe($('#modalRoot'), { childList: true });
  });
}

/* ---- metrics per RM (centralised; reuses dashboard maths) ---- */
function rmStats(r) {
  const view = buildView({ role: 'rm', rmId: r.id }, defaultFilters());
  const m = kpiMetrics(view);
  const n = view.dealers.length;
  return {
    view, m, dealers: n, vehicles: view.vehicles.length, verified: m.verified, pending: m.pending, mismatch: m.mismatch, unavailable: m.unavailable,
    yLeads: m.yLeads, mtd: m.mtd.total, comp: m.comp.expected ? m.comp.pct : null, total30: m.rangeTotal,
    avgDaily: view.days.length ? m.rangeTotal / view.days.length : 0,
    avgActive: n && m.mtd.daysElapsed ? m.mtd.total / n / m.mtd.daysElapsed : 0,
  };
}
const allRmStats = () => new Map(DB.rms.map((r) => [r.id, rmStats(r)]));

/* ---- account status & login access ---- */
async function toggleRmStatus(id) {
  const r = Data.rm(id); const ds = Data.dealersOfRm(id); const deact = r.status === 'active';
  const names = ds.map((d) => esc(d.name)).join(', ');
  const remarks = await confirmRemarks({
    title: deact ? `Deactivate ${r.name}?` : `Activate ${r.name}?`,
    message: deact ? `${r.id} will be blocked from signing in. All historical records are kept and the RM ID stays reserved.`
      : `${r.id} regains access to the dealers currently assigned to them. History and the RM ID are preserved.`,
    warn: deact && ds.length ? `<b>${ds.length} dealer${ds.length === 1 ? '' : 's'} will stay assigned</b> and be flagged for reassignment: ${names}. Dealers are not transferred or deleted automatically.` : '',
    confirmText: deact ? 'Deactivate account' : 'Activate account', tone: deact ? 'danger' : 'primary', icon: deact ? 'user-x' : 'user-check',
  });
  if (remarks === null) return;
  Data.setStatus(id, deact ? 'inactive' : 'active', remarks);
  if (deact && ds.length) toast('RM deactivated — action needed', `${ds.length} dealer${ds.length === 1 ? '' : 's'} need reassignment and are flagged on the dashboard.`, 'warning', 6500);
  else toast(deact ? 'RM deactivated' : 'RM activated', `${r.name} (${r.id}) is now ${deact ? 'inactive' : 'active'}.`);
  refreshCurrent();
}
async function toggleRmLogin(id) {
  const r = Data.rm(id); const u = Data.userOfRm(id); const disable = u.loginEnabled;
  const remarks = await confirmRemarks({
    title: disable ? 'Disable login access?' : 'Enable login access?',
    message: disable ? `${r.name} (${u.username}) will not be able to sign in. The account stays ${r.status} and all data is kept.` : `${r.name} (${u.username}) can sign in${r.status !== 'active' ? ' once the account is activated' : ''}.`,
    confirmText: disable ? 'Disable login' : 'Enable login', tone: disable ? 'danger' : 'primary', icon: disable ? 'lock' : 'lock-open',
  });
  if (remarks === null) return;
  Data.setLogin(id, !disable, remarks);
  toast(disable ? 'Login access disabled' : 'Login access enabled', `${r.name} · ${u.username}`);
  refreshCurrent();
}
function rmMenuItems(r) {
  const u = Data.userOfRm(r.id);
  return [
    { label: 'View Profile', icon: 'id-card', run: () => openRmProfile(r.id) },
    { label: 'Edit Information', icon: 'pencil', run: () => openRmForm(r.id) },
    { sep: true },
    { label: 'View Assigned Dealers', icon: 'store', run: () => goModuleForRm('dealer-management', r.id) },
    { label: 'View Allocated Vehicles', icon: 'car', run: () => goModuleForRm('vehicle-allocation', r.id) },
    { label: 'View Performance', icon: 'chart-no-axes-combined', run: () => goModuleForRm('performance-analytics', r.id) },
    { label: 'Preview RM Dashboard', icon: 'monitor-play', run: () => enterPreview(r.id) },
    { sep: true },
    { label: u.loginEnabled ? 'Disable Login Access' : 'Enable Login Access', icon: u.loginEnabled ? 'lock' : 'lock-open', run: () => toggleRmLogin(r.id) },
    { label: r.status === 'active' ? 'Deactivate Account' : 'Activate Account', icon: r.status === 'active' ? 'user-x' : 'user-check', danger: r.status === 'active', run: () => toggleRmStatus(r.id) },
  ];
}

/* ===================== RM MANAGEMENT PAGE ===================== */
const RMF_DEFAULT = { q: '', name: '', id: '', emp: '', province: 'all', district: 'all', region: 'all', status: 'all', login: 'all', dealers: 'all', comp: 'all' };
const rmUI = { f: { ...RMF_DEFAULT }, table: null, lb: 'avgActive', stats: null, logTable: null };

function renderRmManagement(page) {
  page.innerHTML = `
    <section class="rm-head">
      <div class="rm-head-text"><span class="hello">${ico('users')}MASTER DATA · ADMIN ONLY</span><h2>Regional Manager Management</h2>
        <p>Manage your regional leadership network, dealer responsibilities and operational performance.</p></div>
      <div class="rm-head-actions">
        <button class="btn" data-rm="import">${ico('upload')}Import RMs</button>
        <button class="btn" data-rm="export">${ico('download')}Export</button>
        <button class="btn accent" data-rm="add">${ico('plus')}Add New RM</button>
      </div>
    </section>
    <div id="rmAlert"></div>
    <div class="kpi-grid k6" id="rmKpis"></div>
    <section class="card rm-filters" id="rmFilters" aria-label="Regional Manager filters"></section>
    <section class="card" id="rmTableCard"><div class="card-head"><div><h3>Regional Manager Master</h3><p id="rmCount"></p></div>${samplePill()}</div><div id="rmTable"></div></section>
    <div class="section-title"><h3>RM Performance Comparison</h3><p>Lead totals cover the last 30 days · compliance is today · leaderboard is month to date</p></div>
    <div class="grid g-2">
      ${card('RM-wise Lead Generation', 'Total leads from each RM’s assigned dealers · last 30 days', '<div class="chart-box"><canvas id="cRmLeads" role="img" aria-label="RM-wise lead generation horizontal bar chart"></canvas></div>')}
      ${card('Reporting Compliance', 'Today · lead reports and vehicle verifications received', '<div class="progress-list" id="rmComp"></div>')}
    </div>
    <div class="grid g-2">
      ${card('Dealer Distribution', 'Dealers assigned to each RM', '<div class="chart-box sm"><canvas id="cRmDealers" role="img" aria-label="Dealer distribution bar chart"></canvas></div>')}
      ${card('Vehicle Distribution', 'Vehicles allocated under each RM', '<div class="chart-box sm"><canvas id="cRmVehicles" role="img" aria-label="Vehicle distribution bar chart"></canvas></div>')}
    </div>
    <section class="card" id="rmLbCard">
      <div class="card-head"><div><h3>RM Performance Leaderboard</h3><p>Average leads per active dealer keeps the comparison fair across different network sizes.</p></div>
        <div class="seg" id="lbSort" role="group" aria-label="Sort leaderboard by">
          ${[['avgActive', 'Avg / dealer'], ['mtd', 'MTD leads'], ['yLeads', 'Today'], ['comp', 'Compliance'], ['dealers', 'Dealers']].map(([k, l]) => `<button data-lb="${k}" class="${rmUI.lb === k ? 'on' : ''}" aria-pressed="${rmUI.lb === k}">${l}</button>`).join('')}
        </div></div>
      <div class="card-body" style="padding-top:14px"><div class="table-scroll lb-scroll"><table class="dt striped" id="rmLb"></table></div></div>
    </section>
    <div style="height:18px"></div>
    <section class="card" id="rmLogCard"><div class="card-head"><div><h3>Activity Log</h3><p>Activity record · Asia/Colombo time</p></div></div><div id="rmLog"></div></section>`;
  page.addEventListener('click', onRmPageClick);
  renderRmFilters();
  rmUI.table = DataTable('rmTable', {
    columns: rmColumns(), rows: [], pageSize: 8, defaultSort: 'id', striped: true, compact: true, search: false,
    columnsKey: 'bdcc.rmCols.v2', rowKey: (r) => r.id, onRowClick: (r) => openRmProfile(r.id),
    emptyTitle: 'No Regional Managers match', emptyText: 'Adjust or reset the filters.',
  });
  rmUI.logTable = DataTable('rmLog', { columns: logColumns(true), rows: [], pageSize: 8, defaultSort: 'id', defaultDir: -1, searchPlaceholder: 'Search activity…', striped: true, compact: true });
  refreshRm();
}
function onRmPageClick(e) {
  const b = e.target.closest('[data-rm], [data-rm-menu], [data-lb], [data-rmchip], [data-rmact]'); if (!b) return;
  if (b.dataset.rm === 'add') openRmForm();
  if (b.dataset.rm === 'import') openImport();
  if (b.dataset.rm === 'export') openExport();
  if (b.dataset.rmMenu) { e.stopPropagation(); openMenu(b, rmMenuItems(Data.rm(b.dataset.rmMenu))); }
  if (b.dataset.lb) { rmUI.lb = b.dataset.lb; $$('#lbSort button').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); drawLeaderboardRm(); }
  if (b.dataset.rmchip) { const k = b.dataset.rmchip; rmUI.f[k] = RMF_DEFAULT[k]; renderRmFilters(); drawRmRows(); }
  if (b.dataset.rmact === 'reactivate') toggleRmStatus(b.dataset.id);
  if (b.dataset.rmact === 'profile') openRmProfile(b.dataset.id);
}
function rmColumns() {
  const S = (r) => rmUI.stats.get(r.id);
  return [
    { key: 'photo', label: 'Photo', sortable: false, hideable: false, csv: false, render: (r) => rmAvatar(r, 'sm') },
    { key: 'id', label: 'RM ID', hideable: false, value: (r) => r.seq, render: (r) => `<span class="id-chip mono">${r.id}</span>`, search: (r) => r.id },
    { key: 'emp', label: 'EPF No.', value: (r) => r.empNo, render: (r) => `<span class="mono">${esc(r.empNo)}</span>`, defaultHidden: true },
    { key: 'name', label: 'Regional Manager', hideable: false, value: (r) => r.name, render: (r) => `<div class="cell-main"><b>${esc(r.name)}</b>${rmIncomplete(r) ? ' <span class="badge b-pending plain" title="EPF number, mobile or email not yet recorded">Profile incomplete</span>' : ''}<small>${esc(r.empNo || 'No EPF')} · ${esc(r.region || (Data.rmCoverage(r.id).provinces.join(', ') || 'No region'))}</small></div>` },
    { key: 'region', label: 'Region', value: (r) => r.region || '', render: (r) => esc(r.region || '—'), defaultHidden: true },
    { key: 'districts', label: 'Assigned Districts', value: (r) => r.districts.join(', '), render: (r) => (r.districts.length ? `<span class="chip xs">${esc(r.districts[0])}</span>${r.districts.length > 1 ? ` <span class="chip xs" title="${esc(r.districts.join(', '))}">+${r.districts.length - 1}</span>` : ''}` : '<span class="muted">—</span>') },
    { key: 'mobile', label: 'Contact Number', value: (r) => r.mobile, defaultHidden: true },
    { key: 'email', label: 'Email Address', value: (r) => r.email, defaultHidden: true },
    { key: 'dealers', label: 'Dealers', value: (r) => S(r).dealers, render: (r) => { const n = S(r).dealers; return r.status !== 'active' && n ? `<span class="badge b-mismatch plain" title="Inactive RM with assigned dealers — reassignment required">${n} · reassign</span>` : `<b class="num">${n}</b>`; } },
    { key: 'vehicles', label: 'Vehicles', value: (r) => S(r).vehicles, render: (r) => `<span class="num">${S(r).vehicles}</span>` },
    { key: 'yleads', label: "Today's Leads",  value: (r) => S(r).yLeads, render: (r) => `<span class="lead-val">${S(r).yLeads}</span>` },
    { key: 'comp', label: 'Compliance', value: (r) => (S(r).comp == null ? -1 : S(r).comp), render: (r) => { const c = S(r).comp; return c == null ? '<span class="muted">No dealers</span>' : `<div class="mini-prog"><div class="prog"><i style="width:${c}%;background:${c >= 90 ? 'var(--emerald)' : c >= 70 ? 'var(--amber)' : 'var(--red)'}"></i></div><b class="num">${c}%</b></div>`; }, csv: (r) => (S(r).comp == null ? '' : S(r).comp) },
    { key: 'status', label: 'Account Status', value: (r) => r.status, render: (r) => `<div class="badge-stack">${rmStatusBadge(r)}${Data.userOfRm(r.id).loginEnabled ? '' : badge('b-neutral', 'Login off')}</div>` },
    { key: 'last', label: 'Last Login', value: (r) => Data.userOfRm(r.id).lastLogin || '', render: (r) => `<span class="muted">${Data.userOfRm(r.id).lastLogin ? fmtStamp(Data.userOfRm(r.id).lastLogin) : 'Never'}</span>` },
    { key: 'actions', label: 'Actions', sortable: false, hideable: false, csv: false, render: (r) => `<button class="btn ghost sm kebab" data-rm-menu="${r.id}" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${esc(r.name)}">${ico('ellipsis-vertical')}</button>` },
  ];
}
function logColumns(withRm, withDealer = false) {
  return [
    { key: 'id', label: 'Activity ID', value: (a) => a.id, render: (a) => `<span class="mono">${a.id}</span>` },
    { key: 'date', label: 'Date', value: (a) => a.ts, render: (a) => colomboDate(a.ts) },
    { key: 'time', label: 'Time (LK)', value: (a) => colomboTime(a.ts), sortable: false, render: (a) => `<span class="mono">${colomboTime(a.ts)}</span>` },
    { key: 'by', label: 'Performed By', value: (a) => a.by },
    ...(withRm ? [{ key: 'rm', label: 'Affected RM ID', value: (a) => a.rmId || '—', render: (a) => (a.rmId ? `<span class="id-chip mono">${esc(a.rmId)}</span>` : '<span class="muted">—</span>') }] : []),
    ...(withDealer ? [{ key: 'dealer', label: 'Dealer ID', value: (a) => a.dealerId || '', render: (a) => (a.dealerId ? `<span class="mono">${esc(a.dealerId)}</span>` : '<span class="muted">—</span>') }, { key: 'chassis', label: 'Chassis', value: (a) => a.chassis || '', render: (a) => (a.chassis ? `<span class="mono">${esc(a.chassis)}</span>` : '<span class="muted">—</span>') }] : []),
    { key: 'action', label: 'Action', value: (a) => a.action, render: (a) => `<b>${esc(a.action)}</b>` },
    { key: 'prev', label: 'Previous Value', value: (a) => a.prev, render: (a) => `<span class="wrap muted">${esc(a.prev || '—')}</span>` },
    { key: 'next', label: 'Updated Value', value: (a) => a.next, render: (a) => `<span class="wrap">${esc(a.next || '—')}</span>` },
    { key: 'remarks', label: 'Remarks', value: (a) => a.remarks, render: (a) => `<span class="wrap muted">${esc(a.remarks || '—')}</span>` },
  ];
}

/* ---- filters ---- */
function renderRmFilters() {
  const f = rmUI.f;
  const regions = [...new Set(DB.rms.map((r) => r.region).filter(Boolean))].sort();
  const sel = (id, label, opts, val) => `<div class="control"><label for="${id}">${label}</label><select class="select" id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
  const txt = (id, label, val, ph) => `<div class="control"><label for="${id}">${label}</label><input class="text-input" id="${id}" value="${esc(val)}" placeholder="${ph}" autocomplete="off" /></div>`;
  $('#rmFilters').innerHTML = `
    <div class="rmf-top"><label class="tsearch grow">${ico('search')}<span class="sr-only">Search Regional Managers</span><input type="search" id="rmQ" placeholder="Search name, RM ID, EPF, email, mobile, district, username…" value="${esc(f.q)}" autocomplete="off" /></label>
      <button class="btn" id="rmFToggle" aria-expanded="true" aria-controls="rmFGrid">${ico('sliders-horizontal')}Filters</button></div>
    <div class="filters rmf-grid" id="rmFGrid">
      ${txt('rmFName', 'RM name', f.name, 'e.g. Perera')}${txt('rmFId', 'RM ID', f.id, 'e.g. RM-002')}${txt('rmFEmp', 'Employee / EPF', f.emp, 'e.g. EPF-10')}
      ${sel('rmFProv', 'Province', [['all', 'All provinces'], ...PROVINCES.map((p) => [p, p])], f.province)}
      <div class="control"><label for="rmFDist">District</label><select class="select" id="rmFDist"><option value="all">All districts</option>${PROVINCES.map((p) => `<optgroup label="${p}">${SL_GEO[p].map((d) => `<option ${d === f.district ? 'selected' : ''}>${d}</option>`).join('')}</optgroup>`).join('')}</select></div>
      ${sel('rmFRegion', 'Region', [['all', 'All regions'], ...regions.map((x) => [x, x])], f.region)}
      ${sel('rmFStatus', 'Account status', [['all', 'All'], ['active', 'Active'], ['inactive', 'Inactive']], f.status)}
      ${sel('rmFLogin', 'Login access', [['all', 'All'], ['on', 'Enabled'], ['off', 'Disabled']], f.login)}
      ${sel('rmFDealers', 'Assigned dealers', [['all', 'Any'], ['0', 'None (0)'], ['1-2', '1 – 2'], ['3+', '3 or more']], f.dealers)}
      ${sel('rmFComp', 'Reporting compliance', [['all', 'Any'], ['90', '90% and above'], ['70', '70% – 89%'], ['lt70', 'Below 70%'], ['na', 'No dealers']], f.comp)}
      <div class="f-actions"><button class="btn primary" id="rmApply">${ico('funnel')}Apply Filters</button><button class="btn" id="rmReset">${ico('rotate-ccw')}Reset</button></div>
    </div>
    <div class="filter-summary rm-chips" id="rmChips"></div>`;
  icons($('#rmFilters'));
  const box = $('#rmFilters');
  if (!box.dataset.bound) {
    box.dataset.bound = '1';
    const live = debounce(() => { readRmFilters(); drawRmRows(); }, 160);
    box.addEventListener('input', (e) => { if (e.target.matches('input')) live(); });
    box.addEventListener('change', (e) => { if (e.target.matches('select')) { readRmFilters(); drawRmRows(); } });
  }
  $('#rmApply').onclick = () => { readRmFilters(); drawRmRows(); const n = rmFiltered().length; toast('Filters applied', `${n} Regional Manager${n === 1 ? '' : 's'} match.`, 'info', 2000); };
  $('#rmReset').onclick = () => { rmUI.f = { ...RMF_DEFAULT }; renderRmFilters(); drawRmRows(); };
  $('#rmFToggle').onclick = (e) => { const g = $('#rmFGrid'); g.classList.toggle('collapsed'); e.currentTarget.setAttribute('aria-expanded', !g.classList.contains('collapsed')); };
  $('#rmQ').addEventListener('keydown', (e) => { if (e.key === 'Enter') { readRmFilters(); drawRmRows(); } });
}
function readRmFilters() {
  const v = (id) => ($(id) ? $(id).value.trim() : '');
  rmUI.f = { q: v('#rmQ'), name: v('#rmFName'), id: v('#rmFId'), emp: v('#rmFEmp'), province: v('#rmFProv') || 'all', district: v('#rmFDist') || 'all', region: v('#rmFRegion') || 'all', status: v('#rmFStatus') || 'all', login: v('#rmFLogin') || 'all', dealers: v('#rmFDealers') || 'all', comp: v('#rmFComp') || 'all' };
}
function rmFiltered() {
  const f = rmUI.f; const S = rmUI.stats; const lc = (s) => String(s || '').toLowerCase();
  return DB.rms.filter((r) => {
    const u = Data.userOfRm(r.id); const s = S.get(r.id);
    if (f.q) { const hay = lc([r.id, r.name, r.empNo, r.email, r.mobile, r.whatsapp, r.region, r.province, r.districts.join(' '), u.username, r.designation].join(' ')); if (!lc(f.q).split(/\s+/).every((t) => hay.includes(t))) return false; }
    if (f.name && !lc(r.name).includes(lc(f.name))) return false;
    if (f.id && !lc(r.id).includes(lc(f.id))) return false;
    if (f.emp && !lc(r.empNo).includes(lc(f.emp))) return false;
    if (f.province !== 'all' && r.province !== f.province && !r.districts.some((d) => provinceOf(d) === f.province)) return false;
    if (f.district !== 'all' && !r.districts.includes(f.district)) return false;
    if (f.region !== 'all' && r.region !== f.region) return false;
    if (f.status !== 'all' && r.status !== f.status) return false;
    if (f.login !== 'all' && (f.login === 'on') !== !!u.loginEnabled) return false;
    if (f.dealers === '0' && s.dealers !== 0) return false;
    if (f.dealers === '1-2' && !(s.dealers >= 1 && s.dealers <= 2)) return false;
    if (f.dealers === '3+' && s.dealers < 3) return false;
    if (f.comp === '90' && !(s.comp != null && s.comp >= 90)) return false;
    if (f.comp === '70' && !(s.comp != null && s.comp >= 70 && s.comp < 90)) return false;
    if (f.comp === 'lt70' && !(s.comp != null && s.comp < 70)) return false;
    if (f.comp === 'na' && s.comp != null) return false;
    return true;
  });
}
function drawRmRows() {
  const rows = rmFiltered();
  rmUI.table.setRows(rows);
  $('#rmCount').innerHTML = `Showing <b>${rows.length}</b> of <b>${DB.rms.length}</b> Regional Managers · click a row to open the profile`;
  const f = rmUI.f; const labels = { q: 'Search', name: 'Name', id: 'RM ID', emp: 'EPF', province: 'Province', district: 'District', region: 'Region', status: 'Status', login: 'Login', dealers: 'Dealers', comp: 'Compliance' };
  const pretty = { on: 'Enabled', off: 'Disabled', active: 'Active', inactive: 'Inactive', 90: '≥ 90%', 70: '70–89%', lt70: '< 70%', na: 'No dealers', 0: 'None' };
  const chips = Object.keys(labels).filter((k) => f[k] && f[k] !== RMF_DEFAULT[k]).map((k) => `<button class="chip" data-rmchip="${k}" aria-label="Remove ${labels[k]} filter">${labels[k]}: ${esc(pretty[f[k]] || f[k])} ${ico('x', 'style="width:12px;height:12px"')}</button>`);
  $('#rmChips').innerHTML = chips.length ? `${ico('funnel', 'style="width:15px;height:15px"')}<span><b>${chips.length}</b> active filter${chips.length === 1 ? '' : 's'} · <b>${rows.length}</b> matching</span>${chips.join('')}` : `<span class="muted">No filters applied · ${rows.length} Regional Managers</span>`;
  icons($('#rmChips'));
}

/* ---- refresh everything on the RM page from the central store ---- */
function refreshRm() {
  rmUI.stats = allRmStats();
  const S = rmUI.stats; const all = DB.rms;
  const active = all.filter((r) => r.status === 'active'); const inactive = all.filter((r) => r.status !== 'active');
  const assigned = DB.dealers.filter((d) => d.active && Data.rm(d.rmId)).length;
  const vehicles = Data.vehiclesOf(DB.dealers.filter((d) => d.active).map((d) => d.id)).length;
  const comp = compliance(DB.dealers.filter((d) => d.active), Data.vehiclesOf(DB.dealers.map((d) => d.id)), todayISO());
  const orphRms = inactive.filter((r) => S.get(r.id).dealers > 0);
  $('#rmKpis').innerHTML = [
    kpi({ label: 'Total RMs', value: all.length, icon: 'users', color: '#6366F1', desc: `IDs issued up to ${rmIdOf(DB.meta.seq.rm)}`, glow: true, go: 'rmf:status=all' }),
    kpi({ label: 'Active RMs', value: active.length, icon: 'user-check', color: '#10B981', grad: 'var(--grad-northern)', desc: `${pct(active.length, all.length)}% of registered RMs`, bar: pct(active.length, all.length), go: 'rmf:status=active' }),
    kpi({ label: 'Inactive RMs', value: inactive.length, icon: 'user-x', color: '#EF4444', desc: orphRms.length ? `<b>${orphRms.length}</b> still hold dealers` : 'No dealers affected', go: 'rmf:status=inactive' }),
    kpi({ label: 'Assigned Dealers', value: assigned, icon: 'store', color: '#08663E', desc: `Across ${new Set(DB.dealers.map((d) => d.rmId)).size} RMs`, go: 'dealer-management' }),
    kpi({ label: 'Allocated Vehicles', value: vehicles, icon: 'car', color: '#14B8A6', desc: 'Under RM supervision', go: 'vehicle-allocation' }),
    kpi({ label: 'Reporting Compliance', value: comp.pct, suffix: '%', icon: 'clipboard-check', color: '#F59E0B', grad: 'var(--grad-sunset)', desc: `Cut-off ${hm12(Data.rules().leadCutoff)} · ${comp.leadOk + comp.verOk} of ${comp.expected} submissions today`, bar: comp.pct, glow: true }),
  ].join('');
  icons($('#rmKpis')); animateCounters($('#rmKpis')); bindKpiNav($('#rmKpis'));
  $('#rmAlert').innerHTML = orphRms.length ? `<div class="alert-box warn big">${ico('triangle-exclamation-point')}<div><b>Administrative attention required.</b> ${orphRms.length} inactive RM${orphRms.length === 1 ? '' : 's'} still ha${orphRms.length === 1 ? 's' : 've'} assigned dealers. Dealers are not transferred automatically — reassign them in RM Allocation or reactivate the RM.
      <ul>${orphRms.map((r) => `<li><b>${esc(r.name)}</b> (${r.id}): ${Data.dealersOfRm(r.id).map((d) => esc(d.name)).join(', ')} <button class="link-inline" data-rmact="profile" data-id="${r.id}">Open profile</button> · <button class="link-inline" data-rmact="reactivate" data-id="${r.id}">Reactivate</button></li>`).join('')}</ul></div>
      <button class="btn sm" data-go="rm-allocation">${ico('network')}Go to RM Allocation</button></div>` : '';
  icons($('#rmAlert'));
  renderRmFilters(); drawRmRows();
  Charts.destroyAll();
  const ordered = [...all].sort((a, b) => a.seq - b.seq);
  const names = ordered.map((r) => `${r.name}${r.status !== 'active' ? ' (inactive)' : ''}`);
  const colorOf = (c) => (ordered[c.dataIndex] ? (ordered[c.dataIndex].status === 'active' ? ordered[c.dataIndex].color : '#94A3B8') : '#10B981');
  Charts.make('cRmLeads', { type: 'bar', data: { labels: names, datasets: [{ label: 'Leads (30 days)', data: ordered.map((r) => S.get(r.id).total30), backgroundColor: colorOf, borderRadius: 8, borderSkipped: false, maxBarThickness: 24 }] },
    options: baseOpts({ indexAxis: 'y', scales: axes({ horizontal: true }), plugins: { tooltip: { callbacks: { afterLabel: (c) => { const s = S.get(ordered[c.dataIndex].id); return `${s.dealers} dealer(s) · ${s.avgDaily.toFixed(1)} leads/day`; } } } } }) });
  const colBar = (id, label, key) => Charts.make(id, { type: 'bar', data: { labels: ordered.map((r) => r.id), datasets: [{ label, data: ordered.map((r) => S.get(r.id)[key]), backgroundColor: colorOf, borderRadius: 8, borderSkipped: false, maxBarThickness: 46 }] },
    options: baseOpts({ scales: axes({}), plugins: { tooltip: { callbacks: { title: (it) => `${ordered[it[0].dataIndex].name} (${ordered[it[0].dataIndex].id})` } } } }) });
  colBar('cRmDealers', 'Dealers', 'dealers'); colBar('cRmVehicles', 'Vehicles', 'vehicles');
  $('#rmComp').innerHTML = ordered.map((r) => { const c = S.get(r.id).comp; return `<div class="prog-row"><div class="top"><span>${esc(r.name)} <span class="muted mono" style="font-size:11px">${r.id}</span>${r.status !== 'active' ? ' <span class="badge b-mismatch plain" style="height:20px">Inactive</span>' : ''}</span><b>${c == null ? '<span class="muted" style="font-weight:500">No dealers</span>' : `${c}%`}</b></div><div class="prog" role="progressbar" aria-valuenow="${c || 0}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(r.name)} compliance"><i style="width:${c || 0}%;background:linear-gradient(90deg, ${r.color}, ${r.color}AA)"></i></div></div>`; }).join('');
  drawLeaderboardRm();
  rmUI.logTable.setRows(DB.activity);
  renderNav(); updateBell();
}
function drawLeaderboardRm() {
  const S = rmUI.stats; const k = rmUI.lb;
  const val = (r) => { const s = S.get(r.id); return k === 'comp' ? (s.comp == null ? -1 : s.comp) : s[k]; };
  const rows = [...DB.rms].sort((a, b) => val(b) - val(a) || a.seq - b.seq);
  const th = (key, l) => `<th scope="col" class="${k === key ? 'sorted' : ''}"><span class="th">${l}</span></th>`;
  $('#rmLb').innerHTML = `<thead><tr><th scope="col"><span class="th">Rank</span></th><th scope="col"><span class="th">Regional Manager</span></th>${th('dealers', 'Assigned Dealers')}<th scope="col"><span class="th">Allocated Vehicles</span></th>${th('yLeads', "Today's Leads")}${th('mtd', 'MTD Leads')}${th('avgActive', 'Avg Leads / Active Dealer / Day')}${th('comp', 'Reporting Compliance')}</tr></thead>
    <tbody>${rows.map((r, i) => { const s = S.get(r.id); return `<tr class="${r.status !== 'active' ? 'dim' : ''}"><td><span class="lb-rank sm r${i + 1}">${i + 1}</span></td><td><div style="display:flex;gap:10px;align-items:center">${rmAvatar(r, 'sm')}<div class="cell-main"><b>${esc(r.name)}</b><small>${r.id}${r.status !== 'active' ? ' · inactive' : ''}</small></div></div></td><td class="num">${s.dealers}</td><td class="num">${s.vehicles}</td><td class="num">${s.yLeads}</td><td class="num"><b>${fmt(s.mtd)}</b></td><td class="num"><b>${s.avgActive.toFixed(2)}</b></td><td>${s.comp == null ? '<span class="muted">No dealers</span>' : `<div class="mini-prog"><div class="prog"><i style="width:${s.comp}%;background:var(--grad-accent)"></i></div><b class="num">${s.comp}%</b></div>`}</td></tr>`; }).join('')}</tbody>`;
}

/* ===================== ADD / EDIT DRAWER ===================== */
function rmFormHTML(r, u, nextId) {
  const v = (k, d = '') => esc(r ? (r[k] ?? d) : d);
  const regions = [...new Set(['Western Region', 'Central Region', 'Southern Region', 'Northern & Eastern Region', 'North Western Region', 'Sabaragamuwa Region', 'Uva Region', 'North Central Region', ...DB.rms.map((x) => x.region).filter(Boolean)])];
  const field = (key, label, input, { req = false, span = false, hint = '' } = {}) => `<div class="control ${span ? 'span-2' : ''}" data-field="${key}"><label>${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>${input}${hint ? `<div class="hint">${hint}</div>` : ''}<div class="field-err" role="alert"></div></div>`;
  return `<form id="rmForm" novalidate>
    <fieldset class="form-sec"><legend>${ico('user-round')}Personal Information</legend><div class="form-grid">
      ${field('id', 'RM ID', `<input class="text-input mono" value="${r ? r.id : nextId}" readonly aria-readonly="true" />`, { hint: r ? 'Permanent — never changes or gets reused.' : 'Generated automatically when saved.' })}
      ${field('empNo', 'Employee Number / EPF', `<input class="text-input" id="fEmp" value="${v('empNo')}" placeholder="e.g. EPF-11020" autocomplete="off" required />`, { req: true })}
      ${field('name', 'Full Name', `<input class="text-input" id="fName" value="${v('name')}" placeholder="e.g. Ishara Gunawardena" autocomplete="off" required />`, { req: true, span: true })}
      ${field('designation', 'Designation', `<input class="text-input" id="fDesig" value="${v('designation', 'Regional Manager')}" />`)}
      ${field('joined', 'Date Joined', `<input class="text-input" type="date" id="fJoined" value="${v('joined')}" max="${todayISO()}" />`)}
      ${field('mobile', 'Mobile Number', `<input class="text-input" id="fMobile" type="tel" inputmode="tel" value="${v('mobile')}" placeholder="077 123 4567" required />`, { req: true, hint: 'Sri Lankan mobile, e.g. 077 123 4567 or +94 77 123 4567' })}
      ${field('whatsapp', 'WhatsApp Number', `<input class="text-input" id="fWa" type="tel" inputmode="tel" value="${v('whatsapp')}" placeholder="Optional" />`, { hint: '<button type="button" class="link-inline" id="fWaSame">Same as mobile</button>' })}
      ${field('email', 'Official Email Address', `<input class="text-input" id="fEmail" type="email" value="${v('email')}" placeholder="name@company.lk" required />`, { req: true, span: true })}
      ${field('photo', 'Profile Photograph', `<div class="photo-row"><div id="fPhotoPrev">${r && r.photo ? `<div class="avatar rm lg"><img src="${esc(r.photo)}" alt="" /></div>` : `<div class="avatar rm lg">${r ? esc(initials(r.name)) : ico('camera')}</div>`}</div>
        <div style="display:grid;gap:6px"><label class="btn sm" style="cursor:pointer">${ico('upload')}Upload photo<input type="file" id="fPhoto" accept="image/png,image/jpeg,image/webp" class="sr-only" /></label><button type="button" class="btn ghost sm" id="fPhotoDel">${ico('trash')}Remove</button></div></div>`, { span: true, hint: 'Optional. Resized to 160 × 160 px.' })}
    </div></fieldset>
    <fieldset class="form-sec"><legend>${ico('map')}Regional Information</legend><div class="form-grid">
      ${field('province', 'Assigned Province', `<select class="select" id="fProv"><option value="">Select province…</option>${PROVINCES.map((p) => `<option ${r && r.province === p ? 'selected' : ''}>${p}</option>`).join('')}</select>`)}
      ${field('region', 'Region Name', `<input class="text-input" id="fRegion" list="regionList" value="${v('region')}" placeholder="e.g. Western Region" /><datalist id="regionList">${regions.map((x) => `<option value="${esc(x)}">`).join('')}</datalist>`)}
      ${field('districts', 'Assigned Districts', `<div class="ms" id="ms"><div class="ms-chips" id="msChips"></div>
          <label class="tsearch ms-search">${ico('search')}<span class="sr-only">Search districts</span><input type="search" id="msSearch" placeholder="Search 25 districts…" autocomplete="off" /></label>
          <div class="ms-list" id="msList">${PROVINCES.map((p) => `<div class="ms-group" data-prov="${p}"><label class="ms-ghead"><input type="checkbox" data-prov-all="${p}" /> ${p} Province <small>${SL_GEO[p].length}</small></label><div class="ms-opts">${SL_GEO[p].map((d) => `<label class="ms-opt" data-d="${d}"><input type="checkbox" value="${d}" /> ${d}</label>`).join('')}</div></div>`).join('')}</div></div>`,
      { span: true, hint: 'Select any combination — an RM may cover districts across provinces.' })}
      ${field('reportingManager', 'Reporting Manager', `<input class="text-input" id="fReport" list="reportList" value="${v('reportingManager', r ? '' : 'Head of Dealer Network')}" placeholder="Optional" /><datalist id="reportList"><option value="Head of Dealer Network"><option value="General Manager – Sales"></datalist>`, { span: true })}
    </div></fieldset>
    <fieldset class="form-sec"><legend>${ico('key-round')}Account Information</legend><div class="form-grid">
      ${field('username', 'Username', `<input class="text-input mono" id="fUser" value="${u ? esc(u.username) : ''}" placeholder="e.g. rm.ishara" autocomplete="off" autocapitalize="off" spellcheck="false" required />`, { req: true, hint: 'Lowercase letters, numbers, dots, hyphens or underscores.' })}
      ${field('role', 'User Role', `<input class="text-input" value="Regional Manager (RM)" readonly aria-readonly="true" />`, { hint: 'Set automatically.' })}
      ${field('status', 'Account Status', `<div class="seg wide" role="radiogroup" aria-label="Account status"><label><input type="radio" name="fStatus" value="active" ${!r || r.status === 'active' ? 'checked' : ''} /> Active</label><label><input type="radio" name="fStatus" value="inactive" ${r && r.status !== 'active' ? 'checked' : ''} /> Inactive</label></div>`)}
      ${field('login', 'Login Access', `<div class="seg wide" role="radiogroup" aria-label="Login access"><label><input type="radio" name="fLogin" value="on" ${!u || u.loginEnabled ? 'checked' : ''} /> Enabled</label><label><input type="radio" name="fLogin" value="off" ${u && !u.loginEnabled ? 'checked' : ''} /> Disabled</label></div>`)}
      ${field('remarks', 'Remarks', `<textarea class="text-input" id="fRemarks" rows="2" maxlength="300" placeholder="Optional">${v('remarks')}</textarea>`, { span: true })}
      <div class="alert-box info span-2">${ico('shield-check')}<div><b>Sign-in.</b> This RM signs in with their username. No passwords or credentials are stored in this record or in exports.</div></div>
    </div></fieldset>
  </form>`;
}
function openRmForm(editId = null) {
  const r = editId ? Data.rm(editId) : null; const u = editId ? Data.userOfRm(editId) : null;
  let photo = r ? r.photo : ''; let dirty = false; let selected = new Set(r ? r.districts : []);
  const foot = `<button class="btn" data-dclose>Cancel</button>${r ? '' : `<button class="btn" id="fSaveAnother">${ico('copy-plus')}Save & Add Another</button>`}<button class="btn primary" id="fSave">${ico('check')}${r ? 'Save Changes' : 'Save Regional Manager'}</button>`;
  const d = openDrawer({
    title: r ? `Edit ${r.name}` : 'Add New Regional Manager', sub: r ? `${r.id} · changes are recorded in the activity log` : 'Fields marked * are required', icon: r ? 'user-pen' : 'user-plus',
    body: rmFormHTML(r, u, Data.nextRmId()), foot,
    beforeClose: async () => !dirty || confirmDialog({ title: 'Discard changes?', message: 'You have unsaved changes in this form.', confirmText: 'Discard', tone: 'danger', icon: 'trash' }),
    onMount(el, close) {
      const form = $('#rmForm', el);
      form.addEventListener('input', (e) => { dirty = true; const c = e.target.closest('[data-field]'); if (c) { c.classList.remove('has-err'); $('.field-err', c).textContent = ''; } });
      form.addEventListener('submit', (e) => e.preventDefault());
      /* districts multi-select */
      const syncMs = () => {
        $('#msChips', el).innerHTML = selected.size ? [...selected].sort((a, b) => DISTRICTS.indexOf(a) - DISTRICTS.indexOf(b)).map((x) => `<button type="button" class="chip" data-rmd="${x}" aria-label="Remove ${x}">${esc(x)} ${ico('x', 'style="width:12px;height:12px"')}</button>`).join('') : '<span class="muted" style="font-size:12.5px">No districts selected</span>';
        $$('#msList input[type=checkbox][value]', el).forEach((cb) => { cb.checked = selected.has(cb.value); });
        PROVINCES.forEach((p) => { const cb = $(`[data-prov-all="${p}"]`, el); const n = SL_GEO[p].filter((x) => selected.has(x)).length; cb.checked = n === SL_GEO[p].length; cb.indeterminate = n > 0 && n < SL_GEO[p].length; });
        icons($('#msChips', el));
      };
      $('#msList', el).addEventListener('change', (e) => {
        const cb = e.target; dirty = true;
        if (cb.dataset.provAll) SL_GEO[cb.dataset.provAll].forEach((x) => (cb.checked ? selected.add(x) : selected.delete(x)));
        else if (cb.value) (cb.checked ? selected.add(cb.value) : selected.delete(cb.value));
        const c = $('[data-field="districts"]', el); c.classList.remove('has-err'); syncMs();
      });
      $('#msChips', el).addEventListener('click', (e) => { const b = e.target.closest('[data-rmd]'); if (b) { selected.delete(b.dataset.rmd); dirty = true; syncMs(); } });
      $('#msSearch', el).addEventListener('input', (e) => {
        const q = e.target.value.trim().toLowerCase();
        $$('.ms-group', el).forEach((g) => { let any = false; $$('.ms-opt', g).forEach((o) => { const hit = !q || o.dataset.d.toLowerCase().includes(q) || g.dataset.prov.toLowerCase().includes(q); o.classList.toggle('hidden', !hit); any = any || hit; }); g.classList.toggle('hidden', !any); });
      });
      $('#fProv', el).addEventListener('change', (e) => {
        const p = e.target.value; if (!p) return;
        const g = $(`.ms-group[data-prov="${p}"]`, el); $$('.ms-group', el).forEach((x) => x.classList.toggle('hl', x === g));
        g.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' });
        if (!$('#fRegion', el).value) $('#fRegion', el).value = `${p} Region`;
        if (!selected.size) { SL_GEO[p].forEach((x) => selected.add(x)); syncMs(); }
      });
      syncMs();
      /* helpers */
      $('#fWaSame', el).onclick = () => { $('#fWa', el).value = $('#fMobile', el).value; dirty = true; };
      $('#fName', el).addEventListener('blur', () => {
        const un = $('#fUser', el); if (un.value || !$('#fName', el).value.trim()) return;
        const base = `rm.${$('#fName', el).value.trim().split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '')}`; let cand = base; let i = 2;
        while (DB.users.some((x) => x.username === cand)) cand = `${base}${i++}`;
        un.value = cand;
      });
      $('#fPhoto', el).addEventListener('change', async (e) => {
        const file = e.target.files[0]; if (!file) return;
        try { photo = await readPhoto(file); dirty = true; $('#fPhotoPrev', el).innerHTML = `<div class="avatar rm lg"><img src="${photo}" alt="" /></div>`; }
        catch (err) { const c = $('[data-field="photo"]', el); c.classList.add('has-err'); $('.field-err', c).textContent = err.message; }
        e.target.value = '';
      });
      $('#fPhotoDel', el).onclick = () => { photo = ''; dirty = true; $('#fPhotoPrev', el).innerHTML = `<div class="avatar rm lg">${ico('camera')}</div>`; icons($('#fPhotoPrev', el)); };
      const collect = () => ({
        name: $('#fName', el).value, empNo: $('#fEmp', el).value, designation: $('#fDesig', el).value, mobile: $('#fMobile', el).value, whatsapp: $('#fWa', el).value,
        email: $('#fEmail', el).value, joined: $('#fJoined', el).value, photo, province: $('#fProv', el).value, districts: [...selected], region: $('#fRegion', el).value,
        reportingManager: $('#fReport', el).value, username: $('#fUser', el).value, status: $('input[name=fStatus]:checked', el).value, loginEnabled: $('input[name=fLogin]:checked', el).value === 'on', remarks: $('#fRemarks', el).value,
      });
      const showErrors = (errors) => {
        $$('[data-field]', el).forEach((c) => { c.classList.remove('has-err'); $('.field-err', c).textContent = ''; });
        const keys = Object.keys(errors);
        keys.forEach((k) => { const c = $(`[data-field="${k}"]`, el); if (c) { c.classList.add('has-err'); $('.field-err', c).textContent = errors[k]; } });
        const first = keys.length && $(`[data-field="${keys[0]}"]`, el);
        if (first) { first.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); const inp = $('input:not([readonly]), select, textarea', first); if (inp) inp.focus({ preventScroll: true }); }
        toast('Please check the form', `${keys.length} field${keys.length === 1 ? ' needs' : 's need'} attention.`, 'error');
      };
      const save = async (another) => {
        const p = collect();
        if (r) {
          const pre = Data.validateRM(Data.clean(p), r.id);
          if (Object.keys(pre).length) { showErrors(pre); return; }
          const newStatus = p.status;
          if (newStatus !== r.status) {
            const ds = Data.dealersOfRm(r.id); const deact = newStatus === 'inactive';
            const ok = await confirmDialog({ title: deact ? `Deactivate ${r.name}?` : `Activate ${r.name}?`, message: deact ? `${r.id} will be blocked from signing in.${ds.length ? ` ${ds.length} dealer(s) stay assigned and will be flagged for reassignment.` : ''} History is kept.` : `${r.id} regains access to currently assigned dealers.`, confirmText: deact ? 'Save & deactivate' : 'Save & activate', tone: deact ? 'danger' : 'primary', icon: deact ? 'user-x' : 'user-check' });
            if (!ok) return;
          }
          const res = Data.updateRM(r.id, p);
          if (res.errors) { showErrors(res.errors); return; }
          dirty = false; close(true);
          toast(res.changed ? 'Regional Manager updated' : 'No changes to save', res.changed ? `${r.name} (${r.id}) · ${res.changed} change${res.changed === 1 ? '' : 's'} recorded.` : 'Nothing was modified.', res.changed ? 'success' : 'info');
          if (newStatus === 'inactive' && Data.dealersOfRm(r.id).length) toast('Dealers need reassignment', `${Data.dealersOfRm(r.id).length} dealer(s) remain under an inactive RM.`, 'warning', 6000);
        } else {
          const res = Data.createRM(p);
          if (res.errors) { showErrors(res.errors); return; }
          toast('Regional Manager registered', `${res.rm.name} saved as ${res.rm.id}. Username: ${Data.userOfRm(res.rm.id).username}`);
          dirty = false;
          if (another) {
            close(true); setTimeout(() => openRmForm(), 300);
          } else close(true);
        }
        refreshCurrent();
      };
      $('#fSave', el).onclick = () => save(false);
      const sa = $('#fSaveAnother', el); if (sa) sa.onclick = () => save(true);
    },
  });
  return d;
}
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { reject(new Error('Please choose a PNG, JPEG or WebP image.')); return; }
    if (file.size > 8 * 1024 * 1024) { reject(new Error('Image is larger than 8 MB.')); return; }
    const fr = new FileReader();
    fr.onload = () => { const img = new Image(); img.onload = () => { const s = 160; const c = document.createElement('canvas'); c.width = s; c.height = s; const ctx = c.getContext('2d'); const m = Math.min(img.width, img.height); ctx.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, s, s); resolve(c.toDataURL('image/jpeg', 0.85)); }; img.onerror = () => reject(new Error('Could not read this image.')); img.src = fr.result; };
    fr.onerror = () => reject(new Error('Could not read this file.'));
    fr.readAsDataURL(file);
  });
}

/* ===================== RM PROFILE PAGE ===================== */
const PROFILE_TABS = [['overview', 'Overview', 'id-card'], ['dealers', 'Assigned Dealers', 'store'], ['vehicles', 'Allocated Vehicles', 'car'], ['leads', 'Lead Performance', 'trending-up'], ['verifications', 'Verification History', 'scan-line'], ['activity', 'Activity Log', 'rotate-ccw-clock']];
function renderRmProfile(page) {
  const id = state.profileRmId || sessionStore.get('bdcc.profileRm'); const r = id ? Data.rm(id) : null;
  if (!r) { page.innerHTML = `<div class="card">${emptyState('user-search', 'Regional Manager not found', 'Choose a Regional Manager from the master list.', `<button class="btn primary" data-go="rm-management">${ico('users')}All Regional Managers</button>`)}</div>`; icons(page); return; }
  state.profileRmId = r.id;
  const u = Data.userOfRm(r.id); const s = rmStats(r); const ds = s.view.dealers; const m = s.m;
  const tab = PROFILE_TABS.some(([k]) => k === state.profileTab) ? state.profileTab : 'overview';
  page.innerHTML = `
    <a class="back-link" href="#rm-management">${ico('arrow-left')}All Regional Managers</a>
    <section class="rm-banner ${r.status !== 'active' ? 'inactive' : ''}">
      <div class="rm-banner-main">${rmAvatar(r, 'xl')}
        <div style="min-width:0">
          <div class="rm-badges"><span class="id-chip mono">${r.id}</span>${rmStatusBadge(r)}${loginBadge(u)}</div>
          <h2>${esc(r.name)}</h2>
          <p class="rm-sub">${esc(r.designation)} · ${esc(r.region || 'No region set')}${r.province ? ` · ${esc(r.province)} Province` : ''}</p>
          <div class="rm-contacts">${r.mobile ? `<span>${ico('phone')}${esc(r.mobile)}</span>` : ''}${r.whatsapp ? `<span>${ico('message-circle')}${esc(r.whatsapp)}</span>` : ''}${r.email ? `<span>${ico('mail')}${esc(r.email)}</span>` : ''}${r.empNo ? `<span>${ico('badge-check')}${esc(r.empNo)}</span>` : ''}${rmIncomplete(r) ? `<span class="dchip">${ico('pencil')}Profile details to be completed</span>` : ''}</div>
          <div class="rm-districts">${(r.districts.length ? r.districts : Data.rmCoverage(r.id).districts).map((x) => `<span class="dchip">${ico('map-pin')}${esc(x)}</span>`).join('') || '<span class="dchip">No districts assigned</span>'}</div>
        </div></div>
      <div class="rm-banner-actions">
        <button class="btn" data-pa="edit">${ico('pencil')}Edit Information</button>
        <button class="btn" data-pa="preview">${ico('monitor-play')}Preview RM Dashboard</button>
        <button class="btn" data-pa="more" aria-haspopup="menu" aria-label="More actions">${ico('ellipsis')}More</button>
      </div>
    </section>
    ${r.status !== 'active' && ds.length ? `<div class="alert-box warn big">${ico('triangle-exclamation-point')}<div><b>This RM is inactive but still has ${ds.length} assigned dealer${ds.length === 1 ? '' : 's'}</b> (${ds.map((d) => esc(d.name)).join(', ')}). They are flagged for administrative attention until reassigned in RM Allocation.</div><button class="btn sm" data-go="rm-allocation">${ico('network')}RM Allocation</button></div>` : ''}
    <div class="kpi-grid k3 rm-kpis">
      ${kpi({ label: 'Total Assigned Dealers', value: s.dealers, icon: 'store', color: '#08663E', grad: 'var(--grad-northern)', desc: ds.map((d) => d.district).filter((v, i, a) => a.indexOf(v) === i).join(' · ') || 'No dealers yet' })}
      ${kpi({ label: 'Total Allocated Vehicles', value: s.vehicles, icon: 'car', color: '#14B8A6', desc: 'Kaiyi E04 (E-Vibe)' })}
      ${kpi({ label: 'Available Today', value: s.verified, icon: 'circle-check-big', color: '#10B981', bar: pct(s.verified, s.vehicles), desc: `${pct(s.verified, s.vehicles)}% of allocated` })}
      ${kpi({ label: 'Pending Verifications', value: s.pending, icon: 'hourglass', color: '#F59E0B', desc: s.pending ? 'Awaiting confirmation' : 'All confirmed' })}
      ${kpi({ label: 'Not Available Today', value: s.unavailable, icon: 'circle-x', color: '#EF4444', desc: 'Marked “No, not available”' })}
      ${kpi({ label: "Today's Leads", value: s.yLeads, icon: 'target', color: '#F0440A', grad: 'var(--grad-sunset)', desc: `${m.submittedY}/${s.dealers} dealers reported`, glow: true })}
      ${kpi({ label: 'Month-to-Date Leads', value: s.mtd, icon: 'trending-up', color: '#F59E0B', grad: 'var(--grad-sunset)', desc: m.mtd.target ? `${pct(s.mtd, m.mtd.target)}% of ${fmt(m.mtd.target)} target` : 'No target', bar: m.mtd.target ? pct(s.mtd, m.mtd.target) : null })}
      ${kpi({ label: 'Reporting Compliance', value: s.comp == null ? 0 : s.comp, suffix: s.comp == null ? '' : '%', icon: 'clipboard-check', color: '#10B981', grad: 'var(--grad-northern)', bar: s.comp, desc: s.comp == null ? 'No dealers to report' : `${m.comp.leadOk + m.comp.verOk} of ${m.comp.expected} today` })}
      ${kpi({ label: 'Average Daily Leads', value: s.avgDaily, decimals: 1, suffix: '/day', icon: 'gauge', color: '#6366F1', desc: `Last 30 days · ${fmt(s.total30)} leads` })}
    </div>
    <div class="tabs" role="tablist" aria-label="RM profile sections">${PROFILE_TABS.map(([k, l, i]) => `<button role="tab" id="tab-${k}" aria-selected="${k === tab}" aria-controls="rmTabPanel" tabindex="${k === tab ? 0 : -1}" class="${k === tab ? 'on' : ''}" data-tab="${k}">${ico(i)}${l}</button>`).join('')}</div>
    <section class="tab-panel" id="rmTabPanel" role="tabpanel" aria-labelledby="tab-${tab}"></section>`;
  icons(page); animateCounters(page);
  page.addEventListener('click', (e) => {
    const t = e.target.closest('[data-tab]'); if (t) { showProfileTab(r, t.dataset.tab); return; }
    const a = e.target.closest('[data-pa]'); if (!a) return;
    if (a.dataset.pa === 'edit') openRmForm(r.id);
    if (a.dataset.pa === 'preview') enterPreview(r.id);
    if (a.dataset.pa === 'more') openMenu(a, rmMenuItems(Data.rm(r.id)).filter((x) => !['View Profile', 'Edit Information', 'Preview RM Dashboard'].includes(x.label)));
  });
  $('.tabs', page).addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(e.key)) return; e.preventDefault();
    const bs = $$('[data-tab]', page); const i = bs.indexOf(document.activeElement);
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? bs.length - 1 : (i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length;
    bs[n].focus(); showProfileTab(r, bs[n].dataset.tab);
  });
  showProfileTab(r, tab);
}
function showProfileTab(r, tab) {
  state.profileTab = tab;
  $$('[data-tab]').forEach((b) => { const on = b.dataset.tab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  const panel = $('#rmTabPanel'); panel.setAttribute('aria-labelledby', `tab-${tab}`);
  panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter');
  Charts.destroyAll();
  const u = Data.userOfRm(r.id); const t = todayISO(); const y = addDays(t, -1);
  const dealers = Data.dealersOfRm(r.id); const vehicles = Data.vehiclesOf(dealers.map((d) => d.id));
  const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  if (tab === 'overview') {
    panel.innerHTML = `<div class="grid g-3" style="margin:0">
      ${card('Personal Information', '', kv([['RM ID', `<span class="mono">${r.id}</span>`], ['Full name', esc(r.name)], ['Employee / EPF', `<span class="mono">${esc(r.empNo)}</span>`], ['Designation', esc(r.designation)], ['Mobile', esc(r.mobile)], ['WhatsApp', esc(r.whatsapp || '—')], ['Official email', esc(r.email)], ['Date joined', r.joined ? fmtDate(r.joined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—']]))}
      ${card('Regional Information', '', kv([['Assigned province', esc(r.province || '—')], ['Region', esc(r.region || '—')], ['Assigned districts', r.districts.length ? r.districts.map((x) => `<span class="chip xs">${esc(x)}</span>`).join(' ') : '—'], ['Reporting manager', esc(r.reportingManager || '—')], ['Dealers assigned', `${dealers.length}${dealers.length ? ` · ${dealers.map((d) => esc(d.name)).join(', ')}` : ''}`]]))}
      ${card('Account Details', '', kv([['Username', `<span class="mono">${esc(u.username)}</span>`], ['User role', 'Regional Manager (RM)'], ['Account status', rmStatusBadge(r)], ['Login access', loginBadge(u)], ['Last login', u.lastLogin ? fmtStamp(u.lastLogin) : 'Never'], ['Created', `${colomboDate(r.createdAt)}`], ['Last updated', `${colomboDate(r.updatedAt)} ${colomboTime(r.updatedAt)}`], ['Remarks', esc(r.remarks || '—')]]) + `<div class="alert-box info" style="margin-top:14px">${ico('shield-check')}<div>No password is stored in this record. Sign-in access is managed by the system administrator.</div></div>`)}
    </div>`;
  } else if (tab === 'dealers') {
    panel.innerHTML = `<section class="card"><div class="card-head"><div><h3>Assigned Dealers</h3><p>Current assignments · effective-dated for future transfers</p></div></div><div id="pDealers"></div></section>`;
    if (!dealers.length) $('#pDealers').innerHTML = `<div class="card-body">${emptyCar('No dealers assigned yet', 'Dealer assignment will be managed in the RM Allocation module.', `<button class="btn" data-go="rm-allocation">${ico('network')}RM Allocation</button>`)}</div>`;
    else DataTable('pDealers', { columns: [
      { key: 'name', label: 'Dealer', value: (d) => d.name, render: (d) => `<div class="cell-main"><b>${esc(d.name)}</b><small>${esc(d.code)}</small></div>` },
      { key: 'loc', label: 'Location', value: (d) => d.location }, { key: 'dist', label: 'District', value: (d) => d.district },
      { key: 'since', label: 'Assigned Since', value: (d) => (Data.assignmentOf(d.id) || {}).from || '', render: (d) => { const a = Data.assignmentOf(d.id); return a ? fmtDate(a.from, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'; } },
      { key: 'today', label: 'Today', value: (d) => { const v = Data.vehiclesOf([d.id])[0]; return v ? Data.status(v.id, t) : ''; }, render: (d) => { const v = Data.vehiclesOf([d.id])[0]; return v ? statusBadge(Data.status(v.id, t)) : '—'; } },
      { key: 'y', label: "Today's Leads", value: (d) => { const l = Data.lead(d.id, t); return l.submitted ? l.count : -1; }, render: (d) => leadCell(Data.lead(d.id, t)) },
      { key: 't30', label: '30-day Leads', value: (d) => dealerTotal(d, resolveRange(defaultFilters())), render: (d) => `<b class="num">${dealerTotal(d, resolveRange(defaultFilters()))}</b>` },
    ], rows: dealers, pageSize: 8, exportName: `${r.id}-dealers`, striped: true });
  } else if (tab === 'vehicles') {
    panel.innerHTML = `<section class="card"><div class="card-head"><div><h3>Allocated Vehicles</h3><p>Vehicles at ${esc(r.name)}’s assigned dealers</p></div></div><div id="pVeh"></div></section>`;
    if (!vehicles.length) $('#pVeh').innerHTML = `<div class="card-body">${emptyState('car', 'No vehicles allocated', 'Vehicles appear here once their dealers are assigned to this RM.')}</div>`;
    else DataTable('pVeh', { columns: [
      { key: 'id', label: 'Vehicle', value: (v) => v.id, render: (v) => `<div class="cell-main"><b>${esc(Data.model(v.modelId).name)}</b><small>${esc(v.chassis)}</small></div>` },
      { key: 'colour', label: 'Colour', value: (v) => colourInfo(v.colourId).name, render: (v) => colourChip(v.colourId) },
      { key: 'ch', label: 'Allocated Chassis', value: (v) => v.chassis, render: (v) => `<span class="chassis">${esc(v.chassis)}</span>` },
      { key: 'dealer', label: 'Dealer', value: (v) => Data.dealer(v.dealerId).name },
      { key: 'on', label: 'Allocated On', value: (v) => v.allocatedOn, render: (v) => fmtDate(v.allocatedOn, { day: 'numeric', month: 'short', year: 'numeric' }) },
      { key: 'st', label: 'Today', value: (v) => Data.status(v.id, t), render: (v) => statusBadge(Data.status(v.id, t)) },
      { key: 'av', label: 'Availability', value: (v) => availabilityOf(Data.status(v.id, t)), render: (v) => availBadge(availabilityOf(Data.status(v.id, t))) },
    ], rows: vehicles, pageSize: 8, exportName: `${r.id}-vehicles`, striped: true });
  } else if (tab === 'leads') {
    const days = resolveRange(defaultFilters());
    panel.innerHTML = `<div class="grid g-21" style="margin:0">
      ${card('Daily Leads · last 30 days', `${esc(r.name)}’s assigned dealers`, dealers.length ? '<div class="chart-box"><canvas id="cPLeads" role="img" aria-label="RM daily leads chart"></canvas></div><div class="chart-legend"><span><i style="background:#10B981"></i>Daily leads</span><span><i style="background:#F0440A"></i>7-day average</span></div>' : emptyState('trending-up', 'No lead history', 'This RM has no assigned dealers yet.'))}
      ${card('By Dealer', 'Last 30 days', `<div class="leaderboard" id="pLb"></div>`)}</div>`;
    if (dealers.length) {
      const data = leadSeries(dealers, days);
      Charts.make('cPLeads', { type: 'line', data: { labels: days.map((d) => fmtDate(d)), datasets: [{ label: 'Daily leads', data, borderColor: '#10B981', backgroundColor: vGradient('#10B981', 0.35, 0), fill: true, tension: 0.4, borderWidth: 2.5, pointRadius: 0, pointHoverRadius: 5 }, { label: '7-day average', data: movingAvg(data), borderColor: '#F0440A', borderDash: [6, 5], borderWidth: 2, pointRadius: 0, tension: 0.4 }] }, options: baseOpts({ scales: axes({ yTitle: 'Leads' }) }) });
      drawLeaderboard('#pLb', { dealers, days }, 10);
    } else $('#pLb').innerHTML = emptyState('trophy', 'Nothing to rank', 'No dealers assigned.');
  } else if (tab === 'verifications') {
    const rows = []; dateRange(addDays(t, -13), t).forEach((day) => vehicles.forEach((v) => { const rec = Data.verification(v.id, day); rows.push({ day, v, rec, s: rec ? rec.status : 'pending' }); }));
    panel.innerHTML = `<section class="card"><div class="card-head"><div><h3>Verification History</h3><p>Chassis and availability checks · last 14 days</p></div></div><div id="pVer"></div></section>`;
    if (!rows.length) $('#pVer').innerHTML = `<div class="card-body">${emptyState('scan-line', 'No verification history', 'This RM has no allocated vehicles.')}</div>`;
    else DataTable('pVer', { columns: [
      { key: 'day', label: 'Date', value: (x) => x.day, render: (x) => fmtDate(x.day, { weekday: 'short', day: 'numeric', month: 'short' }) },
      { key: 'v', label: 'Vehicle', value: (x) => x.v.id }, { key: 'd', label: 'Dealer', value: (x) => Data.dealer(x.v.dealerId).name },
      { key: 's', label: 'Status', value: (x) => STATUS[x.s].label, render: (x) => statusBadge(x.s) },
      { key: 'n', label: 'RM Notes', value: (x) => (x.rec && x.rec.note) || '', render: (x) => noteCell(x.rec) },
      { key: 'at', label: 'Checked At', value: (x) => (x.rec && x.rec.at) || '', render: (x) => checkedCell(x.rec) },
    ], rows, pageSize: 10, defaultSort: 'day', defaultDir: -1, exportName: `${r.id}-verifications`, striped: true });
  } else if (tab === 'activity') {
    panel.innerHTML = `<section class="card"><div class="card-head"><div><h3>Activity Log</h3><p>Account updates, profile changes, sign-ins and administrative changes</p></div></div><div id="pAct"></div></section>`;
    DataTable('pAct', { columns: logColumns(false), rows: DB.activity.filter((a) => a.rmId === r.id), pageSize: 10, defaultSort: 'id', defaultDir: -1, striped: true, compact: true, emptyTitle: 'No activity yet', emptyText: 'Changes to this RM will be recorded here.' });
  }
  icons(panel); animateCounters(panel);
}

/* ===================== EXCEL / CSV HELPERS (SheetJS) ===================== */
const hasXLSX = () => !!(window.XLSX && window.XLSX.utils);
function xlsxBytes(sheets) {
  const X = window.XLSX; const wb = X.utils.book_new();
  sheets.forEach((s) => {
    const ws = X.utils.aoa_to_sheet([s.header, ...s.rows]);
    ws['!cols'] = s.header.map((h, i) => ({ wch: Math.min(48, Math.max(10, String(h).length + 2, ...s.rows.slice(0, 300).map((row) => String(row[i] ?? '').length + 1))) }));
    X.utils.book_append_sheet(wb, ws, s.name.slice(0, 31));
  });
  return X.write(wb, { bookType: 'xlsx', type: 'array' });
}
const aboutSheet = (title) => ({ name: 'About', header: ['BIKE DEALER CAR CORNER — export'], rows: [[title], ['Contains no passwords or authentication secrets.'], [`Exported ${colomboDate(new Date().toISOString())} ${colomboTime(new Date().toISOString())} (Asia/Colombo)`]] });
async function exportTable(base, sheetName, header, rows, format, okMsg) {
  if (format === 'xlsx' && hasXLSX()) return saveFile(`${base}.xlsx`, xlsxBytes([{ name: sheetName, header, rows }, aboutSheet(sheetName)]), okMsg);
  return saveFile(`${base}.csv`, csvText(header, rows), okMsg);
}
function parseCSV(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; } else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; } else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows;
}

/* ---- Export ---- */
const RM_EXPORT_HEADER = ['RM ID', 'Full Name', 'Employee Number', 'Designation', 'Mobile Number', 'WhatsApp Number', 'Email Address', 'Province', 'Districts', 'Region Name', 'Reporting Manager', 'Username', 'Account Status', 'Login Access', 'Date Joined', 'Assigned Dealers', 'Allocated Vehicles', 'Last Login (LK)', 'Remarks'];
function rmExportRow(r, S) {
  const u = Data.userOfRm(r.id); const s = S.get(r.id);
  return [r.id, r.name, r.empNo, r.designation, r.mobile, r.whatsapp, r.email, r.province, r.districts.join(', '), r.region, r.reportingManager, u.username, r.status === 'active' ? 'Active' : 'Inactive', u.loginEnabled ? 'Enabled' : 'Disabled', r.joined, s.dealers, s.vehicles, u.lastLogin ? `${colomboDate(u.lastLogin)} ${colomboTime(u.lastLogin)}` : '', r.remarks];
}
function openExport() {
  const S = rmUI.stats || allRmStats();
  const counts = { all: DB.rms.length, active: DB.rms.filter((r) => r.status === 'active').length, inactive: DB.rms.filter((r) => r.status !== 'active').length, filtered: rmUI.table ? rmFiltered().length : DB.rms.length, perf: DB.rms.length };
  const opts = [['all', 'All Regional Managers'], ['active', 'Active Regional Managers'], ['inactive', 'Inactive Regional Managers'], ['filtered', 'Filtered results (current filters)'], ['perf', 'RM performance summary']];
  openModal({
    title: 'Export Regional Managers', desc: 'Exports never include passwords or authentication secrets.', icon: 'download', tone: 'green',
    body: `<div class="radio-list" role="radiogroup" aria-label="Dataset">${opts.map(([k, l], i) => `<label class="opt-row"><input type="radio" name="exSet" value="${k}" ${i === 0 ? 'checked' : ''} /><span>${l}</span><span class="chip">${counts[k]}</span></label>`).join('')}</div>
      <div class="control"><label>Format</label><div class="seg wide" role="radiogroup" aria-label="Format"><label><input type="radio" name="exFmt" value="xlsx" ${hasXLSX() ? 'checked' : 'disabled'} /> Excel (.xlsx)</label><label><input type="radio" name="exFmt" value="csv" ${hasXLSX() ? '' : 'checked'} /> CSV (.csv)</label></div>${hasXLSX() ? '' : '<div class="hint">Excel export needs the SheetJS library (CDN) — CSV is available offline.</div>'}</div>`,
    foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="exGo">${ico('download')}Export</button>`,
    onMount(el, close) {
      $('#exGo', el).onclick = async () => {
        const set = $('input[name=exSet]:checked', el).value; const fmtSel = $('input[name=exFmt]:checked', el).value;
        let header; let rows; let name;
        if (set === 'perf') {
          header = ['Rank', 'RM ID', 'Regional Manager', 'Account Status', 'Assigned Dealers', 'Allocated Vehicles', "Today's Leads", 'MTD Leads', 'Avg Leads / Active Dealer / Day', 'Reporting Compliance %', 'Leads (30 days)', 'Average Daily Leads (30 days)'];
          rows = [...DB.rms].sort((a, b) => S.get(b.id).avgActive - S.get(a.id).avgActive).map((r, i) => { const s = S.get(r.id); return [i + 1, r.id, r.name, r.status === 'active' ? 'Active' : 'Inactive', s.dealers, s.vehicles, s.yLeads, s.mtd, +s.avgActive.toFixed(2), s.comp == null ? '' : s.comp, s.total30, +s.avgDaily.toFixed(1)]; });
          name = 'RM Performance';
        } else {
          const list = set === 'all' ? DB.rms : set === 'active' ? DB.rms.filter((r) => r.status === 'active') : set === 'inactive' ? DB.rms.filter((r) => r.status !== 'active') : rmFiltered();
          header = RM_EXPORT_HEADER; rows = [...list].sort((a, b) => a.seq - b.seq).map((r) => rmExportRow(r, S)); name = 'Regional Managers';
        }
        if (!rows.length) { toast('Nothing to export', 'The selected dataset has no records.', 'warning'); return; }
        close();
        const label = opts.find((o) => o[0] === set)[1];
        const ok = await exportTable(`rm-${set === 'perf' ? 'performance' : `master-${set}`}-${todayISO()}`, name, header, rows, fmtSel, `${label} · ${rows.length} rows · ${fmtSel.toUpperCase()}`);
        if (ok) { Data.log({ action: 'RM data exported', next: `${label} · ${rows.length} record(s)`, remarks: `Format: ${fmtSel.toUpperCase()} · no credentials included` }); Data.save(); if (rmUI.logTable && $('#rmLog')) rmUI.logTable.setRows(DB.activity); }
      };
    },
  });
}

/* ---- Bulk import ---- */
const IMPORT_HEADERS = ['Full Name', 'Employee Number', 'Designation', 'Mobile Number', 'WhatsApp Number', 'Email Address', 'Province', 'Districts', 'Region Name', 'Username', 'Account Status', 'Remarks'];
const IMPORT_KEYS = { fullname: 'name', employeenumber: 'empNo', employeeno: 'empNo', epf: 'empNo', epfnumber: 'empNo', designation: 'designation', mobilenumber: 'mobile', mobile: 'mobile', whatsappnumber: 'whatsapp', whatsapp: 'whatsapp', emailaddress: 'email', email: 'email', province: 'province', districts: 'districts', district: 'districts', regionname: 'region', region: 'region', username: 'username', accountstatus: 'status', status: 'status', remarks: 'remarks' };
const IMPORT_SAMPLE = []; // header-only template: no example people are shipped
function downloadTemplate(format) {
  if (format === 'xlsx' && hasXLSX()) {
    const guide = { name: 'Instructions', header: ['Field', 'Rule'], rows: [
      ['Full Name', 'Required'], ['Employee Number', 'Required · must be unique'], ['Designation', 'Optional · defaults to Regional Manager'], ['Mobile Number', 'Required · Sri Lankan mobile, e.g. 077 123 4567 or +94 77 123 4567'], ['WhatsApp Number', 'Optional · Sri Lankan mobile'],
      ['Email Address', 'Required · valid and unique'], ['Province', `Optional · one of: ${PROVINCES.join(', ')}`], ['Districts', 'Optional · comma-separated district names (any province)'], ['Region Name', 'Optional'], ['Username', 'Required · unique · 3–30 lowercase letters, numbers, . _ -'], ['Account Status', 'Active or Inactive (blank = Active)'], ['Remarks', 'Optional'],
      ['', ''], ['RM ID', 'Generated automatically — do not include'], ['Passwords', 'Not accepted — passwords are never imported or exported'],
      ...PROVINCES.map((p) => [`${p} Province`, SL_GEO[p].join(', ')]),
    ] };
    return saveFile('rm-import-template.xlsx', xlsxBytes([{ name: 'Regional Managers', header: IMPORT_HEADERS, rows: IMPORT_SAMPLE }, guide]), 'Excel import template saved.');
  }
  return saveFile('rm-import-template.csv', csvText(IMPORT_HEADERS, IMPORT_SAMPLE, ''), 'CSV import template saved.');
}
async function readImportFile(file) {
  const name = file.name.toLowerCase();
  if (!/\.(xlsx|xls|csv)$/.test(name)) throw new Error('Please choose an .xlsx, .xls or .csv file.');
  if (file.size > 5 * 1024 * 1024) throw new Error('File is larger than 5 MB.');
  let aoa;
  if (hasXLSX()) {
    const wb = window.XLSX.read(await file.arrayBuffer(), { type: 'array', raw: false });
    const sheetName = wb.SheetNames.find((n) => /regional|rm/i.test(n)) || wb.SheetNames[0];
    aoa = window.XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { header: 1, defval: '', raw: false, blankrows: false });
  } else if (name.endsWith('.csv')) aoa = parseCSV((await file.text()).replace(/^\uFEFF/, ''));
  else throw new Error('Excel files need the SheetJS library, which could not be loaded. Use the CSV template instead.');
  const hIdx = aoa.findIndex((row) => row.some((c) => IMPORT_KEYS[String(c).toLowerCase().replace(/[^a-z]/g, '')]));
  if (hIdx < 0) throw new Error('No recognised column headers were found. Please use the import template.');
  const keys = aoa[hIdx].map((c) => IMPORT_KEYS[String(c).toLowerCase().replace(/[^a-z]/g, '')] || null);
  if (!['name', 'empNo', 'email', 'username', 'mobile'].every((k) => keys.includes(k))) throw new Error('Required columns are missing. Expected: Full Name, Employee Number, Mobile Number, Email Address and Username.');
  return aoa.slice(hIdx + 1).map((row, i) => ({ line: hIdx + i + 2, row })).filter(({ row }) => row.some((c) => String(c).trim())).map(({ line, row }) => {
    const o = { line }; keys.forEach((k, i) => { if (k) o[k] = String(row[i] ?? '').trim(); }); return o;
  });
}
function validateImport(records) {
  const seen = { empNo: new Map(), username: new Map(), email: new Map() };
  const canonP = (v) => PROVINCES.find((p) => p.toLowerCase() === v.toLowerCase().replace(/\s*province$/, ''));
  const canonD = (v) => DISTRICTS.find((d) => d.toLowerCase() === v.toLowerCase());
  return records.map((o) => {
    const errs = [];
    const missing = [['name', 'Full Name'], ['empNo', 'Employee Number'], ['mobile', 'Mobile Number'], ['email', 'Email Address'], ['username', 'Username']].filter(([k]) => !o[k]).map(([, l]) => l);
    if (missing.length) errs.push(`Missing: ${missing.join(', ')}`);
    const prov = o.province ? canonP(o.province) : '';
    if (o.province && !prov) errs.push(`Unknown province “${o.province}”`);
    const dl = (o.districts || '').split(/[,;|/]/).map((x) => x.trim()).filter(Boolean);
    const bad = dl.filter((x) => !canonD(x)); if (bad.length) errs.push(`Unknown district(s): ${bad.join(', ')}`);
    const st = (o.status || 'active').toLowerCase();
    if (!['active', 'inactive'].includes(st)) errs.push('Account Status must be Active or Inactive');
    const p = { name: o.name, empNo: o.empNo, designation: o.designation, mobile: o.mobile, whatsapp: o.whatsapp, email: o.email, province: prov || '', districts: dl.map(canonD).filter(Boolean), region: o.region, username: (o.username || '').toLowerCase(), status: st === 'inactive' ? 'inactive' : 'active', loginEnabled: true, remarks: o.remarks || '', reportingManager: '' };
    const clean = Data.clean(p);
    const v = Data.validateRM(clean);
    const skip = new Set(missing.map((l) => ({ 'Full Name': 'name', 'Employee Number': 'empNo', 'Mobile Number': 'mobile', 'Email Address': 'email', Username: 'username' }[l])));
    ['province', 'districts'].forEach((k) => skip.add(k));
    Object.entries(v).forEach(([k, msg]) => { if (!skip.has(k)) errs.push(msg); });
    [['empNo', 'employee number'], ['username', 'username'], ['email', 'email address']].forEach(([k, l]) => {
      const key = (clean[k] || '').toLowerCase(); if (!key) return;
      if (seen[k].has(key)) errs.push(`Duplicate ${l} in this file (row ${seen[k].get(key)})`); else seen[k].set(key, o.line);
    });
    return { line: o.line, p, errs };
  });
}
function openImport() {
  let results = []; let fileName = '';
  const errorReport = (fmtSel) => {
    const rej = results.filter((x) => x.errs.length);
    return exportTable(`rm-import-errors-${todayISO()}`, 'Rejected records', ['Row', 'Full Name', 'Employee Number', 'Email Address', 'Username', 'Reasons'], rej.map((x) => [x.line, x.p.name, x.p.empNo, x.p.email, x.p.username, x.errs.join(' | ')]), fmtSel, `${rej.length} rejected record(s) with reasons.`);
  };
  openModal({
    title: 'Import Regional Managers', desc: 'Upload an Excel (.xlsx) or CSV file. Every record is validated and previewed before anything is saved.', icon: 'upload', tone: 'green', wide: true,
    body: '<div id="impBody"></div>', foot: '<div id="impFoot" class="imp-foot"></div>',
    onMount(el, close) {
      const body = $('#impBody', el); const foot = $('#impFoot', el);
      const stage1 = (err = '') => {
        body.innerHTML = `<ol class="steps"><li><b>Download the template</b> and fill one row per Regional Manager.</li><li><b>Upload the file</b> — RM IDs are generated automatically.</li><li><b>Review the preview</b>, then import the valid records.</li></ol>
          <div class="tpl-row"><button class="btn" data-imp="tpl-xlsx" ${hasXLSX() ? '' : 'disabled'}>${ico('file-spreadsheet')}Excel template</button><button class="btn" data-imp="tpl-csv">${ico('file-text')}CSV template</button></div>
          <label class="dropzone" id="dz"><input type="file" id="impFile" accept=".xlsx,.xls,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" class="sr-only" />${ico('cloud-upload')}<b>Choose a file or drop it here</b><span>.xlsx, .xls or .csv · up to 5 MB</span></label>
          ${err ? `<div class="alert-box warn">${ico('octagon-x')}<div>${esc(err)}</div></div>` : ''}
          <p class="hint">${ico('shield-check', 'style="width:14px;height:14px;vertical-align:-2px"')} Passwords are never imported. Checks: mandatory fields, email format, Sri Lankan mobile numbers, and duplicate employee numbers, usernames and emails (against existing RMs and within the file).</p>`;
        foot.innerHTML = '<button class="btn" data-close>Cancel</button>';
        icons(el);
        $$('[data-close]', foot).forEach((b) => { b.onclick = close; });
        const dz = $('#dz', el);
        const handle = async (file) => { if (!file) return; fileName = file.name; try { results = validateImport(await readImportFile(file)); if (!results.length) throw new Error('The file has no data rows.'); stage2(); } catch (e2) { stage1(e2.message); } };
        $('#impFile', el).onchange = (e) => handle(e.target.files[0]);
        ['dragenter', 'dragover'].forEach((t) => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.add('over'); }));
        ['dragleave', 'drop'].forEach((t) => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
        dz.addEventListener('drop', (e) => handle(e.dataTransfer.files[0]));
      };
      const stage2 = () => {
        const ok = results.filter((x) => !x.errs.length).length; const bad = results.length - ok;
        body.innerHTML = `<div class="imp-sum"><span class="chip">${ico('file-check', 'style="width:14px;height:14px"')}${esc(fileName)}</span><span class="badge b-neutral plain">${results.length} rows</span><span class="badge b-verified plain">${ok} ready</span><span class="badge ${bad ? 'b-mismatch' : 'b-neutral'} plain">${bad} rejected</span></div>
          <div class="table-scroll imp-table"><table class="dt striped compact"><thead><tr><th><span class="th">Row</span></th><th><span class="th">Status</span></th><th><span class="th">Full Name</span></th><th><span class="th">Employee No.</span></th><th><span class="th">Email</span></th><th><span class="th">Username</span></th><th><span class="th">Districts</span></th><th><span class="th">Issues</span></th></tr></thead>
          <tbody>${results.map((x) => `<tr><td class="num">${x.line}</td><td>${x.errs.length ? badge('b-mismatch', 'Rejected') : badge('b-verified', 'Ready')}</td><td>${esc(x.p.name || '—')}</td><td class="mono">${esc(x.p.empNo || '—')}</td><td>${esc(x.p.email || '—')}</td><td class="mono">${esc(x.p.username || '—')}</td><td>${esc(x.p.districts.join(', ') || '—')}</td><td class="wrap">${x.errs.length ? `<ul class="err-list">${x.errs.map((m) => `<li>${esc(m)}</li>`).join('')}</ul>` : '<span class="muted">—</span>'}</td></tr>`).join('')}</tbody></table></div>
          <p class="hint">RM IDs from ${Data.nextRmId()} onwards will be assigned to the ${ok} valid record${ok === 1 ? '' : 's'}. Rejected rows are not imported.</p>`;
        foot.innerHTML = `<button class="btn" data-imp="back">${ico('arrow-left')}Choose another file</button>${bad ? `<button class="btn" data-imp="errs">${ico('file-exclamation-point')}Download error report</button>` : ''}<button class="btn primary" data-imp="go" ${ok ? '' : 'disabled'}>${ico('upload')}Import ${ok} record${ok === 1 ? '' : 's'}</button>`;
        icons(el);
      };
      const stage3 = (done, failed, ids) => {
        body.innerHTML = `<div class="imp-result">${ico(done ? 'circle-check-big' : 'circle-x')}<h3>${done ? 'Import complete' : 'Nothing imported'}</h3>
          <div class="imp-sum" style="justify-content:center"><span class="badge b-verified plain">${done} imported</span><span class="badge ${failed ? 'b-mismatch' : 'b-neutral'} plain">${failed} unsuccessful</span></div>
          ${ids.length ? `<p class="muted">New RM IDs: ${ids.map((x) => `<span class="id-chip mono">${x}</span>`).join(' ')}</p>` : ''}</div>`;
        foot.innerHTML = `${failed ? `<button class="btn" data-imp="errs">${ico('file-exclamation-point')}Download error report</button>` : ''}<button class="btn primary" data-close>Done</button>`;
        icons(el); $$('[data-close]', foot).forEach((b) => { b.onclick = close; });
      };
      el.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-imp]'); if (!b) return;
        const a = b.dataset.imp;
        if (a === 'tpl-xlsx') downloadTemplate('xlsx');
        if (a === 'tpl-csv') downloadTemplate('csv');
        if (a === 'back') stage1();
        if (a === 'errs') errorReport(hasXLSX() ? 'xlsx' : 'csv');
        if (a === 'go') {
          const ids = []; let failed = 0;
          results.forEach((x) => {
            if (x.errs.length) { failed++; return; }
            const res = Data.createRM(x.p, { remarks: `Bulk import · ${fileName}` });
            if (res.errors) { failed++; x.errs = Object.values(res.errors); } else ids.push(res.rm.id);
          });
          Data.log({ action: 'Bulk import completed', next: `${ids.length} imported · ${failed} rejected`, remarks: `File: ${fileName}${ids.length ? ` · IDs ${ids[0]}–${ids[ids.length - 1]}` : ''}` });
          Data.save();
          toast(ids.length ? 'Bulk import complete' : 'No records imported', `${ids.length} imported · ${failed} unsuccessful.`, ids.length ? 'success' : 'warning');
          stage3(ids.length, failed, ids);
          refreshCurrent();
        }
      });
      stage1();
    },
  });
}

/* =====================================================================
   13. PHASE 03 — DATA FOUNDATION
   Datasets · colour master · sales executives · dealers (BDC-###) ·
   vehicle master (chassis = identity) · allocations (VA-####) ·
   effective-dated RM assignments · campaign dataset (local import only)
   ===================================================================== */
const DEFAULT_COLOURS = [
  { id: 'CLR-01', name: 'White', hex: '#F8FAFC', from: '#FFFFFF', to: '#E2E8F0' },
  { id: 'CLR-02', name: 'Aqua Frost', hex: '#A8D5CC', from: '#D7F2EA', to: '#8CBDB2' },
  { id: 'CLR-03', name: 'Silver Pink', hex: '#DDBCC8', from: '#F4E0E7', to: '#C49DAF' },
  { id: 'CLR-04', name: 'Royal Silver', hex: '#B8BFC6', from: '#E5E7EB', to: '#929BA5' },
];
const CHASSIS_RE = /^[A-Z0-9]{17}$/;
const MAPS_RE = /^https:\/\/(www\.)?(google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)\S*$/i;
const normKey = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
const normChassis = (s) => String(s || '').toUpperCase().replace(/\s+/g, '').trim();
const phoneOk = (v) => /^(?:\+?94|0)\d{9}$/.test(String(v || '').replace(/[\s\-()]/g, ''));
const telHref = (v) => { const d = String(v || '').replace(/[^\d+]/g, ''); return d.startsWith('0') ? `+94${d.slice(1)}` : d; };
const diffDays = (a, b) => Math.round((toDate(b) - toDate(a)) / 86400000);
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16); let r = (n >> 16) & 255; let g = (n >> 8) & 255; let b = n & 255;
  const f = (c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
  r = f(r); g = f(g); b = f(b);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1).toUpperCase()}`;
}
const DISTRICT_ALIASES = { rathnapura: 'Ratnapura', moneragala: 'Monaragala', mulativu: 'Mullaitivu', mullativu: 'Mullaitivu', nuwareliya: 'Nuwara Eliya', trinco: 'Trincomalee', anuradapura: 'Anuradhapura', polonaruwa: 'Polonnaruwa', kegale: 'Kegalle', baticaloa: 'Batticaloa' };
const canonDistrict = (v) => { const k = normKey(v); return DISTRICTS.find((d) => normKey(d) === k) || DISTRICT_ALIASES[k] || null; };
const canonProvince = (v) => { const k = normKey(String(v || '').replace(/province/i, '')); return PROVINCES.find((p) => normKey(p) === k) || null; };

function emptyCampaign(today) {
  return {
    meta: { generatedFor: today, version: APP.dataVersion, dataset: 'campaign', firstLeadDay: today, firstVerifDay: today, createdAt: new Date().toISOString(), seq: { rm: 0, activity: 0, assignment: 0, dealer: 0, allocation: 0, se: 0, colour: DEFAULT_COLOURS.length } },
    users: [{ id: 'U-ADMIN', type: 'admin', username: 'admin', email: '', name: 'System Administrator', loginEnabled: true, lastLogin: null, demo: true }],
    rms: [], salesExecs: [], dealers: [], assignments: [], models: VEHICLE_MODELS.map((m) => ({ ...m })), colours: DEFAULT_COLOURS.map((c) => ({ ...c })),
    vehicles: [], allocations: [], leads: {}, verifications: {}, movements: [], activity: [],
  };
}

Object.assign(Data, {
  /* ---- colours ---- */
  colour(id) { return DB.colours.find((c) => c.id === id); },
  colourByName(n) { const k = normKey(n); return k ? DB.colours.find((c) => normKey(c.name) === k) : null; },
  addColour(name, hex) {
    name = String(name || '').trim().replace(/\s+/g, ' '); hex = String(hex || '').trim().toUpperCase();
    if (name.length < 2) return { error: 'Enter a colour name.' };
    if (!/^#[0-9A-F]{6}$/.test(hex)) return { error: 'Enter a HEX code such as #A8D5CC.' };
    if (this.colourByName(name)) return { error: `“${name}” already exists.` };
    DB.meta.seq.colour = (DB.meta.seq.colour || DB.colours.length) + 1;
    const c = { id: `CLR-${pad(DB.meta.seq.colour, 2)}`, name, hex, from: shade(hex, 0.35), to: shade(hex, -0.18), custom: true };
    DB.colours.push(c);
    this.log({ action: 'Vehicle colour added', next: `${name} (${hex})`, remarks: 'Colour master' }); this.save();
    return { colour: c };
  },
  /* ---- sales executives ---- */
  se(id) { return (DB.salesExecs || []).find((s) => s.id === id); },
  seByName(n) { const k = normKey(n); return k ? DB.salesExecs.find((s) => normKey(s.name) === k) : null; },
  ensureSe(name) {
    name = String(name || '').trim().replace(/\s+/g, ' '); if (!name) return null;
    const found = this.seByName(name); if (found) return found;
    DB.meta.seq.se = (DB.meta.seq.se || 0) + 1;
    const s = { id: `SE-${pad(DB.meta.seq.se)}`, name }; DB.salesExecs.push(s); return s;
  },
  /* ---- vehicles & allocations ---- */
  vehicleByChassis(ch) { const c = normChassis(ch); return DB.vehicles.find((v) => v.chassis === c); },
  currentAllocation(v) { return DB.allocations.find((a) => a.vehicleId === v.id && !a.to); },
  allocationsOfDealer(dealerId) { return DB.allocations.filter((a) => a.dealerId === dealerId); },
  /* All ageing is counted in Sri Lanka dates and stops on the day a vehicle is removed from the system. */
  endDay(v) { return v.removedOn || todayISO(); },
  lastAllocation(v) { return DB.allocations.filter((a) => a.vehicleId === v.id).sort((a, b) => (a.from < b.from ? 1 : -1))[0] || null; },
  daysDeployed(v) { return v.deploymentDate ? Math.max(0, diffDays(v.deploymentDate, this.endDay(v))) : null; },
  /* Days at dealer: from delivery to the current dealer (allocation start) until today / removal */
  holdingDays(v) { const a = this.currentAllocation(v) || (v.removedOn ? this.lastAllocation(v) : null); return a ? Math.max(0, diffDays(a.from, this.endDay(v))) : null; },
  /* Vehicle ageing: from shipment date until today / removal */
  shipmentAgeing(v) { return v.shipmentDate ? Math.max(0, diffDays(v.shipmentDate, this.endDay(v))) : null; },
  removeVehicle(id, { date, reason, remarks = '' }) {
    const v = this.vehicle(id); if (!v || !v.dealerId) return { error: 'Vehicle is not currently allocated.' };
    const a = this.currentAllocation(v); const d = this.dealer(v.dealerId);
    if (!date || date > todayISO()) return { error: 'Choose a removal date that is not in the future.' };
    if (a && date < a.from) return { error: `Removal date cannot be before the allocation start (${a.from}).` };
    if (a) { a.to = date; a.status = 'Removed'; }
    v.removedOn = date; v.removedReason = reason; v.removedFrom = v.dealerId; v.dealerId = null;
    { const rmx = this.rm(d.rmId) || {}; this.notify('movement', this.rmRecipient(d.rmId), { rm_name: rmx.name || '', dealer_name: d.name, city: d.town, chassis_number: v.chassis, remarks: `removed from the system (${reason})` }); }
    DB.movements.push({ id: `MV-${pad(DB.movements.length + 1)}`, vehicleId: v.id, type: 'Removed from system', from: d.name, to: reason, date, status: 'Completed', by: currentActor().name });
    this.log({ action: 'Vehicle removed from system', rmId: d.rmId, dealerId: d.id, chassis: v.chassis, prev: `At ${d.name}`, next: `${reason} · ${date}`, remarks: [`Ageing stopped at ${this.shipmentAgeing(v) ?? '—'} days`, remarks].filter(Boolean).join(' · ') });
    this.save(); return { vehicle: v };
  },
  lastVerification(v) { const days = Object.keys(DB.verifications).filter((d) => DB.verifications[d][v.id]).sort(); const d = days[days.length - 1]; return d ? { day: d, rec: DB.verifications[d][v.id] } : null; },
  nextDealerId() { return `BDC-${pad((DB.meta.seq.dealer || 0) + 1)}`; },
  validateVehicle(p, prefix = 'v_') {
    const e = {}; const ch = normChassis(p.chassis);
    if (!p.modelId || !this.model(p.modelId)) e[`${prefix}model`] = 'Choose a vehicle model.';
    if (!p.colourId || !this.colour(p.colourId)) e[`${prefix}colour`] = 'Choose a vehicle colour.';
    if (!ch) e[`${prefix}chassis`] = 'Chassis number is required.';
    else if (!CHASSIS_RE.test(ch)) e[`${prefix}chassis`] = `Chassis numbers have 17 letters/digits (this has ${ch.length}).`;
    else { const v = this.vehicleByChassis(ch); if (v && v.dealerId) e[`${prefix}chassis`] = `Already allocated to ${v.dealerId} · ${this.dealer(v.dealerId).name}.`; else if (v && v.removedOn) e[`${prefix}chassis`] = `This chassis was removed from the system on ${v.removedOn}.`; }
    if (!p.deliveryDate) e[`${prefix}delivery`] = 'Delivery date is required.';
    else if (p.deliveryDate > todayISO()) e[`${prefix}delivery`] = 'Delivery date cannot be in the future.';
    if (p.from && p.deliveryDate && p.from < p.deliveryDate) e[`${prefix}from`] = 'Allocation cannot start before delivery.';
    if (p.from && p.from > todayISO()) e[`${prefix}from`] = 'Allocation date cannot be in the future.';
    if (p.shipmentDate && p.shipmentDate > todayISO()) e[`${prefix}shipment`] = 'Shipment date cannot be in the future.';
    else if (p.shipmentDate && p.deliveryDate && p.shipmentDate > p.deliveryDate) e[`${prefix}shipment`] = 'Shipment date cannot be after the delivery date.';
    return e;
  },
  registerAndAllocate(p, dealerId, { remarks = '', source = '' } = {}) {
    const ch = normChassis(p.chassis); const dealer = this.dealer(dealerId); const now = new Date().toISOString();
    let veh = this.vehicleByChassis(ch);
    if (veh && veh.dealerId) return { error: `Chassis ${ch} is already allocated.` };
    if (veh && veh.removedOn) return { error: `Chassis ${ch} was removed from the system on ${veh.removedOn}.` };
    if (veh && veh.status === 'inactive') return { error: `Vehicle ${veh.vno || ch} is inactive in the Vehicle Master. Activate it in Settings first.` };
    if (!veh) {
      DB.meta.seq.veh = (DB.meta.seq.veh || 0) + 1;
      veh = { id: ch, vno: `VEH-${pad(DB.meta.seq.veh, 4)}`, chassis: ch, modelId: p.modelId, colourId: p.colourId, deploymentDate: p.deliveryDate, shipmentDate: p.shipmentDate || '', registeredAt: now, status: 'active', location: 'Campaign stock' };
      DB.vehicles.push(veh);
      this.log({ action: 'Vehicle registered', dealerId, chassis: ch, next: `${this.model(p.modelId).name} · ${this.colour(p.colourId).name}`, remarks: source });
    }
    veh.dealerId = dealerId; veh.allocatedOn = p.from || p.deliveryDate;
    DB.meta.seq.allocation = (DB.meta.seq.allocation || 0) + 1;
    const a = { id: `VA-${pad(DB.meta.seq.allocation, 4)}`, vehicleId: veh.id, chassis: ch, dealerId, from: veh.allocatedOn, deliveryDate: p.deliveryDate, to: null, status: 'Active', remarks: p.remarks || remarks };
    DB.allocations.push(a);
    DB.movements.push({ id: `MV-${pad(DB.movements.length + 1)}`, vehicleId: veh.id, type: 'Initial allocation', from: 'Campaign stock', to: dealer.name, date: veh.allocatedOn, status: 'Completed', by: currentActor().name });
    this.log({ action: 'Initial vehicle allocated', rmId: dealer.rmId, dealerId, chassis: ch, next: `${a.id} → ${dealer.name} (${dealer.town})`, remarks: [`Delivered ${p.deliveryDate}`, source].filter(Boolean).join(' · ') });
    if (!veh.deploymentDate) veh.deploymentDate = p.deliveryDate; if (!veh.shipmentDate && p.shipmentDate) veh.shipmentDate = p.shipmentDate;
    { const rmx = this.rm(dealer.rmId) || {}; this.notify('allocation', this.rmRecipient(dealer.rmId), { rm_name: rmx.name || '', dealer_name: dealer.name, city: dealer.town, vehicle_model: (this.model(veh.modelId) || {}).name || '', vehicle_color: colourInfo(veh.colourId).name, chassis_number: veh.chassis }); }
    if (!DB.meta.firstVerifDay || veh.allocatedOn < DB.meta.firstVerifDay) DB.meta.firstVerifDay = veh.allocatedOn;
    if (!DB.meta.firstLeadDay || veh.allocatedOn < DB.meta.firstLeadDay) DB.meta.firstLeadDay = veh.allocatedOn;
    return { vehicle: veh, allocation: a };
  },
  updateVehicle(id, p) {
    const v = this.vehicle(id); const changes = [];
    if (p.colourId && p.colourId !== v.colourId) { changes.push(['Colour', this.colour(v.colourId).name, this.colour(p.colourId).name]); v.colourId = p.colourId; }
    if (p.modelId && p.modelId !== v.modelId) { changes.push(['Model', this.model(v.modelId).name, this.model(p.modelId).name]); v.modelId = p.modelId; }
    if (p.shipmentDate !== undefined && (p.shipmentDate || '') !== (v.shipmentDate || '')) {
      if (p.shipmentDate && p.shipmentDate > todayISO()) return { error: 'Shipment date cannot be in the future.' };
      if (p.shipmentDate && p.shipmentDate > (p.deliveryDate || v.deploymentDate)) return { error: 'Shipment date cannot be after the delivery date.' };
      changes.push(['Shipment date', v.shipmentDate || '—', p.shipmentDate || '—']); v.shipmentDate = p.shipmentDate || '';
    }
    if (p.deliveryDate && p.deliveryDate !== v.deploymentDate) {
      if (p.deliveryDate > todayISO()) return { error: 'Delivery date cannot be in the future.' };
      const a = this.currentAllocation(v);
      if (a && p.deliveryDate > a.from) return { error: `Delivery date cannot be after the allocation start (${a.from}).` };
      changes.push(['Delivery date', v.deploymentDate, p.deliveryDate]); v.deploymentDate = p.deliveryDate;
      const first = DB.allocations.filter((x) => x.vehicleId === v.id).sort(by('from'))[0]; if (first) first.deliveryDate = p.deliveryDate;
    }
    changes.forEach(([f, a, b]) => this.log({ action: 'Vehicle information updated', dealerId: v.dealerId || '', chassis: v.chassis, prev: `${f}: ${a}`, next: `${f}: ${b}`, remarks: p.remarks || '' }));
    if (changes.length) this.save();
    return { changed: changes.length };
  },
  /* ---- dealers ---- */
  validateDealer(p, excludeId = null) {
    const e = {};
    if (!p.name || p.name.trim().length < 2) e.name = 'Dealer business name is required.';
    if (!p.town || !p.town.trim()) e.town = 'Dealer town is required.';
    if (!p.province || !PROVINCES.includes(p.province)) e.province = 'Choose a province.';
    if (!p.district || !DISTRICTS.includes(p.district)) e.district = 'Choose a district.';
    else if (p.province && !SL_GEO[p.province].includes(p.district)) e.district = `${p.district} is not in ${p.province} Province.`;
    if (!p.phone) e.phone = 'Telephone number is required.'; else if (!phoneOk(p.phone)) e.phone = 'Enter a Sri Lankan number, e.g. 0771-234567 or +94 77 123 4567.';
    if (p.altPhone && !phoneOk(p.altPhone)) e.altPhone = 'Enter a valid Sri Lankan number or leave blank.';
    if (p.email && !EMAIL_RE.test(p.email)) e.email = 'Enter a valid email address.';
    if (p.mapsUrl && !MAPS_RE.test(p.mapsUrl)) e.mapsUrl = 'Paste a Google Maps link starting with https://';
    const rm = this.rm(p.rmId); const cur = excludeId ? this.dealer(excludeId) : null;
    if (!rm) e.rmId = 'Assign a Regional Manager.'; else if (rm.status !== 'active' && (!cur || cur.rmId !== p.rmId)) e.rmId = `${rm.name} is inactive — choose an active RM.`;
    if (p.effective && p.effective > todayISO()) e.effective = 'Effective date cannot be in the future.';
    const dup = DB.dealers.find((d) => d.id !== excludeId && normKey(d.name) === normKey(p.name) && normKey(d.town) === normKey(p.town));
    if (dup) e.name = `${dup.id} · ${dup.name} (${dup.town}) is already registered.`;
    if (p.vehicle) Object.assign(e, this.validateVehicle(p.vehicle));
    return e;
  },
  createDealer(p, { remarks = '', silentSave = false } = {}) {
    const errors = this.validateDealer(p); if (Object.keys(errors).length) return { errors };
    DB.meta.seq.dealer = (DB.meta.seq.dealer || 0) + 1;
    const id = `BDC-${pad(DB.meta.seq.dealer)}`; const now = new Date().toISOString(); const eff = p.effective || todayISO();
    const se = this.ensureSe(p.seName);
    const d = { id, seq: DB.meta.seq.dealer, code: id, name: p.name.trim(), town: p.town.trim(), location: p.town.trim(), province: p.province, district: p.district, address: (p.address || '').trim(), phone: (p.phone || '').trim(), altPhone: (p.altPhone || '').trim(), contactPerson: (p.contactPerson || '').trim(), email: (p.email || '').trim().toLowerCase(), mapsUrl: (p.mapsUrl || '').trim(), active: p.status !== 'inactive', remarks: (p.remarks || '').trim(), rmId: p.rmId, seId: se ? se.id : '', createdAt: now, updatedAt: now };
    DB.dealers.push(d); DB.leads[id] = DB.leads[id] || {};
    DB.meta.seq.assignment = (DB.meta.seq.assignment || 0) + 1;
    DB.assignments.push({ id: `AS-${pad(DB.meta.seq.assignment, 4)}`, dealerId: id, rmId: p.rmId, seId: d.seId, from: eff, to: null, reason: 'Initial assignment' });
    this.log({ action: 'Dealer created', rmId: p.rmId, dealerId: id, next: `${d.name} · ${d.town}, ${d.district}`, remarks });
    this.log({ action: 'RM assigned', rmId: p.rmId, dealerId: id, next: `${p.rmId} · ${this.rm(p.rmId).name}${se ? ` · SE ${se.name}` : ''}`, remarks: `Effective ${eff}` });
    if (p.vehicle) this.registerAndAllocate(p.vehicle, id, { source: remarks });
    if (!silentSave) this.save();
    return { dealer: d };
  },
  updateDealer(id, p, { remarks = '' } = {}) {
    const d = this.dealer(id);
    const errors = this.validateDealer({ ...p, vehicle: null }, id); if (Object.keys(errors).length) return { errors };
    const labels = { name: 'Business name', town: 'Town', province: 'Province', district: 'District', address: 'Address', phone: 'Telephone', altPhone: 'Alternative contact', contactPerson: 'Contact person', email: 'Email', mapsUrl: 'Google Maps link', remarks: 'Remarks' };
    let changed = 0;
    Object.keys(labels).forEach((k) => { const a = d[k] || ''; const b = String(p[k] ?? '').trim(); if (a !== b) { changed++; this.log({ action: 'Dealer edited', rmId: d.rmId, dealerId: id, prev: `${labels[k]}: ${a || '—'}`, next: `${labels[k]}: ${b || '—'}`, remarks }); d[k] = b; } });
    d.location = d.town;
    const se = this.ensureSe(p.seName); const seId = se ? se.id : '';
    if (seId !== (d.seId || '')) { changed++; this.log({ action: 'Dealer edited', rmId: d.rmId, dealerId: id, prev: `Sales executive: ${(this.se(d.seId) || {}).name || '—'}`, next: `Sales executive: ${se ? se.name : '—'}`, remarks }); d.seId = seId; const a = this.assignmentOf(id); if (a) a.seId = seId; }
    if ((p.status === 'inactive') === d.active) { changed++; this.setDealerStatus(id, p.status !== 'inactive', remarks || 'Changed from dealer edit', true); }
    if (p.rmId !== d.rmId) { changed++; this.reassignDealers([id], p.rmId, p.effective || todayISO(), p.reason || 'Changed from dealer edit', true); }
    if (changed) d.updatedAt = new Date().toISOString();
    this.save();
    return { dealer: d, changed };
  },
  setDealerStatus(id, active, remarks = '', noSave = false) {
    const d = this.dealer(id); if (d.active === active) return;
    d.active = active; d.updatedAt = new Date().toISOString();
    if (active) delete d.inactiveFrom; else d.inactiveFrom = todayISO(); /* reports keep the dates before deactivation */
    this.log({ action: active ? 'Dealer activated' : 'Dealer deactivated', rmId: d.rmId, dealerId: id, prev: active ? 'Inactive' : 'Active', next: active ? 'Active' : 'Inactive', remarks });
    if (!noSave) this.save();
  },
  /* Reassignment changes responsibility only — it is NOT a vehicle transfer. History is preserved. */
  reassignDealers(ids, rmId, eff, reason, noSave = false) {
    const rm = this.rm(rmId); let n = 0;
    ids.forEach((id) => {
      const d = this.dealer(id); if (!d || d.rmId === rmId) return;
      const prev = this.rm(d.rmId); const cur = this.assignmentOf(id);
      if (cur) { const end = addDays(eff, -1); cur.to = end < cur.from ? cur.from : end; cur.closedReason = reason; }
      DB.meta.seq.assignment = (DB.meta.seq.assignment || 0) + 1;
      DB.assignments.push({ id: `AS-${pad(DB.meta.seq.assignment, 4)}`, dealerId: id, rmId, seId: d.seId || '', from: eff, to: null, reason });
      d.rmId = rmId; d.updatedAt = new Date().toISOString(); n++;
      this.log({ action: 'RM reassigned', rmId, dealerId: id, prev: prev ? `${prev.id} · ${prev.name}` : '—', next: `${rm.id} · ${rm.name}`, remarks: `Effective ${eff} · ${reason}` });
      this.notify('assignment', this.rmRecipient(rmId), { rm_name: rm.name, dealer_name: d.name, city: d.town });
    });
    if (!noSave && n) this.save();
    return n;
  },
  createRmStub(name, remarks = 'Created from campaign workbook — complete profile details') {
    name = String(name || '').trim().replace(/\s+/g, ' ');
    DB.meta.seq.rm += 1; const id = rmIdOf(DB.meta.seq.rm); const now = new Date().toISOString();
    const rm = { id, seq: DB.meta.seq.rm, name, empNo: '', designation: 'Regional Manager', mobile: '', whatsapp: '', email: '', photo: '', joined: '', province: '', districts: [], region: '', reportingManager: '', status: 'active', remarks, color: RM_COLORS[(DB.meta.seq.rm - 1) % RM_COLORS.length], createdAt: now, updatedAt: now, incomplete: true };
    DB.rms.push(rm);
    const base = `rm.${normKey(name.split(' ')[0]) || 'user'}`; let un = base; let i = 2; while (DB.users.some((u) => u.username === un)) un = `${base}${i++}`;
    DB.users.push({ id: `U-${id}`, type: 'rm', rmId: id, username: un, loginEnabled: true, lastLogin: null, demo: true });
    this.log({ action: 'RM created', rmId: id, next: `${name} · username ${un}`, remarks });
    return rm;
  },
  rmCoverage(rmId) { const ds = this.dealersOfRm(rmId); return { provinces: [...new Set(ds.map((d) => d.province))].filter(Boolean), districts: [...new Set(ds.map((d) => d.district))].filter(Boolean) }; },
});
const rmIncomplete = (r) => !r.empNo || !r.email || !r.mobile;

function datasetLabel() { return 'Campaign dataset'; }

/* ===================== VEHICLE COLOUR COMPONENT ===================== */
function colourInfo(ref) {
  const c = ref && typeof ref === 'object' ? ref : (Data.colour(ref) || Data.colourByName(ref));
  return c || { id: '', name: String(ref || 'Not set'), hex: '#94A3B8', from: '#CBD5E1', to: '#64748B', unknown: true };
}
const isLightHex = (hex) => { const n = parseInt((hex || '#000000').slice(1), 16); const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; return l > 0.86; };
function swatch(ref) { const c = colourInfo(ref); return `<span class="color-swatch ${isLightHex(c.hex) ? 'is-light' : ''}" style="background:linear-gradient(135deg, ${c.from}, ${c.to})" aria-hidden="true"></span>`; }
function colourChip(ref, { title = true } = {}) { const c = colourInfo(ref); return `<span class="vehicle-color" ${title ? `title="Vehicle colour: ${esc(c.name)}${c.unknown ? ' (not in colour master)' : ''}"` : ''}>${swatch(c)}<span>${esc(c.name)}</span></span>`; }
/* Custom colour dropdown (native <select> cannot show swatches) */
function colourSelectHTML(id, value, { all = false, placeholder = 'Select colour…' } = {}) {
  const inner = value && value !== 'all' ? colourChip(value, { title: false }) : `<span class="muted">${all ? 'All colours' : placeholder}</span>`;
  return `<button type="button" class="select csel" id="${id}" data-value="${esc(value || (all ? 'all' : ''))}" data-all="${all ? 1 : 0}" aria-haspopup="listbox" aria-label="Vehicle colour">${inner}</button>`;
}
function bindColourSelects(root, onChange) {
  $$('.csel', root).forEach((btn) => {
    if (btn.dataset.bound) return; btn.dataset.bound = '1';
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const all = btn.dataset.all === '1';
      const counts = {}; DB.vehicles.forEach((v) => { counts[v.colourId] = (counts[v.colourId] || 0) + (v.dealerId ? 1 : 0); });
      const items = [...(all ? [{ html: `<span class="vehicle-color"><span class="color-swatch any" aria-hidden="true"></span><span>All colours</span></span>`, run: () => set('all') }] : []),
        ...DB.colours.filter((c) => c.active !== false || c.id === btn.dataset.value || all).map((c) => ({ html: `${colourChip(c, { title: false })}<span class="muted menu-count">${counts[c.id] || 0}</span>`, run: () => set(c.id) }))];
      openMenu(btn, items);
    });
    const set = (v) => { btn.dataset.value = v; btn.innerHTML = v && v !== 'all' ? colourChip(v, { title: false }) : `<span class="muted">${btn.dataset.all === '1' ? 'All colours' : 'Select colour…'}</span>`; btn.dispatchEvent(new CustomEvent('csel-change', { bubbles: true, detail: { id: btn.id, value: v } })); if (onChange) onChange(btn.id, v); };
  });
}
const copyBtn = (text, label = 'Copy chassis number') => `<button type="button" class="copy-btn" data-copy="${esc(text)}" aria-label="${esc(label)}" title="${esc(label)}">${ico('copy')}</button>`;
const telLink = (v) => (v ? `<a class="tel" href="tel:${esc(telHref(v))}" title="Call ${esc(v)}">${ico('phone')}<span>${esc(v)}</span></a>` : '<span class="muted">—</span>');
const chassisCell = (ch) => (ch ? `<span class="chassis-wrap"><span class="chassis">${esc(ch)}</span>${copyBtn(ch)}</span>` : '<span class="muted">—</span>');
const daysTxt = (n) => (n == null ? '—' : `${n} day${n === 1 ? '' : 's'}`);
const dDate = (iso) => (iso ? fmtDate(iso, { day: '2-digit', month: 'short', year: 'numeric' }) : '—');
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied', text, 'success', 1800); }
  catch { const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { ok = false; } ta.remove(); toast(ok ? 'Copied' : 'Copy unavailable', ok ? text : 'Select and copy the chassis number manually.', ok ? 'success' : 'warning', 2200); }
}

/* =====================================================================
   14. PHASE 03 — DEALER NETWORK SCREENS
   ===================================================================== */
const NF_DEFAULT = { q: '', rm: 'all', se: 'all', province: 'all', district: 'all', town: 'all', name: '', model: 'all', colour: 'all', chassis: '', from: '', to: '', holding: 'all', ageing: 'all', alloc: 'all', dstatus: 'all', vstatus: 'all' };
/* Ageing brackets (used for days-at-dealer and vehicle ageing) */
const AGE_BRACKETS = [
  { key: 'lt30', label: '< 30 days', min: 0, max: 29, color: '#10B981' },
  { key: '30-60', label: '30–60 days', min: 30, max: 60, color: '#14B8A6' },
  { key: '61-90', label: '61–90 days', min: 61, max: 90, color: '#F59E0B' },
  { key: '91-120', label: '91–120 days', min: 91, max: 120, color: '#F0440A' },
  { key: 'gt120', label: '> 120 days', min: 121, max: Infinity, color: '#EF4444' },
];
const bracketOf = (n) => (n == null ? null : AGE_BRACKETS.find((b) => n >= b.min && n <= b.max));
const ageBadge = (n) => { const b = bracketOf(n); return b ? `<span class="age-badge" style="--ab:${b.color}">${b.label}</span>` : ''; };
const ageCell = (n, none = 'Not recorded') => (n == null ? `<span class="muted">${none}</span>` : `<span class="age-cell"><b class="num">${n}</b><small>day${n === 1 ? '' : 's'}</small>${ageBadge(n)}</span>`);
const HOLDING_BANDS = [['all', 'Any'], ...AGE_BRACKETS.map((b) => [b.key, b.label])];
const netUI = { dealer: { f: { ...NF_DEFAULT }, view: store.get('bdcc.dealerView', 'table') }, vehicle: { f: { ...NF_DEFAULT } } };

function dealerRow(d) {
  const vs = Data.vehiclesOf([d.id]); const t = todayISO();
  return { d, vs, v: vs[0] || null, rm: Data.rm(d.rmId) || { name: '—', id: '', color: '#94A3B8', status: 'inactive' }, se: Data.se(d.seId), status: vs[0] ? Data.status(vs[0].id, t) : null };
}
function vehicleRow(v) {
  const d = Data.dealer(v.dealerId || v.removedFrom); const a = Data.currentAllocation(v) || (v.removedOn ? Data.lastAllocation(v) : null);
  return { v, d, a, rm: d ? Data.rm(d.rmId) : null, se: d ? Data.se(d.seId) : null, status: Data.status(v.id, todayISO()), deployed: Data.daysDeployed(v), holding: Data.holdingDays(v), ageing: Data.shipmentAgeing(v), removed: !!v.removedOn };
}
function inBand(n, band) { if (band === 'all') return true; const b = bracketOf(n); return !!b && b.key === band; }
function matchVehicle(v, f) {
  if (f.model !== 'all' && v.modelId !== f.model) return false;
  if (f.colour !== 'all' && v.colourId !== f.colour) return false;
  if (f.chassis && !v.chassis.includes(normChassis(f.chassis))) return false;
  if (f.from && (v.deploymentDate || '') < f.from) return false;
  if (f.to && (v.deploymentDate || '') > f.to) return false;
  if (!inBand(Data.holdingDays(v), f.holding)) return false;
  if (!inBand(Data.shipmentAgeing(v), f.ageing || 'all')) return false;
  if (f.vstatus !== 'all' && Data.status(v.id, todayISO()) !== f.vstatus) return false;
  return true;
}
const vehicleFilterOn = (f) => ['model', 'colour', 'holding', 'ageing', 'vstatus'].some((k) => (f[k] || 'all') !== 'all') || !!(f.chassis || f.from || f.to);
function matchDealer(d, f) {
  if (f.rm !== 'all' && d.rmId !== f.rm) return false;
  if (f.se !== 'all' && d.seId !== f.se) return false;
  if (f.province !== 'all' && d.province !== f.province) return false;
  if (f.district !== 'all' && d.district !== f.district) return false;
  if (f.town !== 'all' && d.town !== f.town) return false;
  if (f.name && !normKey(d.name).includes(normKey(f.name))) return false;
  if (f.dstatus !== 'all' && (f.dstatus === 'active') !== d.active) return false;
  return true;
}
function searchHay(d, vs) { const rm = Data.rm(d.rmId); const se = Data.se(d.seId); return [d.id, d.name, d.town, d.address, d.phone, d.district, d.province, rm && rm.name, se && se.name, ...vs.map((v) => `${v.chassis} ${colourInfo(v.colourId).name} ${Data.model(v.modelId).name}`)].join(' ').toLowerCase(); }
function filterDealerRows(scope, f) {
  return scope.map(dealerRow).filter((r) => {
    if (!matchDealer(r.d, f)) return false;
    if (f.alloc === 'none' && r.vs.length) return false;
    if (f.alloc === 'allocated' && !r.vs.length) return false;
    if (vehicleFilterOn(f) && !r.vs.some((v) => matchVehicle(v, f))) return false;
    if (f.q && !f.q.toLowerCase().split(/\s+/).every((t) => searchHay(r.d, r.vs).includes(t))) return false;
    return true;
  });
}
function filterVehicleRows(scope, f) {
  const ids = new Set(scope.map((d) => d.id));
  return DB.vehicles.filter((v) => ids.has(v.dealerId || v.removedFrom)).map(vehicleRow).filter((r) => {
    if (!matchDealer(r.d, f)) return false;
    if (f.alloc === 'none' || (f.alloc === 'active' && r.removed) || (f.alloc === 'removed' && !r.removed)) return false;
    if (!matchVehicle(r.v, f)) return false;
    if (f.q && !f.q.toLowerCase().split(/\s+/).every((t) => searchHay(r.d, [r.v]).includes(t))) return false;
    return true;
  });
}

/* ---- shared filter panel ---- */
function netFiltersHTML(f, scope, { showRm = true, kind = 'dealer' } = {}) {
  const sel = (id, label, opts, val) => `<div class="control"><label for="${id}">${label}</label><select class="select" id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
  const txt = (id, label, val, ph, cls = '') => `<div class="control"><label for="${id}">${label}</label><input class="text-input ${cls}" id="${id}" value="${esc(val)}" placeholder="${ph}" autocomplete="off" /></div>`;
  const rms = DB.rms.filter((r) => scope.some((d) => d.rmId === r.id) || r.status === 'active');
  const ses = DB.salesExecs.filter((s) => scope.some((d) => d.seId === s.id));
  const provs = [...new Set(scope.map((d) => d.province))].sort();
  const dists = [...new Set(scope.filter((d) => f.province === 'all' || d.province === f.province).map((d) => d.district))].sort();
  const towns = [...new Set(scope.filter((d) => (f.province === 'all' || d.province === f.province) && (f.district === 'all' || d.district === f.district)).map((d) => d.town))].sort();
  return `<div class="rmf-top"><label class="tsearch grow">${ico('search')}<span class="sr-only">Search</span><input type="search" id="nfQ" placeholder="Search dealer, town, address, phone, chassis, colour, RM…" value="${esc(f.q)}" autocomplete="off" /></label>
      <button class="btn" data-nf="toggle" aria-expanded="true">${ico('sliders-horizontal')}Filters</button></div>
    <div class="filters rmf-grid" id="nfGrid">
      ${showRm ? sel('nfRm', 'Regional Manager', [['all', 'All RMs'], ...rms.map((r) => [r.id, `${r.name}${r.status !== 'active' ? ' (inactive)' : ''}`])], f.rm) : ''}
      ${sel('nfSe', 'Sales Executive', [['all', 'All'], ...ses.map((s) => [s.id, s.name])], f.se)}
      ${sel('nfProv', 'Province', [['all', 'All provinces'], ...provs.map((p) => [p, p])], f.province)}
      ${sel('nfDist', 'District', [['all', 'All districts'], ...dists.map((p) => [p, p])], f.district)}
      ${sel('nfTown', 'Dealer town', [['all', 'All towns'], ...towns.map((p) => [p, p])], f.town)}
      ${txt('nfName', 'Dealer business name', f.name, 'e.g. Motors')}
      ${sel('nfModel', 'Vehicle model', [['all', 'All models'], ...DB.models.map((m) => [m.id, m.name])], f.model)}
      <div class="control"><label for="nfColour">Vehicle colour</label>${colourSelectHTML('nfColour', f.colour, { all: true })}</div>
      ${txt('nfChassis', 'Chassis number', f.chassis, 'Full or partial', 'mono')}
      <div class="control"><label>Delivery date range</label><div class="range-custom"><input class="text-input" type="date" id="nfFrom" value="${f.from}" aria-label="Delivered from" /><input class="text-input" type="date" id="nfTo" value="${f.to}" aria-label="Delivered to" /></div></div>
      ${sel('nfHold', 'Days at dealer (since delivery)', HOLDING_BANDS, f.holding)}
      ${sel('nfAge', 'Vehicle ageing (since shipment)', HOLDING_BANDS, f.ageing || 'all')}
      ${kind === 'dealer' ? sel('nfAlloc', 'Allocation status', [['all', 'All'], ['allocated', 'Vehicle allocated'], ['none', 'No vehicle']], f.alloc) : sel('nfAlloc', 'Vehicle status', [['all', 'All vehicles'], ['active', 'At dealer'], ['removed', 'Removed from system']], f.alloc)}
      ${sel('nfDStatus', 'Dealer status', [['all', 'All'], ['active', 'Active'], ['inactive', 'Inactive']], f.dstatus)}
      ${sel('nfVStatus', 'Verification status (today)', [['all', 'All'], ...Object.entries(STATUS).map(([k, s]) => [k, s.label])], f.vstatus)}
      <div class="f-actions"><button class="btn primary" data-nf="apply">${ico('funnel')}Apply Filters</button><button class="btn" data-nf="reset">${ico('rotate-ccw')}Reset</button></div>
    </div>
    <div class="filter-summary rm-chips" id="nfChips"></div>`;
}
function readNetFilters(box, prev) {
  const v = (id) => { const el = $(`#${id}`, box); return el ? el.value.trim() : null; };
  const f = { ...prev };
  f.q = v('nfQ') ?? ''; if (v('nfRm') != null) f.rm = v('nfRm'); f.se = v('nfSe') || 'all'; f.province = v('nfProv') || 'all'; f.district = v('nfDist') || 'all'; f.town = v('nfTown') || 'all';
  f.name = v('nfName') || ''; f.model = v('nfModel') || 'all'; f.colour = ($('#nfColour', box) || {}).dataset ? $('#nfColour', box).dataset.value || 'all' : 'all';
  f.chassis = v('nfChassis') || ''; f.from = v('nfFrom') || ''; f.to = v('nfTo') || ''; f.holding = v('nfHold') || 'all'; f.ageing = v('nfAge') || 'all'; if (v('nfAlloc') != null) f.alloc = v('nfAlloc'); f.dstatus = v('nfDStatus') || 'all'; f.vstatus = v('nfVStatus') || 'all';
  if (f.province !== 'all' && f.district !== 'all' && !SL_GEO[f.province].includes(f.district)) f.district = 'all';
  return f;
}
function netChips(f, count, total, noun) {
  const labels = { q: 'Search', rm: 'RM', se: 'Sales exec', province: 'Province', district: 'District', town: 'Town', name: 'Name', model: 'Model', colour: 'Colour', chassis: 'Chassis', from: 'Delivered from', to: 'Delivered to', holding: 'Days at dealer', ageing: 'Vehicle ageing', alloc: 'Status', dstatus: 'Dealer status', vstatus: 'Verification' };
  const pretty = (k, val) => (k === 'rm' ? (Data.rm(val) || {}).name : k === 'se' ? (Data.se(val) || {}).name : k === 'model' ? (Data.model(val) || {}).short : k === 'vstatus' ? STATUS[val].label : k === 'holding' || k === 'ageing' ? HOLDING_BANDS.find((b) => b[0] === val)[1] : k === 'alloc' ? ({ none: 'No vehicle', allocated: 'Allocated', active: 'At dealer', removed: 'Removed' }[val] || val) : k === 'from' || k === 'to' ? dDate(val) : val);
  const chips = Object.keys(labels).filter((k) => f[k] && f[k] !== NF_DEFAULT[k]).map((k) => `<button class="chip" data-nfchip="${k}" aria-label="Remove ${labels[k]} filter">${k === 'colour' ? colourChip(f.colour, { title: false }) : `${labels[k]}: ${esc(pretty(k, f[k]))}`} ${ico('x', 'style="width:12px;height:12px"')}</button>`);
  return chips.length ? `${ico('funnel', 'style="width:15px;height:15px"')}<span><b>${chips.length}</b> active filter${chips.length === 1 ? '' : 's'} · <b>${count}</b> of ${total} ${noun} match</span>${chips.join('')}` : `<span class="muted">No filters applied · ${count} ${noun}</span>`;
}
function bindNetFilters(box, ui, refresh) {
  if (box.dataset.bound) return; box.dataset.bound = '1';
  const apply = () => { ui.f = readNetFilters(box, ui.f); refresh(true); };
  const live = debounce(apply, 180);
  box.addEventListener('input', (e) => { if (e.target.matches('input[type=search], input.text-input:not([type=date])')) live(); });
  box.addEventListener('change', (e) => { if (e.target.matches('select, input[type=date]')) apply(); });
  box.addEventListener('csel-change', apply);
  box.addEventListener('click', (e) => {
    const b = e.target.closest('[data-nf], [data-nfchip]'); if (!b) return;
    if (b.dataset.nf === 'apply') { apply(); toast('Filters applied', 'Showing matching records.', 'info', 1600); }
    if (b.dataset.nf === 'reset') { ui.f = { ...NF_DEFAULT }; refresh(false); }
    if (b.dataset.nf === 'toggle') { const g = $('#nfGrid', box); g.classList.toggle('collapsed'); b.setAttribute('aria-expanded', !g.classList.contains('collapsed')); }
    if (b.dataset.nfchip) { const k = b.dataset.nfchip; ui.f[k] = NF_DEFAULT[k]; refresh(false); }
  });
}
function pageHead({ eyebrow, icon, title, sub, actions = '' }) {
  return `<section class="rm-head"><div class="rm-head-text"><span class="hello">${ico(icon)}${eyebrow}</span><h2>${title}</h2><p>${sub}</p></div><div class="rm-head-actions">${actions}</div></section>`;
}
const awaitingData = (title = 'Awaiting Daily Reporting Data', text = 'Performance analytics will become available once Regional Managers begin submitting daily updates.') => `<div class="empty awaiting"><div class="ill">${ico('hourglass')}</div><b>${esc(title)}</b><p>${esc(text)}</p></div>`;

/* ---- colour distribution (doughnut + clickable legend) ---- */
function drawColourDonut(canvasId, legendSel, vehicles, onPick) {
  const counts = DB.colours.map((c) => ({ c, n: vehicles.filter((v) => v.colourId === c.id).length })).filter((x) => x.n);
  const total = vehicles.length;
  const el = document.getElementById(canvasId); if (!el) return;
  const center = el.parentElement.querySelector('.donut-center b'); if (center) center.textContent = total;
  if (!total) { $(legendSel).innerHTML = emptyState('palette', 'No vehicles', 'Colour distribution appears once vehicles are allocated.'); icons($(legendSel)); }
  Charts.make(canvasId, {
    type: 'doughnut',
    data: { labels: counts.map((x) => x.c.name), datasets: [{ data: counts.map((x) => x.n), backgroundColor: counts.map((x) => x.c.hex), borderColor: cssVar('--surface-solid'), borderWidth: 3, hoverOffset: 8 }] },
    options: baseOpts({ cutout: '68%', interaction: { mode: 'nearest', intersect: true }, onClick: (e, els) => { if (els.length && onPick) onPick(counts[els[0].index].c.id); },
      plugins: { tooltip: { callbacks: { label: (c) => ` ${c.label}: ${c.raw} (${((c.raw / total) * 100).toFixed(1)}%)` } } } }),
    plugins: [{ id: 'ring', afterDatasetsDraw(ch) { const m = ch.getDatasetMeta(0); const { ctx } = ch; ctx.save(); ctx.strokeStyle = 'rgba(100,116,139,.55)'; ctx.lineWidth = 1; m.data.forEach((arc, i) => { if (isLightHex(counts[i].c.hex)) { ctx.beginPath(); ctx.arc(arc.x, arc.y, arc.outerRadius, arc.startAngle, arc.endAngle); ctx.arc(arc.x, arc.y, arc.innerRadius, arc.endAngle, arc.startAngle, true); ctx.closePath(); ctx.stroke(); } }); ctx.restore(); } }],
  });
  if (total) $(legendSel).innerHTML = counts.map((x) => `<button class="legend-row legend-btn" data-colour="${x.c.id}" title="Filter by ${esc(x.c.name)}"><span class="l">${colourChip(x.c, { title: false })}</span><b>${x.n} <span class="muted" style="font-weight:500">· ${((x.n / total) * 100).toFixed(1)}%</span></b></button>`).join('');
  if (onPick) $$('[data-colour]', $(legendSel)).forEach((b) => { b.onclick = () => onPick(b.dataset.colour); });
}
const barChart = (id, labels, data, colors, { horizontal = false, title = null, tip = null } = {}) => Charts.make(id, {
  type: 'bar', data: { labels, datasets: [{ data, backgroundColor: colors, borderRadius: 8, borderSkipped: false, maxBarThickness: horizontal ? 22 : 44 }] },
  options: baseOpts({ indexAxis: horizontal ? 'y' : 'x', scales: axes({ horizontal }), plugins: { tooltip: { callbacks: { ...(title ? { title } : {}), ...(tip ? { afterLabel: tip } : {}) } } } }),
});

/* ===================== DEALER MANAGEMENT ===================== */
function renderDealerMgmt(page) {
  const ui = netUI.dealer;
  const mf = moduleRmFilter(); if (mf) ui.f = { ...NF_DEFAULT, rm: mf };
  page.innerHTML = `
    ${pageHead({ eyebrow: 'MASTER DATA · ADMIN ONLY', icon: 'store', title: 'Dealer Network Management', sub: 'Manage your dealer network, regional responsibilities and promotional vehicle deployments.',
      actions: `<button class="btn" data-dm="import">${ico('upload')}Import Dealers</button><button class="btn" data-dm="export">${ico('download')}Export Dealer Master</button><button class="btn" data-go="rm-allocation">${ico('network')}Manage RM Allocations</button><button class="btn accent" data-dm="add">${ico('plus')}Add New Dealer</button>` })}
    ${datasetBanner()}
    <div class="kpi-grid" id="dmKpis"></div>
    <section class="card rm-filters" id="dmFilters" aria-label="Dealer filters"></section>
    <section class="card" id="dmCard"><div class="card-head"><div><h3>Dealer Master</h3><p id="dmCount"></p></div>
      <div class="seg" role="group" aria-label="View"><button data-view="table" class="${ui.view === 'table' ? 'on' : ''}" aria-pressed="${ui.view === 'table'}">${ico('table', 'style="width:14px;height:14px;vertical-align:-2px"')} Table</button><button data-view="grid" class="${ui.view === 'grid' ? 'on' : ''}" aria-pressed="${ui.view === 'grid'}">${ico('layout-grid', 'style="width:14px;height:14px;vertical-align:-2px"')} Grid</button></div></div>
      <div id="dmTable" class="${ui.view === 'table' ? '' : 'hidden'}"></div><div id="dmGrid" class="dealer-grid ${ui.view === 'grid' ? '' : 'hidden'}"></div></section>
    <div class="section-title"><h3>Dealer Network Distribution</h3><p>Reflects the filters above · campaign geography by province and district (no map coordinates are stored)</p></div>
    <div class="grid g-3">
      ${card('RM-wise Dealer Distribution', 'Dealers per Regional Manager', '<div class="chart-box sm"><canvas id="cDmRmD" role="img" aria-label="Dealers per RM"></canvas></div>')}
      ${card('RM-wise Vehicle Allocation', 'Vehicles under each RM', '<div class="chart-box sm"><canvas id="cDmRmV" role="img" aria-label="Vehicles per RM"></canvas></div>')}
      ${card('Vehicle Colour Distribution', 'Click a colour to filter', '<div class="chart-box sm"><canvas id="cDmCol" role="img" aria-label="Vehicle colour distribution"></canvas><div class="donut-center"><div><b>0</b><span>vehicles</span></div></div></div><div class="legend-list" id="dmColLegend" style="margin-top:10px"></div>')}
    </div>
    <div class="grid g-3">
      ${card('Province-wise Dealers', 'Dealers by province', '<div class="chart-box sm"><canvas id="cDmProv" role="img" aria-label="Dealers by province"></canvas></div>')}
      ${card('District-wise Dealers', 'Dealers by district', '<div class="chart-box sm"><canvas id="cDmDist" role="img" aria-label="Dealers by district"></canvas></div>')}
      ${card('Days at Dealer', 'Days since delivery to the current dealer, per vehicle', '<div class="chart-box sm"><canvas id="cDmHold" role="img" aria-label="Dealer holding period"></canvas></div>')}
    </div>
    <div class="grid g-21">
      ${card('Vehicle Deployment Timeline', 'Vehicles delivered per day and cumulative deployment', '<div class="chart-box"><canvas id="cDmTime" role="img" aria-label="Deployment timeline"></canvas></div><div class="chart-legend"><span><i style="background:#14B8A6"></i>Delivered that day</span><span><i style="background:#F0440A"></i>Cumulative deployed</span></div>')}
      ${card('Dealer Locations', 'Grouped by province and district', '<div class="loc-list" id="dmLoc"></div>')}
    </div>
    <section class="card" id="dmLogCard"><div class="card-head"><div><h3>Dealer & Vehicle Activity</h3><p>Activity record · Asia/Colombo time</p></div></div><div id="dmLog"></div></section>`;
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dm], [data-view], [data-dm-menu], [data-dprof]'); if (!b) return;
    if (b.dataset.dm === 'add') openDealerForm();
    if (b.dataset.dm === 'import') openDealerImport();
    if (b.dataset.dm === 'export') openDealerExport(() => filterDealerRows(DB.dealers, ui.f));
    if (b.dataset.view) { ui.view = b.dataset.view; store.set('bdcc.dealerView', ui.view); $$('[data-view]', page).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); }); $('#dmTable').classList.toggle('hidden', ui.view !== 'table'); $('#dmGrid').classList.toggle('hidden', ui.view !== 'grid'); }
    if (b.dataset.dmMenu) { e.stopPropagation(); openMenu(b, dealerMenuItems(Data.dealer(b.dataset.dmMenu))); }
    if (b.dataset.dprof) openDealerProfile(b.dataset.dprof);
  });
  ui.table = DataTable('dmTable', {
    columns: dealerColumns(true), rows: [], pageSize: 10, defaultSort: 'id', striped: true, compact: true, search: false, columnsKey: 'bdcc.dealerCols.v2',
    rowKey: (r) => r.d.id, onRowClick: (r) => openDealerProfile(r.d.id), emptyHTML: emptyState('store', 'No dealers match', 'Adjust or reset the filters.'),
  });
  ui.logTable = DataTable('dmLog', { columns: logColumns(true, true), rows: [], pageSize: 8, defaultSort: 'id', defaultDir: -1, striped: true, compact: true, searchPlaceholder: 'Search activity…' });
  refreshDealerMgmt();
}
function dealerColumns(admin) {
  return [
    { key: 'id', label: 'Dealer ID', hideable: false, value: (r) => r.d.seq || r.d.id, render: (r) => `<span class="id-chip mono">${esc(r.d.id)}</span>`, search: (r) => r.d.id, csv: (r) => r.d.id },
    { key: 'name', label: 'Dealer Business Name', hideable: false, value: (r) => r.d.name, render: (r) => `<div class="cell-main"><b>${esc(r.d.name)}</b>${r.d.active ? '' : ' <span class="badge b-neutral plain">Inactive</span>'}${(r.rm.status !== 'active') ? ' <span class="badge b-mismatch plain">RM inactive</span>' : ''}</div>` },
    { key: 'town', label: 'Dealer Town', value: (r) => r.d.town },
    { key: 'prov', label: 'Province', value: (r) => r.d.province },
    { key: 'dist', label: 'District', value: (r) => r.d.district },
    { key: 'rm', label: 'Regional Manager', value: (r) => r.rm.name, render: (r) => `<span class="rm-dot"><i style="background:${r.rm.color}"></i>${esc(r.rm.name)}</span>` },
    { key: 'se', label: 'Sales Executive', value: (r) => (r.se ? r.se.name : ''), render: (r) => esc(r.se ? r.se.name : '—') },
    { key: 'phone', label: 'Telephone Number', value: (r) => r.d.phone, render: (r) => telLink(r.d.phone) },
    { key: 'model', label: 'Vehicle Model', value: (r) => (r.v ? Data.model(r.v.modelId).name : ''), render: (r) => (r.v ? esc(Data.model(r.v.modelId).name) : '<span class="muted">No vehicle</span>'), defaultHidden: true },
    { key: 'colour', label: 'Vehicle Colour', value: (r) => (r.v ? colourInfo(r.v.colourId).name : ''), render: (r) => (r.v ? `${colourChip(r.v.colourId)}${r.vs.length > 1 ? ` <span class="chip xs">+${r.vs.length - 1}</span>` : ''}` : '<span class="muted">—</span>') },
    { key: 'chassis', label: 'Chassis Number', value: (r) => (r.v ? r.v.chassis : ''), render: (r) => chassisCell(r.v && r.v.chassis) },
    { key: 'delivery', label: 'Delivery Date', value: (r) => (r.v ? r.v.deploymentDate : ''), render: (r) => (r.v ? dDate(r.v.deploymentDate) : '—'), csv: (r) => (r.v ? r.v.deploymentDate : '') },
    { key: 'deployed', label: 'Days Deployed', value: (r) => (r.v ? Data.daysDeployed(r.v) : -1), render: (r) => (r.v ? `<span class="num">${daysTxt(Data.daysDeployed(r.v))}</span>` : '—'), csv: (r) => (r.v ? Data.daysDeployed(r.v) : ''), defaultHidden: true },
    { key: 'holding', label: 'Days at Dealer (since delivery)', value: (r) => (r.v ? Data.holdingDays(r.v) : -1), render: (r) => (r.v ? ageCell(Data.holdingDays(r.v)) : '—'), csv: (r) => (r.v ? Data.holdingDays(r.v) : '') },
    { key: 'ship', label: 'Shipment Date', value: (r) => (r.v ? r.v.shipmentDate || '' : ''), render: (r) => (r.v && r.v.shipmentDate ? dDate(r.v.shipmentDate) : '<span class="muted">—</span>'), defaultHidden: true },
    { key: 'ageing', label: 'Vehicle Ageing (since shipment)', value: (r) => (r.v ? Data.shipmentAgeing(r.v) ?? -1 : -1), render: (r) => (r.v ? ageCell(Data.shipmentAgeing(r.v)) : '—'), csv: (r) => (r.v ? Data.shipmentAgeing(r.v) ?? '' : '') },
    { key: 'verif', label: 'Verification Status', value: (r) => (r.status ? STATUS[r.status].label : ''), render: (r) => (r.status ? statusBadge(r.status) : '<span class="muted">—</span>') },
    { key: 'dstatus', label: 'Dealer Status', value: (r) => (r.d.active ? 'Active' : 'Inactive'), render: (r) => (r.d.active ? badge('b-verified', 'Active') : badge('b-neutral', 'Inactive')) },
    ...(admin ? [{ key: 'actions', label: 'Actions', sortable: false, hideable: false, csv: false, render: (r) => `<button class="btn ghost sm kebab" data-dm-menu="${esc(r.d.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${esc(r.d.name)}">${ico('ellipsis-vertical')}</button>` }] : []),
  ];
}
function dealerMenuItems(d) {
  return [
    { label: 'View Dealer Profile', icon: 'store', run: () => openDealerProfile(d.id) },
    { label: 'Edit Dealer', icon: 'pencil', run: () => openDealerForm(d.id) },
    { label: 'View Assigned RM', icon: 'user-round', run: () => openRmProfile(d.rmId) },
    { label: 'Reassign RM', icon: 'network', run: () => { state.reassignPick = [d.id]; go('rm-allocation'); } },
    { label: 'Allocate Vehicle', icon: 'car', run: () => openAllocateForm(d.id) },
    { sep: true },
    { label: d.active ? 'Deactivate Dealer' : 'Activate Dealer', icon: d.active ? 'store' : 'store', danger: d.active, run: () => toggleDealerStatus(d.id) },
  ];
}
async function toggleDealerStatus(id) {
  const d = Data.dealer(id); const deact = d.active; const vs = Data.vehiclesOf([id]);
  const remarks = await confirmRemarks({ title: `${deact ? 'Deactivate' : 'Activate'} ${d.name}?`, message: deact ? 'The dealer stays on record with all history; dealers are never deleted.' : 'The dealer returns to active reporting.', warn: deact && vs.length ? `${vs.length} vehicle${vs.length === 1 ? ' is' : 's are'} still allocated here. Vehicle recall and transfer arrive in a later phase.` : '', confirmText: deact ? 'Deactivate dealer' : 'Activate dealer', tone: deact ? 'danger' : 'primary', icon: 'store' });
  if (remarks === null) return;
  Data.setDealerStatus(id, !deact, remarks); toast(deact ? 'Dealer deactivated' : 'Dealer activated', `${d.id} · ${d.name}`); refreshNetwork();
}
function refreshNetwork() {
  renderNav(); updateBell();
  if (state.route === 'dealer-management' && $('#dmKpis')) refreshDealerMgmt();
  else if (state.route === 'vehicle-allocation' && $('#vaKpis')) refreshVehicleAlloc();
  else if (state.route === 'rm-allocation' && $('#raCards')) refreshRmAllocation();
  else router();
}
function refreshDealerMgmt(keepFilters = true) {
  const ui = netUI.dealer; const all = DB.dealers;
  const box = $('#dmFilters');
  if (!keepFilters || !box.dataset.bound || box.dataset.sig !== JSON.stringify(ui.f)) { box.innerHTML = netFiltersHTML(ui.f, all); box.dataset.sig = JSON.stringify(ui.f); bindColourSelects(box); icons(box); }
  bindNetFilters(box, ui, (keep) => refreshDealerMgmt(keep));
  const rows = filterDealerRows(all, ui.f);
  const active = all.filter((d) => d.active);
  const withV = all.filter((d) => Data.vehiclesOf([d.id]).length);
  const vehicles = DB.vehicles.filter((v) => v.dealerId);
  $('#dmKpis').innerHTML = [
    kpi({ label: 'Total Registered Dealers', value: all.length, icon: 'store', color: '#08663E', grad: 'var(--grad-northern)', desc: `IDs issued up to ${DB.meta.seq.dealer ? `BDC-${pad(DB.meta.seq.dealer)}` : '—'}`, glow: true }),
    kpi({ label: 'Active Dealers', value: active.length, icon: 'circle-check-big', color: '#10B981', bar: pct(active.length, all.length), desc: `${all.length - active.length} inactive` }),
    kpi({ label: 'Regional Managers', value: new Set(active.map((d) => d.rmId)).size, icon: 'users', color: '#6366F1', desc: `${DB.rms.filter((r) => r.status === 'active').length} active RMs registered`, go: 'rm-allocation' }),
    kpi({ label: 'Provinces Covered', value: new Set(active.map((d) => d.province)).size, icon: 'map', color: '#14B8A6', desc: `of ${PROVINCES.length} provinces` }),
    kpi({ label: 'Districts Covered', value: new Set(active.map((d) => d.district)).size, icon: 'map-pin', color: '#F59E0B', desc: `of ${DISTRICTS.length} districts` }),
    kpi({ label: 'Dealers with Allocated Vehicles', value: withV.length, icon: 'car', color: '#F0440A', grad: 'var(--grad-sunset)', bar: pct(withV.length, all.length), desc: `${pct(withV.length, all.length)}% of dealers` }),
    kpi({ label: 'Dealers Without Vehicles', value: all.length - withV.length, icon: 'circle-dashed', color: '#FB7185', desc: all.length - withV.length ? 'Awaiting allocation' : 'All dealers have a vehicle' }),
    kpi({ label: 'Total Vehicles Deployed', value: vehicles.length, icon: 'zap', color: '#08663E', desc: 'Kaiyi E04 (E-Vibe)', glow: true, go: 'vehicle-allocation' }),
  ].join('');
  icons($('#dmKpis')); animateCounters($('#dmKpis')); bindKpiNav($('#dmKpis'));
  ui.table.setRows(rows);
  $('#dmCount').innerHTML = `Showing <b>${rows.length}</b> of <b>${all.length}</b> dealers · click a row for the dealer profile`;
  $('#nfChips', box).innerHTML = netChips(ui.f, rows.length, all.length, 'dealers'); icons($('#nfChips', box));
  $('#dmGrid').innerHTML = rows.length ? rows.map(dealerCardHTML).join('') : emptyState('store', 'No dealers match', 'Adjust or reset the filters.');
  icons($('#dmGrid'));
  // distribution (filtered)
  Charts.destroyAll();
  const ds = rows.map((r) => r.d); const vs = rows.flatMap((r) => r.vs);
  const rms = DB.rms.filter((r) => ds.some((d) => d.rmId === r.id));
  const col = (r) => (r.status === 'active' ? r.color : '#94A3B8');
  barChart('cDmRmD', rms.map((r) => r.name), rms.map((r) => ds.filter((d) => d.rmId === r.id).length), rms.map(col), { title: (it) => `${rms[it[0].dataIndex].name} (${rms[it[0].dataIndex].id})` });
  barChart('cDmRmV', rms.map((r) => r.name), rms.map((r) => vs.filter((v) => Data.dealer(v.dealerId).rmId === r.id).length), rms.map(col));
  drawColourDonut('cDmCol', '#dmColLegend', vs, (cid) => { ui.f = { ...ui.f, colour: cid }; refreshDealerMgmt(false); $('#dmCard').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); });
  const provs = [...new Set(ds.map((d) => d.province))].sort(); const dists = [...new Set(ds.map((d) => d.district))].sort();
  barChart('cDmProv', provs, provs.map((p) => ds.filter((d) => d.province === p).length), '#14B8A6', { horizontal: true });
  barChart('cDmDist', dists, dists.map((p) => ds.filter((d) => d.district === p).length), '#6366F1', { horizontal: true });
  const hv = [...vs].sort((a, b) => (Data.holdingDays(b) || 0) - (Data.holdingDays(a) || 0));
  barChart('cDmHold', hv.map((v) => Data.dealer(v.dealerId).name), hv.map((v) => Data.holdingDays(v) || 0), hv.map((v) => colourInfo(v.colourId).to), { horizontal: true, tip: (c) => `${hv[c.dataIndex].chassis} · ${colourInfo(hv[c.dataIndex].colourId).name}\nDays deployed: ${Data.daysDeployed(hv[c.dataIndex])}` });
  drawTimeline('cDmTime', vs);
  drawLocations('#dmLoc', ds, ui, () => refreshDealerMgmt(false));
  ui.logTable.setRows(DB.activity.filter((a) => a.dealerId || a.chassis || /dealer|vehicle|import|colour|master data/i.test(a.action)));
  icons($('#dmCard'));
}
function drawTimeline(id, vs) {
  if (!vs.length) { const el = document.getElementById(id); if (el) { el.parentElement.innerHTML = emptyState('calendar-range', 'No deliveries yet', 'Deliveries appear here once vehicles are allocated.'); icons(); } return; }
  const dates = vs.map((v) => v.deploymentDate).filter(Boolean).sort();
  const days = dateRange(addDays(dates[0], -1), dates[dates.length - 1] > todayISO() ? dates[dates.length - 1] : todayISO());
  let run = 0; const per = days.map((d) => vs.filter((v) => v.deploymentDate === d).length); const cum = per.map((n) => (run += n));
  Charts.make(id, { type: 'bar', data: { labels: days.map((d) => fmtDate(d)), datasets: [
    { type: 'bar', label: 'Delivered', data: per, backgroundColor: '#14B8A6', borderRadius: 6, maxBarThickness: 28, order: 2 },
    { type: 'line', label: 'Cumulative deployed', data: cum, borderColor: '#F0440A', backgroundColor: vGradient('#F0440A', 0.18, 0), fill: true, tension: 0.25, stepped: false, pointRadius: 3, order: 1 }] },
    options: baseOpts({ scales: axes({ yTitle: 'Vehicles' }), plugins: { tooltip: { callbacks: { title: (it) => fmtDate(days[it[0].dataIndex], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }), afterBody: (it) => { const l = vs.filter((v) => v.deploymentDate === days[it[0].dataIndex]).map((v) => `• ${Data.dealer(v.dealerId).name} (${colourInfo(v.colourId).name})`); return l.length ? l : ''; } } } } }) });
}
function drawLocations(sel, ds, ui, refresh) {
  const box = $(sel); if (!box) return;
  if (!ds.length) { box.innerHTML = emptyState('map-pin', 'No dealer locations', 'No dealers match the filters.'); icons(box); return; }
  const byP = {}; ds.forEach((d) => { (byP[d.province] = byP[d.province] || {}); (byP[d.province][d.district] = byP[d.province][d.district] || []).push(d); });
  box.innerHTML = Object.keys(byP).sort().map((p) => `<div class="loc-prov"><button class="loc-head" data-lp="${esc(p)}">${ico('map')}<b>${esc(p)} Province</b><span class="chip xs">${Object.values(byP[p]).flat().length}</span></button>
    ${Object.keys(byP[p]).sort().map((dist) => `<div class="loc-dist"><button class="loc-dname" data-ld="${esc(dist)}" data-lpp="${esc(p)}">${ico('map-pin')}${esc(dist)} District</button>
      <ul>${byP[p][dist].map((d) => `<li><button class="link-inline" data-dprof="${esc(d.id)}">${esc(d.name)}</button> <span class="muted">· ${esc(d.town)}${d.address ? ` · ${esc(d.address)}` : ''}</span>${d.mapsUrl ? ` <a href="${esc(d.mapsUrl)}" target="_blank" rel="noopener" class="link-inline">Map</a>` : ''}</li>`).join('')}</ul></div>`).join('')}</div>`).join('');
  icons(box);
  $$('[data-lp]', box).forEach((b) => { b.onclick = () => { ui.f = { ...ui.f, province: b.dataset.lp, district: 'all' }; refresh(); }; });
  $$('[data-ld]', box).forEach((b) => { b.onclick = () => { ui.f = { ...ui.f, province: b.dataset.lpp, district: b.dataset.ld }; refresh(); }; });
}
function dealerCardHTML(r) {
  return `<article class="dealer-card ${r.d.active ? '' : 'inactive'}" data-dprof="${esc(r.d.id)}" tabindex="0" role="button" aria-label="Open ${esc(r.d.name)}">
    <div class="dc-top"><span class="id-chip mono">${esc(r.d.id)}</span>${r.status ? statusBadge(r.status) : badge('b-neutral', 'No vehicle')}</div>
    <h4>${esc(r.d.name)}</h4><p class="muted">${ico('map-pin', 'style="width:13px;height:13px;vertical-align:-2px"')} ${esc(r.d.town)} · ${esc(r.d.district)}, ${esc(r.d.province)}</p>
    <div class="dc-rows"><span><small>RM</small><span class="rm-dot"><i style="background:${r.rm.color}"></i>${esc(r.rm.name)}</span></span><span><small>Sales exec</small>${esc(r.se ? r.se.name : '—')}</span>
      ${r.v ? `<span><small>Vehicle</small>${colourChip(r.v.colourId)}</span><span><small>At dealer</small>${ageCell(Data.holdingDays(r.v))}</span><span><small>Vehicle ageing</small>${ageCell(Data.shipmentAgeing(r.v))}</span><span class="span-2"><small>Chassis</small>${chassisCell(r.v.chassis)}</span>` : '<span class="span-2"><small>Vehicle</small><span class="muted">No vehicle allocated</span></span>'}
      <span class="span-2"><small>Telephone</small>${telLink(r.d.phone)}</span></div></article>`;
}
function openDealerProfile(id) { state.dealerId = id; sessionStore.set('bdcc.dealerId', id); go('dealer-profile'); }

/* ---- Add / edit dealer drawer ---- */
function dealerFormHTML(d) {
  const v = (k, def = '') => esc(d ? (d[k] ?? def) : def);
  const field = (key, label, input, { req = false, span = false, hint = '' } = {}) => `<div class="control ${span ? 'span-2' : ''}" data-field="${key}"><label>${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>${input}${hint ? `<div class="hint">${hint}</div>` : ''}<div class="field-err" role="alert"></div></div>`;
  const prov = d ? d.province : '';
  const activeRms = DB.rms.filter((r) => r.status === 'active' || (d && r.id === d.rmId));
  const se = d ? Data.se(d.seId) : null;
  return `<form id="dlForm" novalidate>
    <fieldset class="form-sec"><legend>${ico('store')}Dealer Information</legend><div class="form-grid">
      ${field('id', 'Dealer ID', `<input class="text-input mono" value="${d ? esc(d.id) : Data.nextDealerId()}" readonly aria-readonly="true" />`, { hint: d ? 'Permanent — never changes or gets reused.' : 'Generated automatically when saved.' })}
      ${field('status', 'Dealer Status', `<div class="seg wide" role="radiogroup" aria-label="Dealer status"><label><input type="radio" name="dStatus" value="active" ${!d || d.active ? 'checked' : ''} /> Active</label><label><input type="radio" name="dStatus" value="inactive" ${d && !d.active ? 'checked' : ''} /> Inactive</label></div>`)}
      ${field('name', 'Dealer Business Name', `<input class="text-input" id="dName" value="${v('name')}" placeholder="e.g. Lakeside Auto Traders" autocomplete="off" />`, { req: true, span: true })}
      ${field('town', 'Dealer Town', `<input class="text-input" id="dTown" value="${v('town')}" placeholder="e.g. Chilaw" autocomplete="off" />`, { req: true })}
      ${field('province', 'Province', `<select class="select" id="dProv"><option value="">Select province…</option>${PROVINCES.map((p) => `<option ${p === prov ? 'selected' : ''}>${p}</option>`).join('')}</select>`, { req: true })}
      ${field('district', 'District', `<select class="select" id="dDist" ${prov ? '' : 'disabled'}><option value="">${prov ? 'Select district…' : 'Choose a province first'}</option>${prov ? SL_GEO[prov].map((x) => `<option ${d && d.district === x ? 'selected' : ''}>${x}</option>`).join('') : ''}</select>`, { req: true })}
      ${field('phone', 'Telephone Number', `<input class="text-input" id="dPhone" type="tel" inputmode="tel" value="${v('phone')}" placeholder="0771-234567" />`, { req: true, hint: 'Stored exactly as entered (leading zero kept).' })}
      ${field('address', 'Full Address', `<textarea class="text-input" id="dAddr" rows="2" placeholder="Street, town">${v('address')}</textarea>`, { span: true })}
      ${field('altPhone', 'Alternative Contact Number', `<input class="text-input" id="dAlt" type="tel" inputmode="tel" value="${v('altPhone')}" placeholder="Optional" />`)}
      ${field('contactPerson', 'Contact Person', `<input class="text-input" id="dContact" value="${v('contactPerson')}" placeholder="Optional" />`)}
      ${field('email', 'Email Address', `<input class="text-input" id="dEmail" type="email" value="${v('email')}" placeholder="Optional" />`)}
      ${field('mapsUrl', 'Google Maps Link', `<input class="text-input" id="dMaps" type="url" value="${v('mapsUrl')}" placeholder="https://maps.app.goo.gl/…" />`, { hint: 'Optional — paste a share link; coordinates are never guessed.' })}
      ${field('remarks', 'Remarks', `<textarea class="text-input" id="dRemarks" rows="2" placeholder="Optional">${v('remarks')}</textarea>`, { span: true })}
    </div></fieldset>
    <fieldset class="form-sec"><legend>${ico('network')}Regional Allocation</legend><div class="form-grid">
      ${field('rmId', 'Assigned Regional Manager', `<select class="select" id="dRm"><option value="">Select RM…</option>${activeRms.map((r) => `<option value="${r.id}" ${d && d.rmId === r.id ? 'selected' : ''}>${esc(r.name)} (${r.id})${r.status !== 'active' ? ' · inactive' : ''}</option>`).join('')}</select>`, { req: true, hint: activeRms.length ? 'Active RMs from RM Management.' : 'No active RMs yet — add one in RM Management first.' })}
      ${field('se', 'Assigned Sales Executive', `<input class="text-input" id="dSe" list="seList" value="${se ? esc(se.name) : ''}" placeholder="Name" /><datalist id="seList">${DB.salesExecs.map((s) => `<option value="${esc(s.name)}">`).join('')}</datalist>`)}
      ${field('effective', 'Assignment Effective Date', `<input class="text-input" type="date" id="dEff" value="${todayISO()}" max="${todayISO()}" />`, { hint: d ? 'Used only if the RM changes (recorded as a reassignment).' : '' })}
      ${d ? field('reason', 'Reason for RM change', `<input class="text-input" id="dReason" placeholder="Only needed if the RM changes" />`) : ''}
    </div></fieldset>
    ${d ? '' : `<fieldset class="form-sec"><legend>${ico('car')}Initial Vehicle Allocation <span class="muted" style="font-weight:500;font-size:12.5px">— optional</span></legend>
      <label class="check" style="color:var(--text);margin-bottom:12px"><input type="checkbox" id="dWithV" /> Allocate a vehicle now</label>
      <div class="form-grid hidden" id="dVeh">${vehicleFieldsHTML(field)}</div></fieldset>`}
  </form>`;
}
function vehicleFieldsHTML(field) {
  return `${field('v_model', 'Vehicle Model', `<select class="select" id="vModel">${Data.activeModels().map((m) => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select>`, { req: true })}
    ${field('v_colour', 'Vehicle Colour', colourSelectHTML('vColour', ''), { req: true })}
    ${field('v_chassis', 'Chassis Number', `<input class="text-input mono" id="vChassis" maxlength="20" placeholder="17 characters" autocomplete="off" spellcheck="false" />`, { req: true, span: true, hint: 'Converted to uppercase; must not already be allocated elsewhere.' })}
    ${field('v_delivery', 'Vehicle Delivery Date', `<input class="text-input" type="date" id="vDelivery" max="${todayISO()}" />`, { req: true })}
    ${field('v_shipment', 'Shipment Date', `<input class="text-input" type="date" id="vShipment" max="${todayISO()}" />`, { hint: 'Starts the vehicle ageing count.' })}
    ${field('v_from', 'Allocation Effective Date', `<input class="text-input" type="date" id="vFrom" max="${todayISO()}" />`, { hint: 'Defaults to the delivery date.' })}
    ${field('v_remarks', 'Allocation Remarks', `<input class="text-input" id="vRemarks" placeholder="Optional" />`, { span: true })}`;
}
const readVehicleFields = (el) => ({ modelId: $('#vModel', el).value, colourId: $('#vColour', el).dataset.value, chassis: normChassis($('#vChassis', el).value), deliveryDate: $('#vDelivery', el).value, shipmentDate: $('#vShipment', el).value, from: $('#vFrom', el).value || $('#vDelivery', el).value, remarks: $('#vRemarks', el).value.trim() });
function showFormErrors(el, errors) {
  $$('[data-field]', el).forEach((c) => { c.classList.remove('has-err'); $('.field-err', c).textContent = ''; });
  const keys = Object.keys(errors);
  keys.forEach((k) => { const c = $(`[data-field="${k}"]`, el); if (c) { c.classList.add('has-err'); $('.field-err', c).textContent = errors[k]; } });
  const first = keys.length && $(`[data-field="${keys[0]}"]`, el);
  if (first) { first.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' }); const inp = $('input:not([readonly]), select, textarea, button.csel', first); if (inp) inp.focus({ preventScroll: true }); }
  toast('Please check the form', `${keys.length} field${keys.length === 1 ? ' needs' : 's need'} attention.`, 'error');
}
function openDealerForm(editId = null) {
  if (state.user.role !== 'admin' || state.user.preview) { toast('Admin only', 'Dealer master information is managed by the Admin.', 'info'); return; }
  const d = editId ? Data.dealer(editId) : null; let dirty = false;
  openDrawer({
    title: d ? `Edit ${d.name}` : 'Add New Dealer', sub: d ? `${d.id} · changes are recorded in the activity log` : 'Fields marked * are required', icon: d ? 'pencil' : 'store',
    body: dealerFormHTML(d),
    foot: `<button class="btn" data-dclose>Cancel</button><button class="btn primary" id="dSave">${ico('check')}${d ? 'Save Changes' : 'Save Dealer'}</button>`,
    beforeClose: async () => !dirty || confirmDialog({ title: 'Discard changes?', message: 'You have unsaved changes in this form.', confirmText: 'Discard', tone: 'danger', icon: 'trash' }),
    onMount(el, close) {
      const form = $('#dlForm', el);
      form.addEventListener('input', (e) => { dirty = true; const c = e.target.closest('[data-field]'); if (c) { c.classList.remove('has-err'); $('.field-err', c).textContent = ''; } });
      form.addEventListener('submit', (e) => e.preventDefault());
      bindColourSelects(el); el.addEventListener('csel-change', () => { dirty = true; });
      $('#dProv', el).addEventListener('change', (e) => { const p = e.target.value; const ds = $('#dDist', el); ds.disabled = !p; ds.innerHTML = `<option value="">${p ? 'Select district…' : 'Choose a province first'}</option>${p ? SL_GEO[p].map((x) => `<option>${x}</option>`).join('') : ''}`; });
      const wv = $('#dWithV', el); if (wv) wv.onchange = () => $('#dVeh', el).classList.toggle('hidden', !wv.checked);
      $('#dSave', el).onclick = async () => {
        const p = { name: $('#dName', el).value, town: $('#dTown', el).value, province: $('#dProv', el).value, district: $('#dDist', el).value, address: $('#dAddr', el).value, phone: $('#dPhone', el).value.trim(), altPhone: $('#dAlt', el).value.trim(), contactPerson: $('#dContact', el).value, email: $('#dEmail', el).value, mapsUrl: $('#dMaps', el).value.trim(), remarks: $('#dRemarks', el).value, status: $('input[name=dStatus]:checked', el).value, rmId: $('#dRm', el).value, seName: $('#dSe', el).value, effective: $('#dEff', el).value || todayISO(), reason: d ? $('#dReason', el).value.trim() : '' };
        if (!d && wv && wv.checked) p.vehicle = readVehicleFields(el);
        if (d) {
          const pre = Data.validateDealer({ ...p, vehicle: null }, d.id); if (Object.keys(pre).length) { showFormErrors(el, pre); return; }
          if (p.rmId !== d.rmId) {
            if (!p.reason) { showFormErrors(el, { reason: 'Enter a reason for the RM change.' }); return; }
            const ok = await confirmDialog({ title: 'Reassign Regional Manager?', message: `${d.name} moves from ${Data.rm(d.rmId).name} to ${Data.rm(p.rmId).name} effective ${dDate(p.effective)}. History stays with the previous RM. This is not a vehicle transfer.`, confirmText: 'Save & reassign', icon: 'network' });
            if (!ok) return;
          }
          const res = Data.updateDealer(d.id, p); if (res.errors) { showFormErrors(el, res.errors); return; }
          dirty = false; close(true); toast(res.changed ? 'Dealer updated' : 'No changes to save', res.changed ? `${d.id} · ${res.changed} change${res.changed === 1 ? '' : 's'} recorded.` : 'Nothing was modified.', res.changed ? 'success' : 'info');
        } else {
          const res = Data.createDealer(p); if (res.errors) { showFormErrors(el, res.errors); return; }
          dirty = false; close(true); toast('Dealer registered', `${res.dealer.id} · ${res.dealer.name}${p.vehicle ? ` · vehicle ${p.vehicle.chassis} allocated` : ''}`);
        }
        refreshNetwork();
      };
    },
  });
}
function openAllocateForm(dealerId = '') {
  if (state.user.role !== 'admin' || state.user.preview) { toast('Admin only', 'Vehicle allocation is managed by the Admin.', 'info'); return; }
  const field = (key, label, input, { req = false, span = false, hint = '' } = {}) => `<div class="control ${span ? 'span-2' : ''}" data-field="${key}"><label>${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>${input}${hint ? `<div class="hint">${hint}</div>` : ''}<div class="field-err" role="alert"></div></div>`;
  const ds = DB.dealers.filter((d) => d.active);
  openDrawer({
    title: 'Register & Allocate Vehicle', sub: 'Initial campaign allocation · transfers and recalls arrive in a later phase', icon: 'car',
    body: `<form id="alForm" novalidate><fieldset class="form-sec"><legend>${ico('store')}Dealer</legend><div class="form-grid">${field('dealer', 'Dealer', `<select class="select" id="aDealer"><option value="">Select dealer…</option>${ds.map((d) => `<option value="${esc(d.id)}" ${d.id === dealerId ? 'selected' : ''}>${esc(d.id)} · ${esc(d.name)} (${esc(d.town)})${Data.vehiclesOf([d.id]).length ? ` · has ${Data.vehiclesOf([d.id]).length}` : ''}</option>`).join('')}</select>`, { req: true, span: true })}</div></fieldset>
      <fieldset class="form-sec"><legend>${ico('car')}Vehicle</legend><div class="form-grid">${vehicleFieldsHTML(field)}</div></fieldset></form>`,
    foot: `<button class="btn" data-dclose>Cancel</button><button class="btn primary" id="aSave">${ico('check')}Allocate Vehicle</button>`,
    onMount(el, close) {
      bindColourSelects(el);
      $('#aSave', el).onclick = () => {
        const dealer = $('#aDealer', el).value; const v = readVehicleFields(el);
        const errs = { ...(dealer ? {} : { dealer: 'Choose a dealer.' }), ...Data.validateVehicle(v) };
        if (Object.keys(errs).length) { showFormErrors(el, errs); return; }
        const res = Data.registerAndAllocate(v, dealer); if (res.error) { showFormErrors(el, { v_chassis: res.error }); return; }
        Data.save(); close(true); toast('Vehicle allocated', `${res.allocation.id} · ${v.chassis} → ${Data.dealer(dealer).name}`); refreshNetwork();
      };
    },
  });
}
function openVehicleEdit(vid) {
  const v = Data.vehicle(vid);
  openModal({
    title: 'Update vehicle information', desc: `<span class="mono">${esc(v.chassis)}</span> · the chassis number is the permanent vehicle identity`, icon: 'car', tone: 'green',
    body: `<div class="control"><label for="ueModel">Vehicle model</label><select class="select" id="ueModel">${DB.models.map((m) => `<option value="${m.id}" ${m.id === v.modelId ? 'selected' : ''}>${esc(m.name)}</option>`).join('')}</select></div>
      <div class="control"><label for="ueColour">Vehicle colour</label>${colourSelectHTML('ueColour', v.colourId)}</div>
      <div class="control"><label for="ueDel">Original delivery (campaign deployment) date</label><input class="text-input" type="date" id="ueDel" value="${v.deploymentDate || ''}" max="${todayISO()}" /></div>
      <div class="control"><label for="ueShip">Shipment date (starts vehicle ageing)</label><input class="text-input" type="date" id="ueShip" value="${v.shipmentDate || ''}" max="${todayISO()}" /></div>
      <div class="control"><label for="ueRem">Remarks</label><input class="text-input" id="ueRem" placeholder="Reason for the correction" /></div>`,
    foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="ueSave">${ico('check')}Save</button>`,
    onMount(el, close) {
      bindColourSelects(el);
      $('#ueSave', el).onclick = () => { const res = Data.updateVehicle(vid, { modelId: $('#ueModel', el).value, colourId: $('#ueColour', el).dataset.value, deliveryDate: $('#ueDel', el).value, shipmentDate: $('#ueShip', el).value, remarks: $('#ueRem', el).value.trim() }); if (res.error) { toast('Cannot save', res.error, 'error'); return; } close(); toast(res.changed ? 'Vehicle updated' : 'No changes', res.changed ? `${res.changed} change(s) recorded for ${v.chassis}.` : 'Nothing was modified.', res.changed ? 'success' : 'info'); refreshNetwork(); };
    },
  });
}

/* ===================== DEALER PROFILE ===================== */
const DEALER_TABS = [['overview', 'Overview', 'id-card'], ['vehicles', 'Allocated Vehicles', 'car'], ['verification', 'Daily Verification', 'scan-line'], ['leads', 'Lead Performance', 'trending-up'], ['assign', 'RM Assignment History', 'network'], ['moves', 'Vehicle Movement History', 'arrow-left-right'], ['activity', 'Activity Log', 'rotate-ccw-clock']];
function vehicleCardHTML(v) {
  const d = Data.dealer(v.dealerId); const rm = d ? Data.rm(d.rmId) : null; const a = Data.currentAllocation(v); const lv = Data.lastVerification(v); const st = Data.status(v.id, todayISO());
  return `<article class="vehicle-card"><div class="car-stage vc-car">${carImg('Kaiyi E04 (E-Vibe) reference image')}</div>
    <div class="vc-body"><div class="vc-title"><div><h4>${esc(Data.model(v.modelId).name)}</h4><p class="muted">Reference image · actual colour shown by the swatch</p></div>${statusBadge(st)}</div>
      <dl class="vc-grid"><div><dt>Colour</dt><dd>${colourChip(v.colourId)}</dd></div><div class="span-2"><dt>Chassis number</dt><dd>${chassisCell(v.chassis)}</dd></div>
        <div><dt>Delivery date</dt><dd>${dDate(v.deploymentDate)}</dd></div><div><dt>Days at dealer (since delivery)</dt><dd>${ageCell(Data.holdingDays(v))}</dd></div>
        <div><dt>Shipment date</dt><dd>${v.shipmentDate ? dDate(v.shipmentDate) : '<span class="muted">Not recorded</span>'}</dd></div><div><dt>Vehicle ageing (since shipment)</dt><dd>${ageCell(Data.shipmentAgeing(v))}</dd></div>
        <div><dt>Days deployed (campaign)</dt><dd class="num">${daysTxt(Data.daysDeployed(v))}</dd></div><div><dt>Regional Manager</dt><dd>${rm ? esc(rm.name) : '—'}</dd></div>
        <div><dt>Last verification</dt><dd>${lv ? `${dDate(lv.day)} · ${STATUS[lv.rec.status].label}` : 'Not yet verified'}</dd></div><div><dt>Allocation</dt><dd>${a ? `${badge('b-verified', a.status)} <span class="mono muted">${a.id}</span>` : '—'}</dd></div></dl></div></article>`;
}
function renderDealerProfile(page) {
  const id = state.dealerId || sessionStore.get('bdcc.dealerId'); const d = id ? Data.dealer(id) : null; const u = state.user;
  if (!d || (u.role === 'rm' && d.rmId !== u.rmId)) { page.innerHTML = `<div class="card restricted">${d ? `<div class="ill">${ico('shield-x')}</div><h2>Access restricted</h2><p class="muted" style="margin:8px 0 18px">This dealer is outside your assigned network.</p>` : emptyState('store', 'Dealer not found', 'Choose a dealer from the list.')}<button class="btn primary" data-go="${u.role === 'admin' ? 'dealer-management' : 'my-dealers'}">${ico('store')}${u.role === 'admin' ? 'All dealers' : 'My Dealers'}</button></div>`; icons(page); return; }
  state.dealerId = d.id; const admin = u.role === 'admin' && !u.preview;
  const rm = Data.rm(d.rmId); const se = Data.se(d.seId); const vs = Data.vehiclesOf([d.id]);
  const tab = DEALER_TABS.some(([k]) => k === state.dealerTab) ? state.dealerTab : 'overview';
  page.innerHTML = `
    <a class="back-link" href="#${u.role === 'admin' ? 'dealer-management' : 'my-dealers'}">${ico('arrow-left')}${u.role === 'admin' ? 'All dealers' : 'My Dealers'}</a>
    <section class="rm-banner dealer-banner ${d.active ? '' : 'inactive'}">
      <div class="rm-banner-main"><div class="dealer-ico">${ico('store')}</div><div style="min-width:0">
        <div class="rm-badges"><span class="id-chip mono">${esc(d.id)}</span>${d.active ? badge('b-verified', 'Active dealer') : badge('b-mismatch', 'Inactive dealer')}${rm && rm.status !== 'active' ? badge('b-mismatch', 'RM inactive — reassign') : ''}</div>
        <h2>${esc(d.name)}</h2><p class="rm-sub">${esc(d.town)} · ${esc(d.district)} District · ${esc(d.province)} Province</p>
        <div class="rm-contacts"><span>${ico('user-round')}RM: ${rm ? esc(rm.name) : '—'}</span><span>${ico('briefcase')}Sales exec: ${se ? esc(se.name) : '—'}</span><span>${ico('phone')}<a class="tel-banner" href="tel:${esc(telHref(d.phone))}">${esc(d.phone)}</a></span>${d.altPhone ? `<span>${ico('phone')}${esc(d.altPhone)}</span>` : ''}</div>
        <div class="rm-contacts"><span>${ico('map-pin')}${esc(d.address || 'Address not recorded')}</span></div>
      </div></div>
      <div class="rm-banner-actions">
        ${admin ? `<button class="btn" data-dp="edit">${ico('pencil')}Edit Dealer</button>` : ''}
        <a class="btn" href="tel:${esc(telHref(d.phone))}">${ico('phone-call')}Call Dealer</a>
        ${d.mapsUrl && MAPS_RE.test(d.mapsUrl) ? `<a class="btn" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener">${ico('map')}View on Google Maps</a>` : ''}
        ${admin ? `<button class="btn" data-dp="rm">${ico('user-round')}View Assigned RM</button>` : ''}
        <button class="btn" data-dp="alloc">${ico('car')}View Vehicle Allocation</button>
        <button class="btn" data-dp="history">${ico('rotate-ccw-clock')}Reporting History</button>
      </div>
    </section>
    ${u.role === 'rm' ? `<div class="alert-box info" style="margin-bottom:18px">${ico('lock')}<div><b>Read-only.</b> Dealer and vehicle master information is maintained by the Admin. You can submit chassis confirmations, availability and lead counts from your dashboard.</div></div>` : ''}
    <div class="vehicle-cards">${vs.length ? vs.map(vehicleCardHTML).join('') : `<div class="card">${emptyCar('No vehicle allocated yet', 'This dealer has no promotional vehicle at the moment.', admin ? `<button class="btn primary" data-dp="allocate">${ico('car')}Allocate Vehicle</button>` : '')}</div>`}</div>
    <div class="tabs" role="tablist" aria-label="Dealer profile sections">${DEALER_TABS.map(([k, l, i]) => `<button role="tab" id="dtab-${k}" aria-selected="${k === tab}" aria-controls="dTabPanel" tabindex="${k === tab ? 0 : -1}" class="${k === tab ? 'on' : ''}" data-dtab="${k}">${ico(i)}${l}</button>`).join('')}</div>
    <section class="tab-panel" id="dTabPanel" role="tabpanel"></section>`;
  icons(page);
  page.addEventListener('click', (e) => {
    const t = e.target.closest('[data-dtab]'); if (t) { showDealerTab(d, t.dataset.dtab); return; }
    const a = e.target.closest('[data-dp]'); if (!a) return;
    const k = a.dataset.dp;
    if (k === 'edit') openDealerForm(d.id);
    if (k === 'rm') openRmProfile(d.rmId);
    if (k === 'alloc') { if (u.role === 'admin') { netUI.vehicle.f = { ...NF_DEFAULT, q: d.id }; go('vehicle-allocation'); } else { showDealerTab(d, 'vehicles'); $('#dTabPanel').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); } }
    if (k === 'history') { showDealerTab(d, 'leads'); $('#dTabPanel').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); }
    if (k === 'allocate') openAllocateForm(d.id);
  });
  $('.tabs', page).addEventListener('keydown', (e) => {
    if (!['ArrowRight', 'ArrowLeft'].includes(e.key)) return; e.preventDefault();
    const bs = $$('[data-dtab]', page); const i = bs.indexOf(document.activeElement); const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + bs.length) % bs.length; bs[n].focus(); showDealerTab(d, bs[n].dataset.dtab);
  });
  showDealerTab(d, tab);
}
function showDealerTab(d, tab) {
  state.dealerTab = tab;
  $$('[data-dtab]').forEach((b) => { const on = b.dataset.dtab === tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  const panel = $('#dTabPanel'); panel.setAttribute('aria-labelledby', `dtab-${tab}`); panel.classList.remove('enter'); void panel.offsetWidth; panel.classList.add('enter');
  Charts.destroyAll();
  const vs = Data.vehiclesOf([d.id]); const rm = Data.rm(d.rmId); const se = Data.se(d.seId);
  const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const holder = (title, sub, inner) => `<section class="card"><div class="card-head"><div><h3>${title}</h3><p>${sub}</p></div></div>${inner}</section>`;
  if (tab === 'overview') {
    panel.innerHTML = `<div class="grid g-2" style="margin:0">
      ${card('Dealer Information', '', kv([['Dealer ID', `<span class="mono">${esc(d.id)}</span>`], ['Business name', esc(d.name)], ['Town', esc(d.town)], ['District / Province', `${esc(d.district)} · ${esc(d.province)}`], ['Address', esc(d.address || '—')], ['Telephone', telLink(d.phone)], ['Alternative contact', d.altPhone ? telLink(d.altPhone) : '—'], ['Contact person', esc(d.contactPerson || '—')], ['Email', esc(d.email || '—')], ['Google Maps', d.mapsUrl && MAPS_RE.test(d.mapsUrl) ? `<a class="link-inline" href="${esc(d.mapsUrl)}" target="_blank" rel="noopener">Open link</a>` : '—'], ['Status', d.active ? badge('b-verified', 'Active') : badge('b-neutral', 'Inactive')], ['Remarks', esc(d.remarks || '—')]]))}
      ${card('Regional Allocation', '', kv([['Regional Manager', rm ? `${esc(rm.name)} <span class="mono muted">${rm.id}</span>${rm.status !== 'active' ? ` ${badge('b-mismatch', 'Inactive')}` : ''}` : '—'], ['Sales executive', esc(se ? se.name : '—')], ['Assigned since', dDate((Data.assignmentOf(d.id) || {}).from)], ['Vehicles allocated', String(vs.length)], ['Registered', colomboDate(d.createdAt)], ['Last updated', `${colomboDate(d.updatedAt)} ${colomboTime(d.updatedAt)}`]]))}</div>`;
  } else if (tab === 'vehicles') {
    panel.innerHTML = holder('Allocated Vehicles', 'Allocation history for this dealer · VA IDs', '<div id="dpAl"></div>');
    const rows = Data.allocationsOfDealer(d.id).map((a) => ({ a, v: Data.vehicle(a.vehicleId) }));
    if (!rows.length) $('#dpAl').innerHTML = `<div class="card-body">${emptyState('car', 'No allocations', 'No vehicle has been allocated to this dealer.')}</div>`;
    else DataTable('dpAl', { columns: [
      { key: 'id', label: 'Allocation ID', value: (r) => r.a.id, render: (r) => `<span class="mono">${r.a.id}</span>` },
      { key: 'model', label: 'Model', value: (r) => Data.model(r.v.modelId).name }, { key: 'colour', label: 'Colour', value: (r) => colourInfo(r.v.colourId).name, render: (r) => colourChip(r.v.colourId) },
      { key: 'ch', label: 'Chassis Number', value: (r) => r.v.chassis, render: (r) => chassisCell(r.v.chassis) },
      { key: 'del', label: 'Delivery Date', value: (r) => r.a.deliveryDate, render: (r) => dDate(r.a.deliveryDate) },
      { key: 'from', label: 'Allocated From', value: (r) => r.a.from, render: (r) => dDate(r.a.from) }, { key: 'to', label: 'Allocated To', value: (r) => r.a.to || '', render: (r) => (r.a.to ? dDate(r.a.to) : 'Current') },
      { key: 'st', label: 'Status', value: (r) => r.a.status, render: (r) => badge(r.a.to ? 'b-neutral' : 'b-verified', r.a.status) },
    ], rows, pageSize: 8, striped: true, search: false });
  } else if (tab === 'verification') {
    const rows = []; Object.keys(DB.verifications).sort().reverse().forEach((day) => vs.forEach((v) => { const rec = DB.verifications[day][v.id]; if (rec) rows.push({ day, v, rec }); }));
    panel.innerHTML = holder('Daily Verification', 'Yes / No availability checks with the date and time captured automatically', '<div id="dpVer"></div>');
    if (!rows.length) $('#dpVer').innerHTML = `<div class="card-body">${awaitingData('Awaiting Daily Verification', 'Verification records will appear here once the Regional Manager starts confirming this dealer’s vehicle daily. The full verification module is planned for the next phase.')}</div>`;
    else DataTable('dpVer', { columns: [
      { key: 'day', label: 'Date', value: (x) => x.day, render: (x) => dDate(x.day) }, { key: 'ch', label: 'Chassis', value: (x) => x.v.chassis, render: (x) => `<span class="mono">${esc(x.v.chassis)}</span>` },
      { key: 'col', label: 'Colour', value: (x) => colourInfo(x.v.colourId).name, render: (x) => colourChip(x.v.colourId) },
      { key: 's', label: 'Status', value: (x) => x.rec.status, render: (x) => statusBadge(x.rec.status) }, { key: 'n', label: 'RM notes', value: (x) => x.rec.note || '', render: (x) => noteCell(x.rec) },
      { key: 'at', label: 'Checked at', value: (x) => x.rec.at, render: (x) => checkedCell(x.rec) }, { key: 'by', label: 'Checked by', value: (x) => (Data.rm(x.rec.by) || { name: 'Admin' }).name },
    ], rows, pageSize: 10, striped: true, search: false });
  } else if (tab === 'leads') {
    const recs = Object.entries(DB.leads[d.id] || {}).filter(([, r]) => r).sort((a, b) => (a[0] < b[0] ? 1 : -1));
    panel.innerHTML = holder('Lead Performance', 'Daily lead counts from Lead Management · one record per day', '<div id="dpLead"></div>');
    if (!recs.length) $('#dpLead').innerHTML = `<div class="card-body">${awaitingData()}</div>`;
    else DataTable('dpLead', { columns: [
      { key: 'day', label: 'Reporting Date', value: (x) => x[0], render: (x) => fmtDate(x[0], { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) },
      { key: 'c', label: 'Leads', value: (x) => x[1].c, render: (x) => `<b class="num lm-n ${x[1].c === 0 ? 'zero' : 'submitted'}">${x[1].c}</b>` },
      { key: 's', label: 'Status', value: (x) => (x[1].c === 0 ? 1 : 0), render: (x) => leadBadge(x[1].c === 0 ? 'zero' : 'submitted') },
      { key: 'by', label: 'Submitted By', value: (x) => userLabel(x[1].by, x[1].byName), render: (x) => `${esc(userLabel(x[1].by, x[1].byName))}<small class="muted" style="display:block">${fullStamp(x[1].at)}</small>` },
      { key: 'm', label: 'Last Modified', value: (x) => x[1].mat || x[1].at, render: (x) => (x[1].mat && x[1].mat !== x[1].at ? `${esc(userLabel(x[1].mby, x[1].mbyName))}<small class="muted" style="display:block">${fullStamp(x[1].mat)}</small>` : '<span class="muted">—</span>') },
    ], rows: recs, pageSize: 10, defaultSort: 'day', defaultDir: -1, striped: true, search: false });
  } else if (tab === 'assign') {
    const rows = DB.assignments.filter((a) => a.dealerId === d.id).sort((a, b) => (a.from < b.from ? 1 : -1));
    panel.innerHTML = holder('RM Assignment History', 'Effective-dated — reassignment never rewrites historical attribution', '<div id="dpAs"></div>');
    DataTable('dpAs', { columns: [
      { key: 'id', label: 'Assignment', value: (a) => a.id, render: (a) => `<span class="mono">${a.id}</span>` }, { key: 'rm', label: 'Regional Manager', value: (a) => (Data.rm(a.rmId) || {}).name || a.rmId, render: (a) => `${esc((Data.rm(a.rmId) || {}).name || a.rmId)} <span class="mono muted">${esc(a.rmId)}</span>` },
      { key: 'se', label: 'Sales Executive', value: (a) => (Data.se(a.seId) || {}).name || '', render: (a) => esc((Data.se(a.seId) || {}).name || '—') },
      { key: 'from', label: 'From', value: (a) => a.from, render: (a) => dDate(a.from) }, { key: 'to', label: 'To', value: (a) => a.to || '', render: (a) => (a.to ? dDate(a.to) : badge('b-verified', 'Current')) },
      { key: 'r', label: 'Reason', value: (a) => a.reason, render: (a) => `<span class="wrap">${esc(a.reason || '—')}</span>` },
    ], rows, pageSize: 8, striped: true, search: false });
  } else if (tab === 'moves') {
    const ids = new Set([...vs.map((v) => v.id), ...Data.allocationsOfDealer(d.id).map((a) => a.vehicleId)]);
    const rows = DB.movements.filter((m) => ids.has(m.vehicleId)).sort((a, b) => (a.date < b.date ? 1 : -1));
    panel.innerHTML = holder('Vehicle Movement History', 'Physical movements · transfers and recalls arrive in a later phase', '<div id="dpMv"></div>');
    if (!rows.length) $('#dpMv').innerHTML = `<div class="card-body">${emptyState('arrow-left-right', 'No movements recorded', 'Initial allocations and future transfers appear here.')}</div>`;
    else DataTable('dpMv', { columns: [
      { key: 'date', label: 'Date', value: (m) => m.date, render: (m) => dDate(m.date) }, { key: 'type', label: 'Type', value: (m) => m.type },
      { key: 'v', label: 'Vehicle', value: (m) => (Data.vehicle(m.vehicleId) || {}).chassis || m.vehicleId, render: (m) => { const v = Data.vehicle(m.vehicleId); return v ? `${colourChip(v.colourId)} <span class="mono">${esc(v.chassis)}</span>` : esc(m.vehicleId); } },
      { key: 'route', label: 'From → To', value: (m) => `${m.from} → ${m.to}`, render: (m) => `${esc(m.from)} <span class="muted">→</span> ${esc(m.to)}` }, { key: 'st', label: 'Status', value: (m) => m.status, render: (m) => badge(m.status === 'Completed' ? 'b-verified' : 'b-transferred', m.status) },
    ], rows, pageSize: 8, striped: true, search: false });
  } else if (tab === 'activity') {
    panel.innerHTML = holder('Activity Log', 'Activity record · Asia/Colombo time', '<div id="dpAct"></div>');
    DataTable('dpAct', { columns: logColumns(false, true), rows: DB.activity.filter((a) => a.dealerId === d.id), pageSize: 10, defaultSort: 'id', defaultDir: -1, striped: true, compact: true, emptyTitle: 'No activity yet', emptyText: 'Changes to this dealer will be recorded here.' });
  }
  icons(panel);
}

/* =====================================================================
   15. PHASE 03 — VEHICLE ALLOCATION · RM ALLOCATION · RM NETWORK PAGES ·
       WORKBOOK IMPORT / EXPORT
   ===================================================================== */
function datasetBanner() {
  const admin = state.user.role === 'admin' && !state.user.preview;
  if (!DB.dealers.length) return `<div class="ds-banner demo">${ico('upload')}<div><b>No campaign data yet.</b> ${admin ? 'Import the KAIYI eVibe campaign workbook to load the dealers, Regional Managers and vehicles.' : 'Your Admin has not loaded the campaign data yet.'}</div>${admin ? `<button class="btn sm primary" data-dm-import>${ico('upload')}Import campaign workbook</button>` : ''}</div>`;
  return `<div class="ds-banner campaign">${ico('database')}<div><b>Campaign data</b> · imported from the campaign workbook.</div>${admin ? '<button class="btn sm" data-go="admin-settings">Data settings</button>' : ''}</div>`;
}

/* ===================== VEHICLE ALLOCATION REGISTER ===================== */
function renderVehicleAlloc(page) {
  const ui = netUI.vehicle; const admin = state.user.role === 'admin' && !state.user.preview;
  const mf = moduleRmFilter(); if (mf) ui.f = { ...NF_DEFAULT, rm: mf };
  page.innerHTML = `
    ${pageHead({ eyebrow: 'OPERATIONS · ADMIN ONLY', icon: 'car', title: 'Vehicle Allocation Register', sub: 'Initial campaign deployment of Kaiyi E04 (E-Vibe) vehicles — the chassis number is each vehicle’s permanent identity.',
      actions: `<button class="btn" data-va="export">${ico('download')}Export Register</button><button class="btn" data-go="admin-settings">${ico('palette')}Colour Master</button>${admin ? `<button class="btn accent" data-va="allocate">${ico('plus')}Allocate Vehicle</button>` : ''}` })}
    ${datasetBanner()}
    <div class="kpi-grid k6" id="vaKpis"></div>
    <div id="vaAgeing"></div>
    <div class="grid g-2">
      ${card('Vehicle Colour Distribution', 'Click a colour to filter the register', '<div class="donut-wrap"><div class="chart-box sm"><canvas id="cVaCol" role="img" aria-label="Vehicle colour distribution"></canvas><div class="donut-center"><div><b>0</b><span>vehicles</span></div></div></div><div class="legend-list" id="vaColLegend"></div></div>')}
      ${card('Vehicle Deployment Timeline', 'Deliveries per day and cumulative fleet', '<div class="chart-box"><canvas id="cVaTime" role="img" aria-label="Vehicle deployment timeline"></canvas></div>')}
    </div>
    <section class="card rm-filters" id="vaFilters" aria-label="Vehicle filters"></section>
    <section class="card" id="vaCard"><div class="card-head"><div><h3>Allocation Register</h3><p id="vaCount"></p></div>${samplePill()}</div><div id="vaTable"></div></section>
    <div class="alert-box info" style="margin-top:18px">${ico('info')}<div><b>Days Deployed</b> (campaign ageing) counts from the original campaign delivery date and keeps increasing after transfers. <b>Dealer Holding Period</b> restarts when a vehicle moves to a new dealer. Neither is stock ageing, which would need the original stock receipt date. Transfers and recalls are planned for a later phase.</div></div>`;
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-va], [data-va-menu]'); if (!b) return;
    if (b.dataset.va === 'allocate') openAllocateForm();
    if (b.dataset.va === 'export') exportVehicleRegister(filterVehicleRows(DB.dealers, ui.f));
    if (b.dataset.vaMenu) { e.stopPropagation(); const v = Data.vehicle(b.dataset.vaMenu); openMenu(b, [
      { label: 'View Dealer Profile', icon: 'store', run: () => openDealerProfile(v.dealerId || v.removedFrom) },
      { label: 'View Assigned RM', icon: 'user-round', run: () => openRmProfile(Data.dealer(v.dealerId || v.removedFrom).rmId) },
      { label: 'Copy Chassis Number', icon: 'copy', run: () => copyText(v.chassis) },
      ...(admin && !v.removedOn ? [{ sep: true }, { label: 'Update Vehicle Information', icon: 'pencil', run: () => openVehicleEdit(v.id) }, { label: 'Remove from System', icon: 'circle-x', danger: true, run: () => openRemoveVehicle(v.id) }] : []),
    ]); }
  });
  ui.table = DataTable('vaTable', {
    columns: vehicleColumns(admin), rows: [], pageSize: 10, defaultSort: 'aid', striped: true, compact: true, search: false, columnsKey: 'bdcc.vaCols.v2',
    rowKey: (r) => r.v.id, onRowClick: (r) => openDealerProfile(r.d.id), emptyHTML: emptyState('car', 'No vehicles match', 'Adjust or reset the filters.'),
  });
  refreshVehicleAlloc();
}
function vehicleColumns(actions) {
  return [
    { key: 'aid', label: 'Allocation ID', hideable: false, value: (r) => (r.a ? r.a.id : ''), render: (r) => `<span class="mono">${esc(r.a ? r.a.id : '—')}</span>` },
    { key: 'model', label: 'Vehicle Model', value: (r) => Data.model(r.v.modelId).name, defaultHidden: true },
    { key: 'colour', label: 'Vehicle Colour', value: (r) => colourInfo(r.v.colourId).name, render: (r) => colourChip(r.v.colourId) },
    { key: 'chassis', label: 'Chassis Number', hideable: false, value: (r) => r.v.chassis, render: (r) => chassisCell(r.v.chassis) },
    { key: 'dealer', label: 'Dealer Business Name', value: (r) => r.d.name, render: (r) => `<div class="cell-main"><b>${esc(r.d.name)}</b><small>${esc(r.d.id)}</small></div>` },
    { key: 'town', label: 'Dealer Town', value: (r) => r.d.town },
    { key: 'rm', label: 'Regional Manager', value: (r) => (r.rm ? r.rm.name : ''), render: (r) => (r.rm ? `<span class="rm-dot"><i style="background:${r.rm.color}"></i>${esc(r.rm.name)}</span>` : '—') },
    { key: 'se', label: 'Sales Executive', value: (r) => (r.se ? r.se.name : ''), defaultHidden: true },
    { key: 'del', label: 'Delivery Date', value: (r) => r.v.deploymentDate || '', render: (r) => dDate(r.v.deploymentDate) },
    { key: 'dep', label: 'Days Deployed', value: (r) => (r.deployed == null ? -1 : r.deployed), render: (r) => `<span class="num">${daysTxt(r.deployed)}</span>`, csv: (r) => r.deployed, defaultHidden: true },
    { key: 'hold', label: 'Days at Dealer (since delivery)', value: (r) => (r.holding == null ? -1 : r.holding), render: (r) => ageCell(r.holding), csv: (r) => r.holding, search: (r) => (bracketOf(r.holding) || {}).label || '' },
    { key: 'ship', label: 'Shipment Date', value: (r) => r.v.shipmentDate || '', render: (r) => (r.v.shipmentDate ? dDate(r.v.shipmentDate) : '<span class="muted">—</span>') },
    { key: 'age', label: 'Vehicle Ageing (since shipment)', value: (r) => (r.ageing == null ? -1 : r.ageing), render: (r) => ageCell(r.ageing), csv: (r) => r.ageing, search: (r) => (bracketOf(r.ageing) || {}).label || '' },
    { key: 'ast', label: 'Allocation Status', value: (r) => (r.removed ? 'Removed' : r.a ? r.a.status : ''), render: (r) => (r.removed ? `${badge('b-mismatch', 'Removed')}<small class="muted" style="display:block">${dDate(r.v.removedOn)} · ${esc(r.v.removedReason || '')}</small>` : badge(r.a && !r.a.to ? 'b-verified' : 'b-neutral', r.a ? r.a.status : '—')) },
    { key: 'vst', label: 'Verification Status', value: (r) => (r.removed ? '' : STATUS[r.status].label), render: (r) => (r.removed ? '<span class="muted">—</span>' : statusBadge(r.status)) },
    ...(actions !== null ? [{ key: 'actions', label: 'Actions', sortable: false, hideable: false, csv: false, render: (r) => `<button class="btn ghost sm kebab" data-va-menu="${esc(r.v.id)}" aria-haspopup="menu" aria-expanded="false" aria-label="Actions for ${esc(r.v.chassis)}">${ico('ellipsis-vertical')}</button>` }] : []),
  ];
}
function refreshVehicleAlloc(keepFilters = true) {
  const ui = netUI.vehicle; const box = $('#vaFilters');
  if (!keepFilters || !box.dataset.bound || box.dataset.sig !== JSON.stringify(ui.f)) { box.innerHTML = netFiltersHTML(ui.f, DB.dealers, { kind: 'vehicle' }); box.dataset.sig = JSON.stringify(ui.f); bindColourSelects(box); icons(box); }
  bindNetFilters(box, ui, (keep) => refreshVehicleAlloc(keep));
  const rows = filterVehicleRows(DB.dealers, ui.f);
  const all = DB.vehicles.filter((v) => v.dealerId); const t = todayISO();
  const agedK = all.map((v) => Data.shipmentAgeing(v)).filter((x) => x != null); const avg = agedK.length ? sum(agedK) / agedK.length : 0;
  $('#vaKpis').innerHTML = [
    kpi({ label: 'Vehicles Registered', value: DB.vehicles.length, icon: 'car', color: '#08663E', grad: 'var(--grad-northern)', desc: 'Vehicle master (by chassis)', glow: true }),
    kpi({ label: 'Currently Allocated', value: all.length, icon: 'circle-check-big', color: '#10B981', bar: pct(all.length, DB.vehicles.length), desc: `${DB.allocations.filter((a) => !a.to).length} active allocations` }),
    kpi({ label: 'Dealers with Vehicles', value: new Set(all.map((v) => v.dealerId)).size, icon: 'store', color: '#6366F1', desc: `of ${DB.dealers.length} dealers` }),
    kpi({ label: 'Colours in Fleet', value: new Set(all.map((v) => v.colourId)).size, icon: 'palette', color: '#FB7185', desc: `${DB.colours.length} in colour master` }),
    kpi({ label: 'Avg. Vehicle Ageing', value: avg, decimals: 1, suffix: 'days', text: agedK.length ? null : 'Not recorded', icon: 'calendar-clock', color: '#F59E0B', desc: `Since shipment · ${DB.vehicles.filter((v) => v.removedOn).length} removed from system` }),
    kpi({ label: 'Pending Verification Today', value: all.filter((v) => Data.status(v.id, t) === 'pending').length, icon: 'hourglass', color: '#F0440A', grad: 'var(--grad-sunset)', desc: 'Awaiting RM confirmation' }),
  ].join('');
  icons($('#vaKpis')); animateCounters($('#vaKpis'));
  $('#vaAgeing').innerHTML = ageingSectionHTML(all); icons($('#vaAgeing')); bindAgeing($('#vaAgeing'));
  ui.table.setRows(rows);
  $('#vaCount').innerHTML = `Showing <b>${rows.length}</b> of <b>${DB.vehicles.length}</b> vehicles (${all.length} at dealers${DB.vehicles.length - all.length ? `, ${DB.vehicles.length - all.length} removed` : ''}) · click a row for the dealer profile`;
  $('#nfChips', box).innerHTML = netChips(ui.f, rows.length, all.length, 'vehicles'); icons($('#nfChips', box));
  Charts.destroyAll();
  drawColourDonut('cVaCol', '#vaColLegend', rows.filter((r) => !r.removed).map((r) => r.v), (cid) => { ui.f = { ...ui.f, colour: cid }; refreshVehicleAlloc(false); $('#vaCard').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); });
  drawTimeline('cVaTime', rows.filter((r) => !r.removed).map((r) => r.v));
  icons($('#vaCard'));
}
function exportVehicleRegister(rows) {
  if (!rows.length) { toast('Nothing to export', 'No vehicles match the filters.', 'warning'); return; }
  const header = ['Allocation ID', 'Vehicle Model', 'Vehicle Colour', 'Chassis Number', 'Dealer ID', 'Dealer Business Name', 'Dealer Town', 'District', 'Province', 'Regional Manager', 'Sales Executive', 'Delivery Date', 'Days at Dealer (since delivery)', 'Days at Dealer Bracket', 'Shipment Date', 'Vehicle Ageing (since shipment)', 'Vehicle Ageing Bracket', 'Days Deployed', 'Allocation Status', 'Removed On', 'Removal Reason', 'Verification Status (today)'];
  const data = rows.map((r) => [r.a ? r.a.id : '', Data.model(r.v.modelId).name, colourInfo(r.v.colourId).name, r.v.chassis, r.d.id, r.d.name, r.d.town, r.d.district, r.d.province, r.rm ? r.rm.name : '', r.se ? r.se.name : '', r.v.deploymentDate, r.holding ?? '', (bracketOf(r.holding) || {}).label || '', r.v.shipmentDate || '', r.ageing ?? '', (bracketOf(r.ageing) || {}).label || '', r.deployed ?? '', r.removed ? 'Removed' : r.a ? r.a.status : '', r.v.removedOn || '', r.v.removedReason || '', r.removed ? '' : STATUS[r.status].label]);
  exportTable(`vehicle-allocation-register-${todayISO()}`, 'Vehicle Allocations', header, data, hasXLSX() ? 'xlsx' : 'csv', `${data.length} vehicle allocations exported.`).then((ok) => { if (ok) { Data.log({ action: 'Master data exported', next: `Vehicle allocation register · ${data.length} record(s)`, remarks: hasXLSX() ? 'XLSX' : 'CSV' }); Data.save(); } });
}

/* ===================== RM ALLOCATION ===================== */
function rmAllocStats(r) {
  const ds = Data.dealersOfRm(r.id); const vs = Data.vehiclesOf(ds.map((d) => d.id)); const t = todayISO(); const cov = Data.rmCoverage(r.id);
  let last = null;
  ds.forEach((d) => Object.entries(DB.leads[d.id] || {}).forEach(([day, rec]) => { if (rec && (!last || day > last.day)) last = { day }; }));
  if (last) last.count = sum(ds.map((d) => Data.lead(d.id, last.day).count));
  const comp = compliance(ds, vs, t);
  return { ds, vs, cov, pending: vs.filter((v) => Data.status(v.id, t) === 'pending').length, last, comp };
}
function renderRmAllocation(page) {
  state.raSel = new Set(state.reassignPick || []); state.reassignPick = null;
  page.innerHTML = `
    ${pageHead({ eyebrow: 'MASTER DATA · ADMIN ONLY', icon: 'network', title: 'RM Allocation', sub: 'Assign and reassign dealers to Regional Managers. Reassignment changes responsibility only — it is never a physical vehicle transfer, and history stays with the previous RM.',
      actions: `<button class="btn" data-go="rm-management">${ico('users')}RM Management</button><button class="btn" data-go="dealer-management">${ico('store')}Dealer Management</button>` })}
    ${datasetBanner()}
    <div id="raAlert"></div>
    <div class="section-title"><h3>RM Distribution Overview</h3><p>Current assignments · today’s verification and compliance</p></div>
    <div class="ra-cards" id="raCards"></div>
    <section class="card" id="raCard"><div class="card-head"><div><h3>Reassign Dealers</h3><p>Select one or more dealers, choose the new RM, an effective date and a reason, then preview.</p></div></div>
      <div class="card-body ra-body">
        <div class="ra-left"><div class="ra-tools"><label class="tsearch grow">${ico('search')}<span class="sr-only">Search dealers</span><input type="search" id="raQ" placeholder="Search dealers…" /></label>
          <select class="select" id="raFrom" aria-label="Filter by current RM"><option value="all">All current RMs</option></select></div>
          <div class="table-scroll ra-scroll"><table class="dt striped compact" id="raList"></table></div></div>
        <div class="ra-right">
          <div class="control"><label for="raTo">New Regional Manager</label><select class="select" id="raTo"><option value="">Select active RM…</option></select></div>
          <div class="control"><label for="raEff">Effective date</label><input class="text-input" type="date" id="raEff" value="${todayISO()}" max="${todayISO()}" /></div>
          <div class="control"><label for="raWhy">Reason for reassignment</label><textarea class="text-input" id="raWhy" rows="3" placeholder="e.g. Territory realignment"></textarea></div>
          <div class="ra-selected" id="raSelected"></div>
          <button class="btn primary" id="raPreview" disabled>${ico('eye')}Preview reassignment</button>
          <p class="hint">${ico('info', 'style="width:13px;height:13px;vertical-align:-2px"')} Vehicles stay at the same dealer. Leads and verifications already recorded remain attributed to the RM who was responsible at the time.</p>
        </div></div></section>
    <section class="card" style="margin-top:18px"><div class="card-head"><div><h3>Assignment History</h3><p>Every RM-to-dealer assignment with effective dates</p></div></div><div id="raHist"></div></section>`;
  icons(page);
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ra-pick], [data-rm-prof]'); if (!b) return;
    if (b.dataset.raPick) { state.raSel = new Set(Data.dealersOfRm(b.dataset.raPick).map((d) => d.id)); $('#raFrom').value = b.dataset.raPick; drawRaList(); $('#raCard').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth' }); }
    if (b.dataset.rmProf) openRmProfile(b.dataset.rmProf);
  });
  $('#raQ').addEventListener('input', debounce(drawRaList, 120));
  $('#raFrom').addEventListener('change', drawRaList);
  $('#raList').addEventListener('change', (e) => {
    const cb = e.target; if (cb.matches('[data-all]')) { $$('#raList tbody input[type=checkbox]').forEach((x) => { x.checked = cb.checked; (cb.checked ? state.raSel.add(x.value) : state.raSel.delete(x.value)); }); }
    else if (cb.matches('input[type=checkbox]')) (cb.checked ? state.raSel.add(cb.value) : state.raSel.delete(cb.value));
    drawRaSelected();
  });
  ['raTo', 'raWhy', 'raEff'].forEach((id) => $(`#${id}`).addEventListener('input', drawRaSelected));
  $('#raTo').addEventListener('change', drawRaSelected);
  $('#raPreview').onclick = previewReassign;
  refreshRmAllocation();
}
function refreshRmAllocation() {
  const orphans = Data.orphanDealers();
  $('#raAlert').innerHTML = orphans.length ? `<div class="alert-box warn big">${ico('triangle-exclamation-point')}<div><b>${orphans.length} dealer${orphans.length === 1 ? '' : 's'} assigned to inactive RMs</b> need reassignment: ${orphans.map((d) => `${esc(d.name)} (${esc((Data.rm(d.rmId) || {}).name)})`).join(', ')}.</div></div>` : '';
  const rms = [...DB.rms].sort((a, b) => a.seq - b.seq);
  $('#raCards').innerHTML = rms.length ? rms.map((r) => { const s = rmAllocStats(r); return `<article class="ra-card ${r.status !== 'active' ? 'inactive' : ''}" style="--rmc:${r.color}">
      <header>${rmAvatar(r, 'sm')}<div style="min-width:0"><b>${esc(r.name)}</b><small class="mono">${r.id}${r.status !== 'active' ? ' · inactive' : ''}</small></div><button class="btn ghost sm" data-rm-prof="${r.id}" aria-label="Open ${esc(r.name)} profile">${ico('id-card')}</button></header>
      <div class="ra-stats"><div><b class="num">${s.ds.length}</b><small>Dealers</small></div><div><b class="num">${s.vs.length}</b><small>Vehicles</small></div><div><b class="num">${s.pending}</b><small>Pending verif.</small></div><div><b class="num">${s.comp.expected ? `${s.comp.pct}%` : '—'}</b><small>Compliance</small></div></div>
      <dl class="ra-dl"><dt>Provinces</dt><dd>${s.cov.provinces.length ? s.cov.provinces.map((p) => `<span class="chip xs">${esc(p)}</span>`).join(' ') : '—'}</dd><dt>Districts</dt><dd>${s.cov.districts.length ? s.cov.districts.map((p) => `<span class="chip xs">${esc(p)}</span>`).join(' ') : '—'}</dd>
        <dt>Last reported leads</dt><dd>${s.last ? `<b class="num">${s.last.count}</b> <span class="muted">for ${dDate(s.last.day)}</span>` : '<span class="badge b-pending plain">Not reported</span>'}</dd></dl>
      <ul class="ra-dealers">${s.ds.length ? s.ds.map((d) => `<li><button class="link-inline" data-dprof="${esc(d.id)}">${esc(d.name)}</button> <span class="muted">– ${esc(d.town)}</span>${Data.vehiclesOf([d.id]).map((v) => ` ${swatch(v.colourId)}`).join('')}</li>`).join('') : '<li class="muted">No dealers assigned</li>'}</ul>
      ${s.ds.length ? `<button class="btn sm" data-ra-pick="${r.id}">${ico('network')}Reassign these dealers</button>` : ''}</article>`; }).join('') : emptyState('users', 'No Regional Managers', 'Register RMs in RM Management first.');
  $$('#raCards [data-dprof]').forEach((b) => { b.onclick = () => openDealerProfile(b.dataset.dprof); });
  icons($('#raCards'));
  $('#raFrom').innerHTML = `<option value="all">All current RMs</option>${rms.map((r) => `<option value="${r.id}">${esc(r.name)} (${r.id})</option>`).join('')}`;
  $('#raTo').innerHTML = `<option value="">Select active RM…</option>${rms.filter((r) => r.status === 'active').map((r) => `<option value="${r.id}">${esc(r.name)} (${r.id})</option>`).join('')}`;
  drawRaList(); drawRaSelected();
  DataTable('raHist', { columns: [
    { key: 'id', label: 'Assignment', value: (a) => a.id, render: (a) => `<span class="mono">${a.id}</span>` },
    { key: 'dealer', label: 'Dealer', value: (a) => (Data.dealer(a.dealerId) || {}).name || a.dealerId, render: (a) => `<div class="cell-main"><b>${esc((Data.dealer(a.dealerId) || {}).name || a.dealerId)}</b><small>${esc(a.dealerId)}</small></div>` },
    { key: 'rm', label: 'Regional Manager', value: (a) => (Data.rm(a.rmId) || {}).name || a.rmId, render: (a) => `${esc((Data.rm(a.rmId) || {}).name || a.rmId)} <span class="mono muted">${esc(a.rmId)}</span>` },
    { key: 'from', label: 'From', value: (a) => a.from, render: (a) => dDate(a.from) }, { key: 'to', label: 'To', value: (a) => a.to || '9999', render: (a) => (a.to ? dDate(a.to) : badge('b-verified', 'Current')) },
    { key: 'reason', label: 'Reason', value: (a) => a.reason || '', render: (a) => `<span class="wrap">${esc(a.reason || '—')}</span>` },
  ], rows: [...DB.assignments], pageSize: 8, defaultSort: 'from', defaultDir: -1, striped: true, compact: true, searchPlaceholder: 'Search assignments…', exportName: 'rm-assignment-history' });
  renderNav();
}
function drawRaList() {
  const q = ($('#raQ').value || '').toLowerCase(); const from = $('#raFrom').value;
  const ds = DB.dealers.filter((d) => (from === 'all' || d.rmId === from) && (!q || searchHay(d, Data.vehiclesOf([d.id])).includes(q)));
  const allOn = ds.length && ds.every((d) => state.raSel.has(d.id));
  $('#raList').innerHTML = `<thead><tr><th style="width:40px"><span class="th"><input type="checkbox" data-all ${allOn ? 'checked' : ''} aria-label="Select all listed dealers" /></span></th><th><span class="th">Dealer</span></th><th><span class="th">Town</span></th><th><span class="th">Current RM</span></th><th><span class="th">Vehicle</span></th></tr></thead>
    <tbody>${ds.length ? ds.map((d) => { const rm = Data.rm(d.rmId) || {}; const v = Data.vehiclesOf([d.id])[0]; return `<tr><td><input type="checkbox" value="${esc(d.id)}" ${state.raSel.has(d.id) ? 'checked' : ''} aria-label="Select ${esc(d.name)}" /></td><td><div class="cell-main"><b>${esc(d.name)}</b><small>${esc(d.id)}</small></div></td><td>${esc(d.town)}</td><td><span class="rm-dot"><i style="background:${rm.color || '#94A3B8'}"></i>${esc(rm.name || '—')}</span>${rm.status && rm.status !== 'active' ? ' <span class="badge b-mismatch plain">inactive</span>' : ''}</td><td>${v ? colourChip(v.colourId) : '<span class="muted">—</span>'}</td></tr>`; }).join('') : `<tr><td colspan="5">${emptyState('search-x', 'No dealers', 'Try another search.')}</td></tr>`}</tbody>`;
  icons($('#raList'));
}
function drawRaSelected() {
  const n = state.raSel.size; const to = $('#raTo').value; const why = $('#raWhy').value.trim();
  $('#raSelected').innerHTML = n ? `<b>${n}</b> dealer${n === 1 ? '' : 's'} selected${to ? ` → <b>${esc(Data.rm(to).name)}</b>` : ''}` : '<span class="muted">No dealers selected</span>';
  $('#raPreview').disabled = !(n && to && why && $('#raEff').value);
}
function previewReassign() {
  const to = $('#raTo').value; const eff = $('#raEff').value; const why = $('#raWhy').value.trim(); const rm = Data.rm(to);
  if (eff > todayISO()) { toast('Check the date', 'The effective date cannot be in the future.', 'warning'); return; }
  const ds = [...state.raSel].map((id) => Data.dealer(id)).filter(Boolean);
  const moving = ds.filter((d) => d.rmId !== to); const same = ds.filter((d) => d.rmId === to);
  const early = moving.filter((d) => { const a = Data.assignmentOf(d.id); return a && eff < a.from; });
  openModal({
    title: 'Preview reassignment', desc: `${moving.length} dealer${moving.length === 1 ? '' : 's'} → ${esc(rm.name)} (${rm.id}) · effective ${dDate(eff)}`, icon: 'network', tone: 'green', wide: true,
    body: `<div class="table-scroll" style="max-height:300px;border:1px solid var(--border);border-radius:12px"><table class="dt striped compact"><thead><tr><th><span class="th">Dealer</span></th><th><span class="th">Current RM</span></th><th><span class="th">New RM</span></th><th><span class="th">Vehicles</span></th></tr></thead>
      <tbody>${moving.map((d) => `<tr><td><div class="cell-main"><b>${esc(d.name)}</b><small>${esc(d.id)} · ${esc(d.town)}</small></div></td><td>${esc((Data.rm(d.rmId) || {}).name || '—')}</td><td><b>${esc(rm.name)}</b></td><td>${Data.vehiclesOf([d.id]).map((v) => colourChip(v.colourId)).join(' ') || '—'}</td></tr>`).join('')}</tbody></table></div>
      ${same.length ? `<div class="alert-box info">${ico('info')}<div>${same.length} selected dealer${same.length === 1 ? ' is' : 's are'} already assigned to ${esc(rm.name)} and will be skipped.</div></div>` : ''}
      ${early.length ? `<div class="alert-box warn">${ico('triangle-exclamation-point')}<div>The effective date is earlier than the current assignment start for ${early.map((d) => esc(d.name)).join(', ')}. The previous assignment will close on its own start date.</div></div>` : ''}
      <div class="alert-box info">${ico('car')}<div>Vehicles stay at their dealers — this is <b>not</b> a vehicle transfer. Reason: “${esc(why)}”.</div></div>`,
    foot: `<button class="btn" data-close>Back</button><button class="btn primary" id="raGo" ${moving.length ? '' : 'disabled'}>${ico('check')}Confirm reassignment</button>`,
    onMount(el, close) {
      $('#raGo', el).onclick = () => {
        const n = Data.reassignDealers(moving.map((d) => d.id), to, eff, why);
        close(); state.raSel = new Set(); $('#raWhy').value = '';
        toast('Reassignment complete', `${n} dealer${n === 1 ? '' : 's'} now report to ${rm.name}.`);
        refreshRmAllocation();
      };
    },
  });
}

/* ===================== RM PORTAL: MY DEALERS / MY VEHICLES ===================== */
function rmReadOnlyNote() { return `<div class="alert-box info" style="margin-bottom:18px">${ico('lock')}<div><b>Read-only network view.</b> You can see only the dealers assigned to you. Adding or editing dealers, reassigning RMs, allocating vehicles and changing chassis numbers or colours are Admin tasks. Tap a dealer card to open its profile. Daily vehicle checks and lead counts are entered in Daily Verification and Lead Management.</div></div>`; }
function renderMyDealers(page) {
  const u = state.user; const ds = Data.dealersFor(u);
  page.innerHTML = `${pageHead({ eyebrow: `MY NETWORK · ${esc((u.region || '').toUpperCase())}`, icon: 'store', title: 'My Dealers', sub: `${ds.length} dealer${ds.length === 1 ? '' : 's'} assigned to you${u.preview ? ' · Admin preview' : ''}.` })}
    ${rmReadOnlyNote()}
    <div class="rmf-top" style="margin-bottom:16px"><label class="tsearch grow">${ico('search')}<span class="sr-only">Search my dealers</span><input type="search" id="mdQ" placeholder="Search dealer, town, chassis, colour…" /></label></div>
    <div class="my-dealers" id="mdList"></div>`;
  const draw = () => {
    const q = ($('#mdQ').value || '').toLowerCase();
    const list = ds.filter((d) => !q || searchHay(d, Data.vehiclesOf([d.id])).includes(q));
    $('#mdList').innerHTML = list.length ? list.map((d) => { const se = Data.se(d.seId); const vs = Data.vehiclesOf([d.id]); return `<article class="card md-card" data-dcard="${esc(d.id)}" tabindex="0" role="link" aria-label="Open profile of ${esc(d.name)}">
      <div class="md-head"><div style="min-width:0"><span class="id-chip mono">${esc(d.id)}</span><h3>${esc(d.name)}</h3><p class="muted">${esc(d.town)} · ${esc(d.district)}, ${esc(d.province)}</p></div><button class="btn sm" data-dprof="${esc(d.id)}">${ico('store')}Open profile</button></div>
      <dl class="md-dl"><div><dt>Address</dt><dd>${esc(d.address || '—')}</dd></div><div><dt>Telephone</dt><dd>${telLink(d.phone)}</dd></div><div><dt>Sales executive</dt><dd>${esc(se ? se.name : '—')}</dd></div></dl>
      ${vs.length ? `<div class="md-veh">${vs.map((v) => `<div class="md-vrow"><span>${colourChip(v.colourId)}</span><span>${chassisCell(v.chassis)}</span><span><small>Delivered</small>${dDate(v.deploymentDate)}</span><span><small>At dealer</small>${ageCell(Data.holdingDays(v))}</span><span><small>Shipped</small>${v.shipmentDate ? dDate(v.shipmentDate) : '—'}</span><span><small>Vehicle ageing</small>${ageCell(Data.shipmentAgeing(v))}</span><span>${statusBadge(Data.status(v.id, todayISO()))}</span></div>`).join('')}</div>` : '<p class="muted">No vehicle allocated.</p>'}
    </article>`; }).join('') : `<div class="card">${emptyCar(ds.length ? 'No matching dealers' : 'No dealers assigned yet', ds.length ? 'Try another search.' : 'Your Admin will assign dealers to you in RM Allocation.')}</div>`;
    icons($('#mdList'));
  };
  $('#mdQ').addEventListener('input', debounce(draw, 120));
  page.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dprof]'); if (b) { openDealerProfile(b.dataset.dprof); return; }
    const c = e.target.closest('[data-dcard]'); if (!c) return;
    if (e.target.closest('a, button, input, select, textarea, label')) return; // phone link, copy chassis etc. keep their own action
    if (String(window.getSelection && window.getSelection()).trim()) return;  // allow selecting text without navigating
    openDealerProfile(c.dataset.dcard);
  });
  page.addEventListener('keydown', (e) => { const c = e.target.closest && e.target.closest('[data-dcard]'); if (c && e.target === c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openDealerProfile(c.dataset.dcard); } });
  draw();
}
function openDealerExport(getFiltered) {
  const opts = [['all', 'All dealers', () => DB.dealers.map(dealerRow)], ['active', 'Active dealers', () => DB.dealers.filter((d) => d.active).map(dealerRow)], ['filtered', 'Filtered results (current filters)', getFiltered], ['vehicles', 'Vehicle allocation register', null], ['workbook', 'Campaign workbook format (columns A–U)', null]];
  openModal({
    title: 'Export Dealer Master', desc: 'No passwords or credentials are included.', icon: 'download', tone: 'green',
    body: `<div class="radio-list" role="radiogroup" aria-label="Dataset">${opts.map(([k, l, fn], i) => `<label class="opt-row"><input type="radio" name="dxSet" value="${k}" ${i === 0 ? 'checked' : ''} /><span>${l}</span><span class="chip">${fn ? fn().length : k === 'workbook' ? 'A–U' : DB.vehicles.length}</span></label>`).join('')}</div>
      <div class="control"><label>Format</label><div class="seg wide" role="radiogroup" aria-label="Format"><label><input type="radio" name="dxFmt" value="xlsx" ${hasXLSX() ? 'checked' : 'disabled'} /> Excel (.xlsx)</label><label><input type="radio" name="dxFmt" value="csv" ${hasXLSX() ? '' : 'checked'} /> CSV (.csv)</label></div></div>
      ${Data.isCampaign() ? `<div class="alert-box warn">${ico('shield-exclamation-point')}<div>Campaign exports contain actual dealer contacts and chassis numbers. Share them only through approved internal channels.</div></div>` : ''}`,
    foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="dxGo">${ico('download')}Export</button>`,
    onMount(el, close) {
      $('#dxGo', el).onclick = async () => {
        const set = $('input[name=dxSet]:checked', el).value; const f = $('input[name=dxFmt]:checked', el).value; close();
        if (set === 'vehicles') { exportVehicleRegister(DB.vehicles.filter((v) => v.dealerId || v.removedFrom).map(vehicleRow)); return; }
        if (set === 'workbook') { exportWorkbookFormat(); return; }
        const rows = opts.find((o) => o[0] === set)[2]();
        if (!rows.length) { toast('Nothing to export', 'The selected dataset is empty.', 'warning'); return; }
        const header = ['Dealer ID', 'Dealer Business Name', 'Dealer Town', 'Province', 'District', 'Address', 'Telephone Number', 'Alternative Contact', 'Contact Person', 'Email', 'Google Maps Link', 'Regional Manager', 'RM ID', 'Sales Executive', 'Vehicle Model', 'Vehicle Colour', 'Chassis Number', 'Delivery Date', 'Days at Dealer (since delivery)', 'Days at Dealer Bracket', 'Shipment Date', 'Vehicle Ageing (since shipment)', 'Vehicle Ageing Bracket', 'Days Deployed', 'Verification Status (today)', 'Dealer Status', 'Remarks'];
        const data = rows.map((r) => [r.d.id, r.d.name, r.d.town, r.d.province, r.d.district, r.d.address, r.d.phone, r.d.altPhone, r.d.contactPerson, r.d.email, r.d.mapsUrl, r.rm.name, r.d.rmId, r.se ? r.se.name : '', r.v ? Data.model(r.v.modelId).name : '', r.v ? colourInfo(r.v.colourId).name : '', r.v ? r.v.chassis : '', r.v ? r.v.deploymentDate : '', r.v ? Data.holdingDays(r.v) ?? '' : '', r.v ? (bracketOf(Data.holdingDays(r.v)) || {}).label || '' : '', r.v ? r.v.shipmentDate || '' : '', r.v ? Data.shipmentAgeing(r.v) ?? '' : '', r.v ? (bracketOf(Data.shipmentAgeing(r.v)) || {}).label || '' : '', r.v ? Data.daysDeployed(r.v) : '', r.status ? STATUS[r.status].label : '', r.d.active ? 'Active' : 'Inactive', r.d.remarks]);
        const ok = await exportTable(`dealer-master-${set}-${todayISO()}`, 'Dealer Master', header, data, f, `${data.length} dealers · ${f.toUpperCase()}`);
        if (ok) { Data.log({ action: 'Master data exported', next: `Dealer master (${opts.find((o) => o[0] === set)[1]}) · ${data.length} record(s)`, remarks: f.toUpperCase() }); Data.save(); if (state.route === 'dealer-management') netUI.dealer.logTable.setRows(DB.activity.filter((a) => a.dealerId || a.chassis || /dealer|vehicle|import|colour|master data/i.test(a.action))); }
      };
    },
  });
}

/* ===================== CAMPAIGN WORKBOOK IMPORT ===================== */
const WB_FIELDS = [
  ['no', 'No.', ['no', 'number', 'sno']], ['rm', 'Regional Manager', ['regionalmanager', 'rm']], ['se', 'Sales Executive', ['salesexecutive', 'salesexec', 'se']],
  ['province', 'Province', ['province']], ['district', 'District', ['district']], ['town', 'Bike Dealer Town', ['bikedealertown', 'dealertown', 'town']],
  ['name', 'Bike Dealer Business Name', ['bikedealerbusinessname', 'dealerbusinessname', 'businessname', 'dealername']], ['address', 'Bike Dealer Address', ['bikedealeraddress', 'dealeraddress', 'address']],
  ['phone', 'Telephone Number', ['telephonenumber', 'telephone', 'phone', 'contactnumber']], ['delivery', 'Vehicle Delivery Date', ['vehicledeliverydate', 'deliverydate']],
  ['model', 'Vehicle Model', ['vehiclemodel', 'model']], ['colour', 'Colour', ['colour', 'color', 'vehiclecolour', 'vehiclecolor']], ['chassis', 'Chassis Number', ['chassisnumber', 'chassis', 'chassisno']],
  ['shipment', 'Shipment Date', ['shipmentdate', 'shippingdate', 'shipment', 'shipdate']],
  ['date', 'Date', ['date']], ['showroom', 'Vehicle at showroom area or not', ['vehicleatshowroomareaornot']], ['ageing', 'Vehicle Ageing (Days)', ['vehicleageingdays']], ['holding', 'Dealer Holding Period (Days)', ['dealerholdingperioddays']],
  ['leads', 'Lead Count', ['leadcount']], ['prospects', 'Prospect Lead Count', ['prospectleadcount']], ['conversion', 'Conversion', ['conversion']],
];
const WB_REQUIRED = ['rm', 'name', 'town', 'province', 'district'];
function parseDateAny(v) {
  if (v == null || v === '') return null;
  const ok = (y, m, d) => { const dt = new Date(Date.UTC(y, m - 1, d)); return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d ? dt.toISOString().slice(0, 10) : null; };
  if (typeof v === 'number') { if (v > 20000 && v < 80000) return new Date(Math.round((v - 25569) * 86400000)).toISOString().slice(0, 10); return null; }
  if (v instanceof Date && !Number.isNaN(+v)) return v.toISOString().slice(0, 10);
  const s = String(v).trim(); let m;
  if ((m = s.match(/^(\d{4})[.\-/](\d{1,2})[.\-/](\d{1,2})$/))) return ok(+m[1], +m[2], +m[3]);
  const MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };
  if ((m = s.match(/^(\d{1,2})[\s.\-/]+([A-Za-z]{3,9})[\s.\-/,]+(\d{4})$/)) && MON[m[2].toLowerCase().slice(0, 3)]) return ok(+m[3], MON[m[2].toLowerCase().slice(0, 3)], +m[1]);
  if ((m = s.match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/))) return ok(+m[3], +m[2], +m[1]); // day-first (Sri Lanka)
  if (/^\d{5}(\.\d+)?$/.test(s)) return parseDateAny(Number(s));
  return null;
}
const canonModel = (v) => { const k = normKey(v); if (!k) return null; if (/e04|evibe|kaiyie04/.test(k)) return 'KY-E04'; const m = DB.models.find((x) => normKey(x.name) === k || normKey(x.short) === k || normKey(x.id) === k); return m ? m.id : null; };
const cellText = (v) => (v == null ? '' : String(v).replace(/\u00A0/g, ' ').trim().replace(/\s+/g, ' '));
function phoneText(v) { if (typeof v === 'number') { const s = String(Math.round(v)); return s.length === 9 ? `0${s}` : s; } return cellText(v); }

async function readWorkbook(file) {
  const name = file.name.toLowerCase();
  if (!/\.(xlsx|xls|csv)$/.test(name)) throw new Error('Please choose an .xlsx, .xls or .csv file.');
  if (file.size > 8 * 1024 * 1024) throw new Error('File is larger than 8 MB.');
  if (hasXLSX()) { const wb = window.XLSX.read(await file.arrayBuffer(), { type: 'array', raw: true, cellDates: false, cellText: true }); return { name: file.name, sheets: wb.SheetNames, get: (s) => window.XLSX.utils.sheet_to_json(wb.Sheets[s], { header: 1, defval: '', raw: true, blankrows: false }) }; }
  if (!name.endsWith('.csv')) throw new Error('Excel files need the SheetJS library, which could not be loaded. Save the workbook as CSV and try again.');
  const aoa = parseCSV((await file.text()).replace(/^\uFEFF/, ''));
  return { name: file.name, sheets: ['CSV'], get: () => aoa };
}
function detectColumns(aoa) {
  let best = { idx: -1, map: {}, score: 0 };
  aoa.slice(0, 15).forEach((row, i) => {
    const map = {}; row.forEach((c, j) => { const k = normKey(c); const f = WB_FIELDS.find(([, , keys]) => keys.includes(k)); if (f && map[f[0]] == null) map[f[0]] = j; });
    const score = Object.keys(map).length; if (score > best.score) best = { idx: i, map, score };
  });
  return best;
}
function validateWorkbook(aoa, det, mode) {
  const rows = aoa.slice(det.idx + 1).map((r, i) => ({ line: det.idx + i + 2, r })).filter(({ r }) => r.some((c) => cellText(c)));
  const get = (r, k) => (det.map[k] == null ? '' : r[det.map[k]]);
  const seenCh = new Map(); const seenDealer = new Map(); const rmMap = new Map(); const unknownColours = new Set();
  const out = rows.map(({ line, r }) => {
    const x = { line, errs: [], warns: [], notes: [] };
    x.rmName = cellText(get(r, 'rm')); x.seName = cellText(get(r, 'se')); x.name = cellText(get(r, 'name')); x.town = cellText(get(r, 'town')); x.address = cellText(get(r, 'address'));
    x.phone = phoneText(get(r, 'phone')); x.provinceRaw = cellText(get(r, 'province')); x.districtRaw = cellText(get(r, 'district'));
    x.province = canonProvince(x.provinceRaw); x.district = canonDistrict(x.districtRaw);
    x.chassis = normChassis(get(r, 'chassis')); x.colourName = cellText(get(r, 'colour')); x.modelRaw = cellText(get(r, 'model')); x.deliveryRaw = get(r, 'delivery');
    const missing = WB_REQUIRED.filter((k) => !cellText(get(r, k))).map((k) => WB_FIELDS.find((f) => f[0] === k)[1]);
    if (missing.length) x.errs.push(`Missing: ${missing.join(', ')}`);
    if (x.provinceRaw && !x.province) x.errs.push(`Unknown province “${x.provinceRaw}”`);
    if (x.districtRaw && !x.district) x.errs.push(`Unknown district “${x.districtRaw}”`);
    if (x.province && x.district && !SL_GEO[x.province].includes(x.district)) x.warns.push(`${x.district} is listed under ${provinceOf(x.district)} Province, not ${x.province}`);
    if (x.district && normKey(x.districtRaw) !== normKey(x.district)) x.notes.push(`District “${x.districtRaw}” recorded as ${x.district}`);
    if (x.phone && !phoneOk(x.phone)) x.warns.push(`Telephone “${x.phone}” is not a standard Sri Lankan number (kept as entered)`);
    if (!x.phone) x.warns.push('No telephone number');
    // vehicle
    x.hasVehicle = !!(x.chassis || x.colourName || x.modelRaw || cellText(x.deliveryRaw));
    if (x.hasVehicle) {
      if (!x.chassis) x.errs.push('Chassis number missing');
      else if (!CHASSIS_RE.test(x.chassis)) x.errs.push(`Chassis “${x.chassis}” must be 17 letters/digits (has ${x.chassis.length})`);
      x.modelId = canonModel(x.modelRaw || 'KAIYI E04'); if (!x.modelId) x.errs.push(`Unknown vehicle model “${x.modelRaw}”`);
      const col = Data.colourByName(x.colourName); x.colourId = col ? col.id : null;
      if (!x.colourName) x.errs.push('Vehicle colour missing'); else if (!col) { x.unknownColour = true; unknownColours.add(x.colourName); }
      x.delivery = parseDateAny(x.deliveryRaw);
      x.shipmentRaw = get(r, 'shipment'); x.shipment = parseDateAny(x.shipmentRaw);
      if (cellText(x.shipmentRaw) && !x.shipment) x.errs.push(`Shipment date “${cellText(x.shipmentRaw)}” is not a recognised date`);
      else if (x.shipment && x.shipment > todayISO()) x.errs.push(`Shipment date ${x.shipment} is in the future`);
      else if (x.shipment && x.delivery && x.shipment > x.delivery) x.errs.push(`Shipment date ${x.shipment} is after the delivery date ${x.delivery}`);
      if (det.map.shipment != null && !x.shipment && !x.errs.length) x.warns.push('No shipment date — vehicle ageing will show “Not recorded”');
      if (!x.delivery) x.errs.push(`Delivery date “${cellText(x.deliveryRaw)}” is not a recognised date`);
      else if (x.delivery > todayISO()) x.errs.push(`Delivery date ${x.delivery} is in the future`);
      if (x.chassis && CHASSIS_RE.test(x.chassis)) {
        if (seenCh.has(x.chassis)) x.errs.push(`Duplicate chassis in this file (row ${seenCh.get(x.chassis)})`); else seenCh.set(x.chassis, line);
      }
    }
    // operational columns are not imported in this phase; blank = not reported
    const ops = ['date', 'showroom', 'leads', 'prospects', 'conversion'].filter((k) => cellText(get(r, k)));
    if (ops.length) x.notes.push('Lead / verification columns are not imported here — they will come from daily reporting');
    // RM mapping by permanent ID (match existing by name, else create)
    if (x.rmName) {
      const key = normKey(x.rmName);
      if (!rmMap.has(key)) {
        const exact = DB.rms.filter((rm) => normKey(rm.name) === key); const first = DB.rms.filter((rm) => normKey(rm.name.split(' ')[0]) === key);
        const m = exact.length === 1 ? exact[0] : (!exact.length && first.length === 1 ? first[0] : null);
        rmMap.set(key, m ? { name: x.rmName, id: m.id, existing: m, inactive: m.status !== 'active' } : { name: x.rmName, id: null, create: true, ambiguous: exact.length > 1 || first.length > 1 });
      }
      const rm = rmMap.get(key); if (rm.inactive) x.warns.push(`${rm.existing.name} (${rm.id}) is inactive — dealer will be flagged for reassignment`);
    }
    // dealer duplicates (name + town, or same address) — repeated phone numbers are NOT treated as duplicates
    const dkey = `${normKey(x.name)}|${normKey(x.town)}`;
    if (x.name && x.town) { if (seenDealer.has(dkey) && !x.hasVehicle) x.errs.push(`Duplicate dealer in this file (row ${seenDealer.get(dkey)})`); else if (!seenDealer.has(dkey)) seenDealer.set(dkey, line); }
    x.existing = DB.dealers.find((d) => normKey(d.name) === normKey(x.name) && normKey(d.town) === normKey(x.town)) || null;
    if (!x.existing && x.address) { const sim = DB.dealers.find((d) => d.address && normKey(d.address) === normKey(x.address)); if (sim) x.warns.push(`Same address as ${sim.id} · ${sim.name} — possible duplicate`); }
    // existing vehicle
    if (x.chassis && CHASSIS_RE.test(x.chassis)) {
      const v = Data.vehicleByChassis(x.chassis);
      if (v && v.dealerId && (!x.existing || v.dealerId !== x.existing.id)) x.errs.push(`Chassis already allocated to ${v.dealerId} · ${Data.dealer(v.dealerId).name}`);
      x.vehicleExisting = v || null;
    }
    // decide action
    x.diffs = [];
    if (x.existing) {
      const d = x.existing; const rmId = rmMap.get(normKey(x.rmName)) ? rmMap.get(normKey(x.rmName)).id : null; const se = Data.se(d.seId);
      const cmp = [['address', 'Address', d.address, x.address], ['phone', 'Telephone', d.phone, x.phone], ['province', 'Province', d.province, x.province], ['district', 'District', d.district, x.district], ['se', 'Sales executive', se ? se.name : '', x.seName], ['rm', 'Regional Manager', (Data.rm(d.rmId) || {}).name || '', rmId ? Data.rm(rmId).name : x.rmName]];
      cmp.forEach(([k, l, a, b]) => { if (b && normKey(a) !== normKey(b)) x.diffs.push({ k, l, a, b, use: mode === 'update' || !a, fill: !a }); });
      if (x.vehicleExisting && x.vehicleExisting.dealerId === d.id) {
        const v = x.vehicleExisting;
        if (x.colourId && x.colourId !== v.colourId) x.diffs.push({ k: 'colour', l: 'Vehicle colour', a: colourInfo(v.colourId).name, b: x.colourName, use: mode === 'update' });
        if (x.delivery && x.delivery !== v.deploymentDate) x.diffs.push({ k: 'delivery', l: 'Delivery date', a: v.deploymentDate, b: x.delivery, use: mode === 'update' });
        if (x.shipment && x.shipment !== (v.shipmentDate || '')) x.diffs.push({ k: 'shipment', l: 'Shipment date', a: v.shipmentDate || '', b: x.shipment, use: mode === 'update' || !v.shipmentDate, fill: !v.shipmentDate });
      }
    }
    const newVehicle = x.hasVehicle && x.chassis && !(x.vehicleExisting && x.existing && x.vehicleExisting.dealerId === x.existing.id);
    if (x.errs.length) x.action = 'reject';
    else if (!x.existing) x.action = 'new';
    else if (mode === 'add') x.action = newVehicle ? 'vehicle' : x.diffs.some((df) => df.fill) ? 'update' : 'duplicate';
    else if (x.diffs.length || newVehicle) x.action = mode === 'merge' && x.diffs.some((df) => !df.fill) ? 'conflict' : 'update';
    else x.action = 'duplicate';
    x.newVehicle = newVehicle;
    return x;
  });
  return { rows: out, rmMap, unknownColours: [...unknownColours] };
}
function openDealerImport() {
  if (state.user.role !== 'admin' || state.user.preview) return;
  const st = { wb: null, sheet: null, aoa: null, det: null, mode: 'add', res: null, addColours: true, carry: true };
  const userRms = Data.isCampaign() ? [] : DB.rms.filter((r) => !r.sample);
  openModal({
    title: 'Import Dealers & Vehicle Allocations', desc: 'Excel (.xlsx / .xls) or CSV · recognises the KAIYI eVibe campaign workbook layout automatically', icon: 'upload', tone: 'green', wide: true,
    body: '<div id="wiBody"></div>', foot: '<div id="wiFoot" class="imp-foot"></div>',
    onMount(el, close) {
      const body = $('#wiBody', el); const foot = $('#wiFoot', el);
      const steps = (n) => `<ol class="wi-steps">${['Upload', 'Worksheet & columns', 'Validate & preview', 'Import'].map((s, i) => `<li class="${i < n ? 'done' : i === n ? 'now' : ''}">${s}</li>`).join('')}</ol>`;
      const s1 = (err = '') => {
        body.innerHTML = `${steps(0)}
          ${Data.isCampaign() ? `<div class="alert-box info">${ico('database')}<div>Importing into the <b>Campaign dataset</b> (${DB.dealers.length} dealers, ${DB.vehicles.length} vehicles). Existing records are never overwritten without your choice below.</div></div>`
            : `<div class="alert-box warn">${ico('database')}<div><b>Controlled migration:</b> importing the campaign workbook creates a separate <b>Campaign dataset</b> and switches the app to it. Regional Managers are matched by name or created with a permanent RM ID — no employee numbers, emails or other personal details are invented.</div></div>
              ${userRms.length ? `<label class="check" style="color:var(--text)"><input type="checkbox" id="wiCarry" checked /> Copy the ${userRms.length} Regional Manager${userRms.length === 1 ? '' : 's'} you registered (${userRms.map((r) => esc(r.name)).join(', ')}) into the Campaign dataset so they can be matched</label>` : ''}`}
          <label class="dropzone" id="wiDz"><input type="file" id="wiFile" accept=".xlsx,.xls,.csv" class="sr-only" />${ico('cloud-upload')}<b>Choose the workbook or drop it here</b><span>e.g. 12-18_KAIYI eVibe.xlsx</span></label>
          ${err ? `<div class="alert-box warn">${ico('octagon-x')}<div>${esc(err)}</div></div>` : ''}
          `;
        foot.innerHTML = '<button class="btn" data-close>Cancel</button>'; icons(el); $$('[data-close]', foot).forEach((b) => { b.onclick = close; });
        const handle = async (file) => { if (!file) return; try { st.wb = await readWorkbook(file); st.sheet = st.wb.sheets.includes('Sheet1') ? 'Sheet1' : st.wb.sheets[0]; if ($('#wiCarry', el)) st.carry = $('#wiCarry', el).checked; s2(); } catch (e2) { s1(e2.message); } };
        $('#wiFile', el).onchange = (e) => handle(e.target.files[0]);
        const dz = $('#wiDz', el);
        ['dragenter', 'dragover'].forEach((t) => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.add('over'); }));
        ['dragleave', 'drop'].forEach((t) => dz.addEventListener(t, (e) => { e.preventDefault(); dz.classList.remove('over'); }));
        dz.addEventListener('drop', (e) => handle(e.dataTransfer.files[0]));
      };
      const s2 = () => {
        st.aoa = st.wb.get(st.sheet); st.det = detectColumns(st.aoa);
        const missing = WB_REQUIRED.filter((k) => st.det.map[k] == null);
        const colL = (j) => { let s = ''; j += 1; while (j) { const m = (j - 1) % 26; s = String.fromCharCode(65 + m) + s; j = Math.floor((j - 1) / 26); } return s; };
        const dataRows = st.det.idx < 0 ? 0 : st.aoa.slice(st.det.idx + 1).filter((r) => r.some((c) => cellText(c))).length;
        body.innerHTML = `${steps(1)}
          <div class="form-grid"><div class="control"><label for="wiSheet">Worksheet</label><select class="select" id="wiSheet">${st.wb.sheets.map((s) => `<option ${s === st.sheet ? 'selected' : ''}>${esc(s)}</option>`).join('')}</select></div>
            <div class="control"><label>Detected</label><div class="chip" style="height:38px">${st.det.idx < 0 ? 'No header row found' : `Header on row ${st.det.idx + 1} · ${dataRows} data row${dataRows === 1 ? '' : 's'}`}</div></div></div>
          <div class="wi-map">${WB_FIELDS.map(([k, l]) => `<span class="wi-col ${st.det.map[k] != null ? 'ok' : WB_REQUIRED.includes(k) ? 'bad' : ''}">${st.det.map[k] != null ? `<b>${colL(st.det.map[k])}</b>` : '<b>–</b>'}${esc(l)}</span>`).join('')}</div>
          ${missing.length ? `<div class="alert-box warn">${ico('octagon-x')}<div>Required columns not found: ${missing.map((k) => esc(WB_FIELDS.find((f) => f[0] === k)[1])).join(', ')}. Choose another worksheet or use the campaign workbook layout.</div></div>` : ''}
          <div class="control"><label>Import mode</label><div class="radio-list">
            ${[['add', 'Add New Records Only', 'Existing dealers are skipped as duplicates; new dealers and new vehicles are added.'], ['update', 'Update Existing Records', 'New records are added and matching dealers are updated with the file’s values.'], ['merge', 'Merge Records with Conflict Review', 'You choose field by field whether to keep the current value or use the file’s value.']].map(([k, l, d]) => `<label class="opt-row"><input type="radio" name="wiMode" value="${k}" ${st.mode === k ? 'checked' : ''} /><span><b>${l}</b><br/><small class="muted" style="font-weight:500">${d}</small></span></label>`).join('')}</div></div>`;
        foot.innerHTML = `<button class="btn" data-wi="back">${ico('arrow-left')}Back</button><button class="btn primary" data-wi="validate" ${missing.length || st.det.idx < 0 ? 'disabled' : ''}>${ico('scan-line')}Validate & preview</button>`;
        icons(el);
        $('#wiSheet', el).onchange = (e) => { st.sheet = e.target.value; s2(); };
        $$('input[name=wiMode]', el).forEach((r) => { r.onchange = () => { st.mode = r.value; }; });
      };
      const s3 = () => {
        st.res = validateWorkbook(st.aoa, st.det, st.mode);
        const R = st.res.rows; const c = (a) => R.filter((x) => x.action === a).length;
        const rejectedNow = (x) => x.action === 'reject' || (x.unknownColour && !st.addColours);
        const label = { new: ['b-verified', 'New dealer'], vehicle: ['b-transferred', 'New vehicle'], update: ['b-transferred', 'Update'], conflict: ['b-pending', 'Conflict review'], duplicate: ['b-neutral', 'Duplicate · skip'], reject: ['b-mismatch', 'Rejected'] };
        const rms = [...st.res.rmMap.values()];
        body.innerHTML = `${steps(2)}
          <div class="imp-sum"><span class="badge b-neutral plain">${R.length} rows</span><span class="badge b-verified plain">${c('new')} new</span><span class="badge b-transferred plain">${c('update') + c('vehicle')} update</span>${c('conflict') ? `<span class="badge b-pending plain">${c('conflict')} conflicts</span>` : ''}<span class="badge b-neutral plain">${c('duplicate')} duplicate</span><span class="badge ${c('reject') ? 'b-mismatch' : 'b-neutral'} plain">${c('reject')} rejected</span></div>
          <div class="wi-rms"><b>Regional Managers</b>${rms.map((m) => `<span class="chip">${esc(m.name)} → ${m.id ? `<span class="mono">${m.id}</span> existing${m.inactive ? ' (inactive)' : ''}` : m.ambiguous ? 'ambiguous match · new record' : 'new RM record'}</span>`).join('')}</div>
          ${st.res.unknownColours.length ? `<div class="alert-box warn">${ico('palette')}<div><b>Unknown colour name${st.res.unknownColours.length === 1 ? '' : 's'}:</b> ${st.res.unknownColours.map(esc).join(', ')}. <label class="check" style="display:inline-flex;margin-left:6px"><input type="checkbox" id="wiAddCol" ${st.addColours ? 'checked' : ''} /> Register for Admin review (grey swatch until a HEX is set)</label> — otherwise those rows are rejected.</div></div>` : ''}
          <div class="table-scroll imp-table"><table class="dt striped compact"><thead><tr><th><span class="th">Row</span></th><th><span class="th">Result</span></th><th><span class="th">Dealer</span></th><th><span class="th">Town · District</span></th><th><span class="th">RM / Sales exec</span></th><th><span class="th">Phone</span></th><th><span class="th">Vehicle</span></th><th><span class="th">Delivery</span></th><th><span class="th">Notes</span></th></tr></thead>
          <tbody>${R.map((x, i) => { const [bc, bl] = rejectedNow(x) && x.action !== 'reject' ? ['b-mismatch', 'Rejected'] : label[x.action]; return `<tr><td class="num">${x.line}</td><td>${badge(bc, bl)}</td><td><div class="cell-main"><b>${esc(x.name || '—')}</b>${x.existing ? `<small>${esc(x.existing.id)}</small>` : ''}</div></td><td>${esc(x.town || '—')} · ${esc(x.district || x.districtRaw || '—')}</td><td>${esc(x.rmName || '—')}<br/><small class="muted">${esc(x.seName || '—')}</small></td><td class="mono">${esc(x.phone || '—')}</td>
            <td>${x.hasVehicle ? `${x.colourId ? colourChip(x.colourId) : `<span class="vehicle-color">${swatch(null)}<span>${esc(x.colourName || '—')}</span></span>`}<br/><span class="mono" style="font-size:11.5px">${esc(x.chassis || '—')}</span>` : '<span class="muted">No vehicle</span>'}</td>
            <td>${x.delivery ? dDate(x.delivery) : esc(cellText(x.deliveryRaw) || '—')}</td>
            <td class="wrap">${[...x.errs.map((m) => `<li class="e">${esc(m)}</li>`), ...(x.unknownColour ? [`<li class="${st.addColours ? 'w' : 'e'}">Unknown colour “${esc(x.colourName)}”</li>`] : []), ...x.warns.map((m) => `<li class="w">${esc(m)}</li>`), ...x.notes.map((m) => `<li class="n">${esc(m)}</li>`)].join('') ? `<ul class="wi-notes">${[...x.errs.map((m) => `<li class="e">${esc(m)}</li>`), ...(x.unknownColour ? [`<li class="${st.addColours ? 'w' : 'e'}">Unknown colour “${esc(x.colourName)}”</li>`] : []), ...x.warns.map((m) => `<li class="w">${esc(m)}</li>`), ...x.notes.map((m) => `<li class="n">${esc(m)}</li>`)].join('')}</ul>` : '<span class="muted">—</span>'}
              ${x.diffs.length ? `<div class="wi-diffs">${x.diffs.filter((df) => df.fill || st.mode !== 'add').map((df) => { const j = x.diffs.indexOf(df); return `<div class="wi-diff"><b>${esc(df.l)}</b>: ${df.fill ? `<span class="badge b-verified plain">fill blank</span> ${esc(df.b)}` : `<span class="muted">${esc(df.a || '—')}</span> → ${esc(df.b)}`}${st.mode === 'merge' && !df.fill ? ` <select class="select xs" data-diff="${i}:${j}"><option value="keep" ${df.use ? '' : 'selected'}>Keep current</option><option value="use" ${df.use ? 'selected' : ''}>Use file</option></select>` : ''}</div>`; }).join('')}</div>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
        const ok = R.filter((x) => !rejectedNow(x) && ['new', 'update', 'vehicle', 'conflict'].includes(x.action)).length;
        foot.innerHTML = `<button class="btn" data-wi="back2">${ico('arrow-left')}Back</button>${R.some(rejectedNow) ? `<button class="btn" data-wi="errs">${ico('file-exclamation-point')}Download error report</button>` : ''}<button class="btn primary" data-wi="go" ${ok ? '' : 'disabled'}>${ico('upload')}Confirm import (${ok})</button>`;
        icons(el);
        const ac = $('#wiAddCol', el); if (ac) ac.onchange = () => { st.addColours = ac.checked; s3(); };
        $$('[data-diff]', el).forEach((s) => { s.onchange = () => { const [i, j] = s.dataset.diff.split(':').map(Number); R[i].diffs[j].use = s.value === 'use'; }; });
      };
      const errorReport = () => {
        const rej = st.res.rows.filter((x) => x.action === 'reject' || (x.unknownColour && !st.addColours));
        exportTable(`dealer-import-errors-${todayISO()}`, 'Rejected records', ['Row', 'Dealer Business Name', 'Town', 'Regional Manager', 'Chassis Number', 'Colour', 'Reasons'], rej.map((x) => [x.line, x.name, x.town, x.rmName, x.chassis, x.colourName, [...x.errs, ...(x.unknownColour && !st.addColours ? [`Unknown colour “${x.colourName}”`] : [])].join(' | ')]), hasXLSX() ? 'xlsx' : 'csv', `${rej.length} rejected record(s) with reasons.`);
      };
      const apply = () => {
        const firstMigration = !Data.isCampaign();
        if (firstMigration) {
          const carry = st.carry ? userRms.map((r) => ({ r, u: Data.userOfRm(r.id) })) : [];
          DB = emptyCampaign(todayISO());
          carry.forEach(({ r, u }) => { DB.meta.seq.rm += 1; const id = rmIdOf(DB.meta.seq.rm); DB.rms.push({ ...r, id, seq: DB.meta.seq.rm, color: RM_COLORS[(DB.meta.seq.rm - 1) % RM_COLORS.length] }); DB.users.push({ ...u, id: `U-${id}`, rmId: id, lastLogin: null }); Data.log({ action: 'RM created', rmId: id, next: `${r.name} · copied from earlier records`, remarks: `Previously ${r.id}` }); });
          st.res = validateWorkbook(st.aoa, st.det, st.mode); // re-match against the campaign dataset
        }
        const counts = { imported: 0, updated: 0, duplicate: 0, rejected: 0, vehicles: 0 };
        const rmIdFor = (name) => { const key = normKey(name); const m = st.res.rmMap.get(key); if (m.id) return m.id; const rm = Data.createRmStub(name); m.id = rm.id; return rm.id; };
        st.res.rows.forEach((x) => {
          if (x.action === 'reject' || (x.unknownColour && !st.addColours)) { counts.rejected++; return; }
          if (x.action === 'duplicate') { counts.duplicate++; return; }
          if (x.unknownColour) { let col = Data.colourByName(x.colourName); if (!col) { DB.meta.seq.colour += 1; col = { id: `CLR-${pad(DB.meta.seq.colour, 2)}`, name: x.colourName, hex: '#94A3B8', from: '#CBD5E1', to: '#64748B', custom: true, review: true }; DB.colours.push(col); Data.log({ action: 'Vehicle colour added', next: `${x.colourName} (pending HEX review)`, remarks: 'Unknown colour from workbook import' }); } x.colourId = col.id; }
          const rmId = rmIdFor(x.rmName);
          const veh = x.newVehicle ? { modelId: x.modelId, colourId: x.colourId, chassis: x.chassis, deliveryDate: x.delivery, from: x.delivery, shipmentDate: x.shipment || '' } : null;
          if (x.action === 'new') {
            const p = { name: x.name, town: x.town, province: x.province, district: x.district, address: x.address, phone: x.phone, rmId, seName: x.seName, effective: x.delivery || todayISO(), status: 'active' };
            DB.meta.seq.dealer += 1; const id = `BDC-${pad(DB.meta.seq.dealer)}`; const now = new Date().toISOString(); const se = Data.ensureSe(x.seName);
            const d = { id, seq: DB.meta.seq.dealer, code: id, name: p.name, town: p.town, location: p.town, province: p.province, district: p.district, address: p.address, phone: p.phone, altPhone: '', contactPerson: '', email: '', mapsUrl: '', active: true, remarks: '', rmId, seId: se ? se.id : '', createdAt: now, updatedAt: now };
            DB.dealers.push(d); DB.leads[id] = {};
            DB.meta.seq.assignment += 1; DB.assignments.push({ id: `AS-${pad(DB.meta.seq.assignment, 4)}`, dealerId: id, rmId, seId: d.seId, from: p.effective, to: null, reason: 'Initial assignment (workbook import)' });
            Data.log({ action: 'Dealer created', rmId, dealerId: id, next: `${d.name} · ${d.town}, ${d.district}`, remarks: `Workbook import · ${st.wb.name} row ${x.line}` });
            Data.log({ action: 'RM assigned', rmId, dealerId: id, next: `${rmId} · ${Data.rm(rmId).name}${se ? ` · SE ${se.name}` : ''}`, remarks: `Effective ${p.effective}` });
            if (veh) { Data.registerAndAllocate(veh, id, { source: `Workbook import row ${x.line}` }); counts.vehicles++; }
            counts.imported++;
          } else {
            const d = x.existing; const now = new Date().toISOString(); let changed = 0;
            x.diffs.filter((df) => df.use).forEach((df) => {
              if (['address', 'phone', 'province', 'district'].includes(df.k)) { Data.log({ action: 'Dealer edited', rmId: d.rmId, dealerId: d.id, prev: `${df.l}: ${df.a || '—'}`, next: `${df.l}: ${df.b}`, remarks: `Workbook import row ${x.line}` }); d[df.k] = df.k === 'province' ? x.province : df.k === 'district' ? x.district : df.b; changed++; }
              if (df.k === 'se') { const se = Data.ensureSe(x.seName); Data.log({ action: 'Dealer edited', rmId: d.rmId, dealerId: d.id, prev: `Sales executive: ${df.a || '—'}`, next: `Sales executive: ${se.name}`, remarks: `Workbook import row ${x.line}` }); d.seId = se.id; changed++; }
              if (df.k === 'rm') { Data.reassignDealers([d.id], rmId, todayISO(), `Workbook import (${st.wb.name})`, true); changed++; }
              if (df.k === 'colour' || df.k === 'delivery' || df.k === 'shipment') { const r = Data.updateVehicle(x.vehicleExisting.id, df.k === 'colour' ? { colourId: x.colourId, remarks: 'Workbook import' } : df.k === 'delivery' ? { deliveryDate: x.delivery, remarks: 'Workbook import' } : { shipmentDate: x.shipment, deliveryDate: x.vehicleExisting.deploymentDate, remarks: `Workbook import${df.fill ? ' (filled blank)' : ''}` }); changed += r.changed || 0; }
            });
            if (veh) { Data.registerAndAllocate(veh, d.id, { source: `Workbook import row ${x.line}` }); counts.vehicles++; changed++; }
            if (changed) { d.updatedAt = now; counts.updated++; } else counts.duplicate++;
          }
        });
        Data.log({ action: 'Excel import completed', next: `${counts.imported} imported · ${counts.updated} updated · ${counts.duplicate} duplicate · ${counts.rejected} rejected · ${counts.vehicles} vehicles allocated`, remarks: `${st.wb.name} · ${st.sheet} · mode: ${st.mode}${firstMigration ? ' · Campaign dataset created' : ''}` });
        Data.save();
        return { counts, firstMigration };
      };
      el.addEventListener('click', (e) => {
        const b = e.target.closest('[data-wi]'); if (!b) return;
        const a = b.dataset.wi;
        if (a === 'back') s1(); if (a === 'back2') s2(); if (a === 'validate') s3(); if (a === 'errs') errorReport();
        if (a === 'go') {
          const { counts, firstMigration } = apply();
          body.innerHTML = `${steps(3)}<div class="imp-result">${ico('circle-check-big')}<h3>Import complete</h3>
            <div class="imp-sum" style="justify-content:center"><span class="badge b-verified plain">${counts.imported} imported</span><span class="badge b-transferred plain">${counts.updated} updated</span><span class="badge b-neutral plain">${counts.duplicate} duplicate</span><span class="badge ${counts.rejected ? 'b-mismatch' : 'b-neutral'} plain">${counts.rejected} rejected</span><span class="badge b-verified plain">${counts.vehicles} vehicles allocated</span></div>
            ${firstMigration ? '<p class="muted">The app now uses the <b>Campaign dataset</b>.</p>' : ''}
            ${DB.rms.some(rmIncomplete) ? `<p class="muted">${DB.rms.filter(rmIncomplete).length} Regional Manager profile(s) need details such as EPF number, mobile and email — complete them in RM Management.</p>` : ''}</div>`;
          foot.innerHTML = `${counts.rejected ? `<button class="btn" data-wi="errs">${ico('file-exclamation-point')}Download error report</button>` : ''}<button class="btn primary" id="wiDone">Done</button>`;
          icons(el);
          $('#wiDone', el).onclick = () => { close(); if (firstMigration) { Charts.destroyAll(); document.removeEventListener('click', onDocClick); state.filters = loadFilters(); renderShell(); } go('dealer-management'); router(); };
          toast('Import complete', `${counts.imported} new · ${counts.updated} updated · ${counts.rejected} rejected.`);
        }
      });
      s1();
    },
  });
}

/* =====================================================================
   16. VEHICLE AGEING — shipment ageing, days at dealer, brackets,
       removal from system, workbook-format export
   ===================================================================== */
function bracketPanel(id, title, sub, vals, key) {
  const known = vals.filter((x) => x != null); const n = known.length;
  const rows = AGE_BRACKETS.map((b) => { const c = known.filter((x) => bracketOf(x).key === b.key).length; return `<button class="br-row" data-br="${key}:${b.key}" ${c ? '' : 'disabled'} title="${c} vehicle${c === 1 ? '' : 's'} · ${b.label}"><span class="br-lab"><i style="background:${b.color}"></i>${b.label}</span><span class="br-bar"><i style="width:${n ? (c / n) * 100 : 0}%;background:${b.color}"></i></span><b class="num">${c}</b></button>`; }).join('');
  const stats = `<div class="br-stats"><div><b class="num">${n ? (sum(known) / n).toFixed(1) : '—'}</b><small>average days</small></div><div><b class="num">${n ? Math.max(...known) : '—'}</b><small>oldest (days)</small></div><div><b class="num">${n}</b><small>vehicles</small></div>${vals.length - n ? `<div><b class="num">${vals.length - n}</b><small>not recorded</small></div>` : ''}</div>`;
  return card(title, sub, vals.length ? `${stats}<div class="br-list">${rows}</div>` : emptyState('car', 'No vehicles', 'Ageing appears once vehicles are allocated.'), { id });
}
function ageingSectionHTML(vehicles) {
  return `<div class="grid g-2 ageing-row">
    ${bracketPanel('agDel', 'Days at Dealer — since delivery', 'Days since each vehicle was delivered to its current dealer · click a bracket to see its vehicles', vehicles.map((v) => Data.holdingDays(v)), 'holding')}
    ${bracketPanel('agShip', 'Vehicle Ageing — since shipment', 'Days since the shipment date, counted until the vehicle is removed from the system', vehicles.map((v) => Data.shipmentAgeing(v)), 'ageing')}
  </div>`;
}
/* RM view: list the vehicles in one age bracket (My Vehicles page was removed) */
function openBracketList(k, key) {
  const b = AGE_BRACKETS.find((x) => x.key === key); const val = (v) => (k === 'holding' ? Data.holdingDays(v) : Data.shipmentAgeing(v));
  const vs = Data.vehiclesOf(Data.dealersFor(state.user).map((d) => d.id)).filter((v) => (bracketOf(val(v)) || {}).key === key).sort((x, y) => val(y) - val(x));
  openModal({ title: `${k === 'holding' ? 'Days at Dealer' : 'Vehicle Ageing'} · ${b.label}`, desc: `${vs.length} vehicle${vs.length === 1 ? '' : 's'} at your dealers · click one to open the dealer profile`, icon: 'car', tone: 'green',
    body: vs.length ? `<div class="br-pop">${vs.map((v) => { const d = Data.dealer(v.dealerId); return `<button class="br-pop-row" data-bdealer="${esc(d.id)}"><div><b>${esc(d.name)}</b><small>${esc(d.town || '')}</small></div><div>${colourChip(v.colourId)}<span class="chassis">${esc(v.chassis)}</span></div><div>${ageCell(val(v))}</div>${ico('chevron-right')}</button>`; }).join('')}</div>` : emptyState('car', 'No vehicles', 'No vehicles in this bracket.'),
    foot: '<button class="btn" data-close>Close</button>',
    onMount(el, close) { $$('[data-bdealer]', el).forEach((x) => { x.onclick = () => { close(); openDealerProfile(x.dataset.bdealer); }; }); } });
}
function bindAgeing(root) {
  $$('[data-br]', root).forEach((b) => { b.onclick = () => {
    const [k, key] = b.dataset.br.split(':');
    if (state.user.role === 'admin' && !state.user.preview) { netUI.vehicle.f = { ...NF_DEFAULT, alloc: 'active', [k]: key }; go('vehicle-allocation'); }
    else openBracketList(k, key);
  }; });
}
function openRemoveVehicle(vid) {
  const v = Data.vehicle(vid); const d = Data.dealer(v.dealerId); const a = Data.currentAllocation(v);
  openModal({
    title: 'Remove vehicle from system', desc: `<span class="mono">${esc(v.chassis)}</span> · ${esc(d.name)} (${esc(d.town)})`, icon: 'circle-x', tone: 'red',
    body: `<div class="alert-box warn">${ico('triangle-exclamation-point')}<div>Removing stops the <b>vehicle ageing</b> and <b>days-at-dealer</b> counts on the removal date. The vehicle and its full history stay on record, and the chassis cannot be allocated again. Use this when the vehicle is sold, recalled or taken back at the end of the campaign.</div></div>
      <div class="compare"><div><small>Vehicle ageing today</small>${ageCell(Data.shipmentAgeing(v))}</div><div><small>Days at dealer today</small>${ageCell(Data.holdingDays(v))}</div></div>
      <div class="form-grid"><div class="control"><label for="rvDate">Removal date</label><input class="text-input" type="date" id="rvDate" value="${todayISO()}" min="${a ? a.from : ''}" max="${todayISO()}" /></div>
        <div class="control"><label for="rvWhy">Reason</label><select class="select" id="rvWhy"><option>Sold to customer</option><option>Returned to Hayleys Mobility</option><option>Recalled</option><option>Campaign ended</option><option>Other</option></select></div>
        <div class="control span-2"><label for="rvRem">Remarks</label><input class="text-input" id="rvRem" placeholder="Optional" /></div></div>`,
    foot: `<button class="btn" data-close>Cancel</button><button class="btn danger" id="rvGo">${ico('circle-x')}Remove vehicle</button>`,
    onMount(el, close) {
      $('#rvGo', el).onclick = () => {
        const res = Data.removeVehicle(vid, { date: $('#rvDate', el).value, reason: $('#rvWhy', el).value, remarks: $('#rvRem', el).value.trim() });
        if (res.error) { toast('Cannot remove', res.error, 'error'); return; }
        close(); toast('Vehicle removed from system', `${v.chassis} · ageing stopped at ${Data.shipmentAgeing(v) ?? '—'} days`); refreshNetwork();
      };
    },
  });
}
/* Export in the same column layout as the campaign workbook (A–U) */
function exportWorkbookFormat() {
  const t = todayISO(); const y = addDays(t, -1);
  const rows = []; let n = 0;
  DB.dealers.forEach((d) => {
    const rm = Data.rm(d.rmId) || {}; const se = Data.se(d.seId) || {}; const vs = Data.vehiclesOf([d.id]);
    (vs.length ? vs : [null]).forEach((v) => {
      const rec = v ? Data.verification(v.id, t) : null; const l = Data.lead(d.id, t);
      rows.push([++n, rm.name || '', se.name || '', d.province, d.district, d.town, d.name, d.address, d.phone,
        v ? (v.deploymentDate || '').replace(/-/g, '.') : '', v ? (Data.model(v.modelId).id === 'KY-E04' ? 'KAIYI E04' : Data.model(v.modelId).name) : '', v ? colourInfo(v.colourId).name : '', v ? v.chassis : '',
        v && v.shipmentDate ? toDate(v.shipmentDate) : '', toDate(t), rec ? (rec.available ? 'Yes' : 'No') : '',
        v ? Data.shipmentAgeing(v) ?? '' : '', v ? Data.holdingDays(v) ?? '' : '', l.submitted ? l.count : '', '', '']);
    });
  });
  if (!rows.length) { toast('Nothing to export', 'Import the campaign workbook first.', 'warning'); return; }
  const header = ['No.', 'Regional Manager', 'Sales Executive', 'Province', 'District', 'Bike Dealer Town', 'Bike Dealer Business Name', 'Bike Dealer Address', 'Telephone Number', 'Vehicle Delivery Date', 'Vehicle model', 'Colour', 'Chassis Number', 'Shipment Date', 'Date', 'Vehicle at showroom area or not', 'Vehicle Ageing (Days)', 'Dealer Holding Period (Days)', 'Lead Count', 'Prospect Lead Count', 'Conversion'];
  const name = `KAIYI-eVibe-${t}`;
  let p;
  if (hasXLSX()) {
    const X = window.XLSX; const ws = X.utils.aoa_to_sheet([header, ...rows], { cellDates: true, dateNF: 'dd-mmm-yy' });
    ws['!cols'] = header.map((h, i) => ({ wch: Math.min(48, Math.max(10, h.length + 2, ...rows.map((r) => String(r[i] instanceof Date ? 'dd-mmm-yy' : r[i] ?? '').length + 1))) }));
    const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Sheet1');
    p = saveFile(`${name}.xlsx`, X.write(wb, { bookType: 'xlsx', type: 'array' }), `${rows.length} rows in campaign workbook format.`);
  } else p = saveFile(`${name}.csv`, csvText(header, rows.map((r) => r.map((c) => (c instanceof Date ? c.toISOString().slice(0, 10) : c))), ''), `${rows.length} rows in campaign workbook format (CSV).`);
  p.then((ok) => { if (ok) { Data.log({ action: 'Master data exported', next: `Campaign workbook format · ${rows.length} row(s)`, remarks: 'Columns A–U as in the source workbook' }); Data.save(); } });
}

/* =====================================================================
   17. LEAD MANAGEMENT — today's entry, explicit zero, 30-day history
   One record per Dealer ID + Reporting Date in DB.leads[dealerId][day].
   Storage: LocalStorage in this browser only.
   ===================================================================== */
const LM_NR = 'Not Reported';
const LEAD_ST = {
  submitted: { label: 'Submitted', cls: 'b-verified', color: '#10B981' },
  zero: { label: 'Zero Confirmed', cls: 'b-transferred', color: '#3B82F6' },
  pending: { label: 'Pending', cls: 'b-pending', color: '#F59E0B' },
};
const leadBadge = (s) => badge(LEAD_ST[s].cls, LEAD_ST[s].label);
const LM_RANGES = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7', 'Last 7 Days'], ['14', 'Last 14 Days'], ['30', 'Last 30 Days'], ['month', 'This Month'], ['prev', 'Previous Month'], ['custom', 'Custom Date Range']];
const LM_DEFAULT = { dealer: 'all', city: 'all', rm: 'all', status: 'all', date: '', range: '30', from: '', to: '' };
const lmState = () => {
  if (!state.lm) state.lm = { drafts: {}, editing: new Set(), errs: {}, view: null, f: { ...LM_DEFAULT } };
  return state.lm;
};
const lmCanWrite = () => !state.user.preview;
const longDate = (iso) => fmtDate(iso, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const dmy = (iso) => fmtDate(iso, { day: '2-digit', month: 'short', year: 'numeric' }).replace(/ /g, '-');
const userLabel = (id, name) => name || (id === 'Admin' ? 'Admin' : (Data.rm(id) || {}).name || id || '—');
const leadCountValid = (s) => /^\d+$/.test(String(s).trim()) && +s <= 999;

function lmRangeDays(f) {
  const t = todayISO(); let from; let to = t;
  if (f.date) { from = to = f.date > t ? t : f.date; }
  else switch (f.range) {
    case 'today': from = t; break;
    case 'yesterday': from = to = addDays(t, -1); break;
    case '7': from = addDays(t, -6); break;
    case '14': from = addDays(t, -13); break;
    case 'month': from = `${t.slice(0, 8)}01`; break;
    case 'prev': { const s = addDays(`${t.slice(0, 8)}01`, -1); from = `${s.slice(0, 8)}01`; to = s; break; }
    case 'custom': from = f.from || addDays(t, -6); to = f.to && f.to < t ? f.to : t; break;
    default: from = addDays(t, -29);
  }
  if (from > to) [from, to] = [to, from];
  if (diffDays(from, to) > 91) from = addDays(to, -91);
  return dateRange(from, to).reverse();
}
const lmCell = (d, day) => { const l = Data.lead(d.id, day); return l.submitted ? l.status : Data.leadEligible(d, day) ? 'pending' : 'na'; };

/* Dealers on today's entry list: eligible today, in the user's current scope */
function lmTodayDealers() {
  const t = todayISO();
  const rank = { pending: 0, submitted: 1, zero: 2 };
  return Data.dealersFor(state.user).filter((d) => Data.leadEligible(d, t))
    .sort((a, b) => rank[Data.lead(a.id, t).status] - rank[Data.lead(b.id, t).status] || a.name.localeCompare(b.name));
}
function lmTodayStats() {
  const t = todayISO(); const ds = lmTodayDealers(); const ls = ds.map((d) => Data.lead(d.id, t));
  const reported = ls.filter((l) => l.submitted).length; const zero = ls.filter((l) => l.status === 'zero').length;
  const days30 = dateRange(addDays(t, -29), t); const scope = Data.dealersFor(state.user);
  const recs30 = scope.flatMap((d) => days30.map((x) => Data.lead(d.id, x))).filter((l) => l.submitted);
  return { t, ds, eligible: ds.length, reported, pending: ds.length - reported, zero, total: sum(ls.map((l) => l.count)), total30: sum(recs30.map((l) => l.count)), any30: recs30.length > 0 };
}

const cutBlockHTML = (kind) => { const r = Data.cutoffBlock(state.user, kind, todayISO()); return r && !state.user.preview ? `<div class="alert-box warn cut-block">${ico('lock')}<div><b>Today's ${kind === 'lead' ? 'lead reporting' : 'verification'} is closed.</b> ${esc(r)}</div></div>` : ''; };
function renderLeadMgmt(page) {
  const S = lmState(); const t = todayISO(); state.lmDay = t;
  if (!S.view) S.view = window.matchMedia('(max-width: 760px)').matches ? 'list' : 'matrix';
  page.innerHTML = `${pageHead({ eyebrow: 'DAILY OPERATIONS', icon: 'trending-up', title: 'Lead Management', sub: 'Record and monitor daily leads generated by your dealer network.',
    actions: `<div class="lm-date"><span class="lm-today-badge">${ico('calendar-check')}Today's Reporting</span><b id="lmDate">${longDate(t)}</b><small>Sri Lanka time</small></div>` })}
    <div class="kpi-grid k5" id="lmKpis"></div>
    <section class="card lm-entry" id="lmEntry"></section>
    <section class="card lm-hist" id="lmHist"></section>
`;
  renderLmKpis(); renderLmEntry(); renderLmHist();
  clearInterval(state.lmTick);
  state.lmTick = setInterval(() => {
    if (state.route !== 'lead-management' || !page.isConnected) { clearInterval(state.lmTick); return; }
    if (todayISO() !== state.lmDay) { S.drafts = {}; S.editing.clear(); renderLeadMgmt(page); icons(page); }
  }, 30000);
}
function lmRefresh() {
  renderNav(); updateBell();
  if (state.route !== 'lead-management') { if (state.route === 'dashboard') renderDashBody(); return; }
  renderLmKpis(); renderLmEntry(); renderLmHist();
}

function renderLmKpis() {
  const s = lmTodayStats(); const el = $('#lmKpis'); if (!el) return;
  el.innerHTML = [
    kpi({ label: "Today's Leads", value: s.total, text: s.reported ? null : LM_NR, icon: 'target', color: '#F0440A', grad: 'var(--grad-sunset)', desc: s.reported ? `${fmtDate(s.t)} · from ${s.reported} dealer${s.reported === 1 ? '' : 's'}` : 'No dealer has reported yet today', glow: true }),
    kpi({ label: 'Dealers Reported', value: s.reported, icon: 'circle-check-big', color: '#10B981', grad: 'var(--grad-northern)', desc: s.eligible ? `of ${s.eligible} dealer${s.eligible === 1 ? '' : 's'} due today` : 'No dealers due today', bar: s.eligible ? pct(s.reported, s.eligible) : null }),
    kpi({ label: 'Pending Dealers', value: s.pending, icon: 'hourglass', color: '#F59E0B', desc: s.pending ? 'Still to report today' : s.eligible ? 'Everyone has reported' : '—', glow: s.pending > 0 }),
    kpi({ label: 'Zero Lead Dealers', value: s.zero, icon: 'circle-dashed', color: '#3B82F6', desc: 'Confirmed zero today' }),
    kpi({ label: "Last 30 Days' Leads", value: s.total30, text: s.any30 ? null : LM_NR, icon: 'trending-up', color: '#14B8A6', desc: `${fmtDate(addDays(s.t, -29))} – ${fmtDate(s.t)} · including today` }),
  ].join('');
  icons(el); animateCounters(el);
}

function renderLmEntry() {
  const S = lmState(); const el = $('#lmEntry'); if (!el) return;
  const s = lmTodayStats(); const admin = state.user.role === 'admin'; const w = lmCanWrite();
  const p = s.eligible ? pct(s.reported, s.eligible) : null;
  const rowHTML = (d) => {
    const l = Data.lead(d.id, s.t); const editing = S.editing.has(d.id); const open = w && (!l.submitted || editing);
    const draft = S.drafts[d.id] ?? (editing ? String(l.count) : ''); const err = S.errs[d.id];
    const rm = Data.rm(d.rmId) || {};
    return `<div class="lm-row s-${l.status} ${editing ? 'editing' : ''}" data-did="${esc(d.id)}" data-q="${esc(`${d.name} ${d.town || ''} ${d.id} ${d.district || ''} ${admin ? rm.name || '' : ''}`.toLowerCase())}">
      <div class="lm-dealer"><b>${esc(d.name)}</b><small>${esc(d.id)}</small></div>
      <div class="lm-city"><span class="lm-lbl">City</span>${esc(d.town || '—')}</div>
      ${admin ? `<div class="lm-rm"><span class="lm-lbl">RM</span><span class="rm-dot"><i style="background:${rm.color || '#94A3B8'}"></i>${esc(rm.name || '—')}</span></div>` : ''}
      <div class="lm-count"><span class="lm-lbl">Number of Leads Today</span>${open ? `<div class="stepper ${err ? 'bad' : ''}">
          <button type="button" class="step" data-lm="minus" aria-label="One less">${ico('minus')}</button>
          <input class="lm-in" type="text" inputmode="numeric" pattern="[0-9]*" autocomplete="off" maxlength="3" value="${esc(draft)}" placeholder="" aria-label="Number of leads today for ${esc(d.name)}" />
          <button type="button" class="step" data-lm="plus" aria-label="One more">${ico('plus')}</button></div>${err ? `<small class="lm-err">${esc(err)}</small>` : ''}`
        : `<span class="lm-val ${l.status}">${l.submitted ? l.count : '—'}</span>`}</div>
      <div class="lm-status">${leadBadge(l.status)}${timingBadge(Data.timingFor('lead', s.t, l.rec))}${l.submitted ? `<small class="muted">${new Date(l.rec.mat || l.at).toLocaleTimeString('en-GB', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit' })} · ${esc(userLabel(l.rec.mby || l.by, l.rec.mbyName || l.rec.byName))}</small>` : ''}</div>
      <div class="lm-act">${!w ? '<span class="muted">Read-only</span>' : open
        ? `<button class="btn primary sm" data-lm="save">${ico('check')}Save</button><button class="btn sm lm-zero" data-lm="zero">${ico('circle-dashed')}Confirm Zero Leads</button>${editing ? `<button class="btn ghost sm" data-lm="cancel">Cancel</button>` : ''}`
        : `<button class="btn sm" data-lm="edit">${ico('pencil')}Edit</button>`}</div>
    </div>`;
  };
  el.innerHTML = `<div class="card-head lm-entry-head"><div><h3>${ico('pen-line')}Today's Lead Entry</h3><p>Enter the number of leads generated by each dealer today.</p></div>
      <div class="lm-progress"><div class="top"><b>Daily Reporting Progress</b><span>${p == null ? 'Not Applicable' : `${p}% Complete`}</span></div>
        <div class="prog" role="progressbar" aria-valuenow="${p || 0}" aria-valuemin="0" aria-valuemax="100" aria-label="Daily reporting progress"><i style="width:${p || 0}%"></i></div>
        <small>${s.eligible ? `<b>${s.reported}</b> of <b>${s.eligible}</b> dealers reported` : 'No dealers are due to report today'}</small><small class="cut-info ${cutoffInfo('lead').cls}">${ico('clock')}${esc(cutoffInfo('lead').text)}</small></div></div>${cutBlockHTML('lead')}
    ${s.ds.length ? `<div class="lm-search"><label class="lm-find">${ico('search')}<span class="sr-only">Find a dealer</span><input id="lmQ" type="search" autocomplete="off" placeholder="Find a dealer — type a name, city or dealer ID" value="${esc(S.q || '')}" /></label>
        <span class="lm-qinfo" id="lmQn" aria-live="polite"></span></div>
      <div class="lm-nomatch hidden" id="lmNoMatch">${ico('search-x')}<div><b>No dealer matches “<span></span>”</b><small>Check the spelling, or clear the search to see all dealers.</small></div><button class="btn sm" data-lm="clearq">Clear search</button></div>
      <div class="lm-list ${admin ? 'with-rm' : ''}">
        <div class="lm-row lm-headrow" aria-hidden="true"><div>Dealer Name</div><div>City</div>${admin ? '<div>RM</div>' : ''}<div>Today's Leads</div><div>Status</div><div>Action</div></div>
        ${s.ds.map(rowHTML).join('')}</div>
      ${w ? `<div class="lm-saveall"><div class="hint">${ico('info', 'style="width:14px;height:14px;vertical-align:-2px"')} Type a number for each dealer, then press <b>Save All Entries</b>. Empty boxes are skipped, and numbers typed before a search are kept. A zero always asks you to confirm.</div>
        <button class="btn accent lg" data-lm="saveall">${ico('save')}Save All Entries</button></div>` : ''}`
      : `<div class="card-body">${emptyState('store', 'No dealers to report today', admin ? 'Dealers appear here once they have a vehicle allocated (import the campaign workbook in Dealer Management).' : 'None of your assigned dealers has a vehicle allocated yet.')}</div>`}`;
  icons(el); lmApplyQ();
  if (!el.dataset.bound) { el.dataset.bound = '1'; bindLmEntry(el); }
}

/* Find a dealer: filters today's list in place (typed numbers are kept), Enter jumps to the number box */
function lmApplyQ() {
  const S = lmState(); const q = (S.q || '').trim().toLowerCase(); const el = $('#lmEntry'); if (!el) return;
  const rows = $$('.lm-row[data-did]', el); let shown = 0;
  rows.forEach((r) => { const hit = !q || q.split(/\s+/).every((w) => r.dataset.q.includes(w)); r.classList.toggle('hidden', !hit); r.classList.toggle('lm-hit', !!q && hit); if (hit) shown += 1; });
  const info = $('#lmQn', el); if (info) info.innerHTML = q ? `<b>${shown}</b> of ${rows.length} dealer${rows.length === 1 ? '' : 's'}${shown === 1 ? ' · press Enter to type the leads' : ''}` : `${rows.length} dealer${rows.length === 1 ? '' : 's'} due today`;
  const nm = $('#lmNoMatch', el); if (nm) { nm.classList.toggle('hidden', !(q && !shown)); $('span', nm).textContent = S.q || ''; }
  const head = $('.lm-headrow', el); if (head) head.classList.toggle('hidden', !!q && !shown);
  return shown;
}
function lmJumpToFirst() {
  const row = $('#lmEntry .lm-row[data-did]:not(.hidden)'); if (!row) return;
  const inp = $('.lm-in', row);
  row.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
  if (inp) { inp.focus({ preventScroll: true }); inp.select(); } else { const b = $('[data-lm="edit"]', row); if (b) b.focus({ preventScroll: true }); }
  row.classList.remove('lm-flash'); void row.offsetWidth; row.classList.add('lm-flash');
}
function bindLmEntry(el) {
  const S = lmState();
  const rowOf = (n) => n.closest('.lm-row[data-did]');
  const check = (did, raw) => { const v = String(raw).trim(); S.errs[did] = v === '' || leadCountValid(v) ? '' : 'Whole numbers only (0, 1, 2 …)'; return !S.errs[did]; };
  el.addEventListener('input', (e) => {
    if (e.target.id === 'lmQ') { lmState().q = e.target.value; lmApplyQ(); return; }
    const inp = e.target.closest('.lm-in'); if (!inp) return; const row = rowOf(inp); const did = row.dataset.did;
    S.drafts[did] = inp.value; const ok = check(did, inp.value);
    const st = $('.stepper', row); st.classList.toggle('bad', !ok);
    let m = $('.lm-err', row); if (!ok && !m) { m = document.createElement('small'); m.className = 'lm-err'; st.after(m); } if (m) { if (ok) m.remove(); else m.textContent = S.errs[did]; }
  });
  el.addEventListener('keydown', (e) => {
    if (e.target.id === 'lmQ') { if (e.key === 'Enter') { e.preventDefault(); lmJumpToFirst(); } if (e.key === 'Escape') { e.target.value = ''; lmState().q = ''; lmApplyQ(); } return; }
    if (e.key === 'Enter' && e.target.closest('.lm-in')) { e.preventDefault(); lmSaveRow(rowOf(e.target).dataset.did); }
  });
  el.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-lm]'); if (!b) return; const act = b.dataset.lm;
    if (act === 'saveall') { lmSaveAll(); return; }
    if (act === 'clearq') { lmState().q = ''; const q = $('#lmQ'); if (q) { q.value = ''; q.focus(); } lmApplyQ(); return; }
    const row = rowOf(b); if (!row) return; const did = row.dataset.did; const inp = $('.lm-in', row);
    if (act === 'plus' || act === 'minus') {
      const cur = inp.value.trim(); let n = leadCountValid(cur) ? +cur : null;
      if (act === 'plus') n = n == null ? 1 : Math.min(999, n + 1); else if (n == null) return; else n = Math.max(0, n - 1);
      inp.value = String(n); S.drafts[did] = inp.value; check(did, inp.value); inp.dispatchEvent(new Event('input', { bubbles: true })); return;
    }
    if (act === 'edit') { S.editing.add(did); S.drafts[did] = String(Data.lead(did, todayISO()).count); renderLmEntry(); const i = $(`.lm-row[data-did="${did}"] .lm-in`); if (i) { i.focus(); i.select(); } return; }
    if (act === 'cancel') { S.editing.delete(did); delete S.drafts[did]; delete S.errs[did]; renderLmEntry(); return; }
    if (act === 'save') { lmSaveRow(did); return; }
    if (act === 'zero') {
      const d = Data.dealer(did); const t = todayISO();
      const ok = await lmConfirmZero([d], t); if (!ok) return;
      lmCommit(did, t, 0, true);
    }
  });
}
function lmConfirmZero(dealers, day) {
  const names = dealers.map((d) => `<b>${esc(d.name)}</b>`);
  const list = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0];
  return confirmDialog({ title: 'Confirm Zero Leads', message: `Please confirm that ${list} generated no leads on ${esc(longDate(day))}.`, confirmText: 'Yes, Confirm Zero', icon: 'circle-dashed' });
}
/* Save one dealer's today entry from the entry list */
async function lmSaveRow(did) {
  const S = lmState(); const t = todayISO(); const raw = String(S.drafts[did] ?? '').trim();
  if (raw === '') { S.errs[did] = 'Type the number of leads first'; renderLmEntry(); return; }
  if (!leadCountValid(raw)) { S.errs[did] = 'Whole numbers only (0, 1, 2 …)'; renderLmEntry(); return; }
  const n = +raw; const d = Data.dealer(did);
  if (n === 0 && !(await lmConfirmZero([d], t))) return;
  lmCommit(did, t, n, n === 0);
}
function lmCommit(did, day, n, zero) {
  const S = lmState(); const d = Data.dealer(did);
  try {
    const r = Data.saveLead(state.user, did, day, n, { zeroConfirmed: zero });
    if (day === todayISO()) { S.editing.delete(did); delete S.drafts[did]; delete S.errs[did]; }
    if (r.unchanged) toast('No change', `${d.name} already has ${n} lead${n === 1 ? '' : 's'} for ${fmtDate(day)}.`, 'info', 2400);
    else if (n === 0) toast('Zero leads confirmed', `${d.name} · ${fmtDate(day)} · counts as reported.`, 'info');
    else toast(r.prev == null ? 'Leads saved' : 'Lead count updated', `${d.name} · ${n} lead${n === 1 ? '' : 's'} for ${fmtDate(day)}${r.prev != null ? ` (was ${r.prev})` : ''}.`);
    lmRefresh();
    if (day === todayISO() && S.q) { const q = $('#lmQ'); if (q) { q.focus({ preventScroll: true }); q.select(); } }
    return true;
  } catch (err) { toast('Not saved', err.message, 'error'); return false; }
}
async function lmSaveAll() {
  const S = lmState(); const t = todayISO();
  const rows = lmTodayDealers().map((d) => ({ d, l: Data.lead(d.id, t), raw: String(S.drafts[d.id] ?? '').trim() }))
    .filter((x) => x.raw !== '' && (!x.l.submitted || (S.editing.has(x.d.id) && String(x.l.count) !== x.raw)));
  const bad = rows.filter((x) => !leadCountValid(x.raw));
  if (bad.length) { bad.forEach((x) => { S.errs[x.d.id] = 'Whole numbers only (0, 1, 2 …)'; }); renderLmEntry(); toast('Please check the boxes marked in red', 'Use whole numbers only — nothing was saved.', 'warning'); return; }
  if (!rows.length) { toast('Nothing to save', 'Type a number for at least one dealer first.', 'info', 2600); return; }
  const zeros = rows.filter((x) => +x.raw === 0);
  if (zeros.length && !(await lmConfirmZero(zeros.map((x) => x.d), t))) { toast('Nothing saved', 'Zero leads were not confirmed. Check the entries and try again.', 'info', 2800); return; }
  let updated = 0; let total = 0; let zc = 0; const failed = [];
  rows.forEach((x) => {
    try { const r = Data.saveLead(state.user, x.d.id, t, +x.raw, { zeroConfirmed: +x.raw === 0 }); if (!r.unchanged) { updated += 1; total += +x.raw; if (+x.raw === 0) zc += 1; } S.editing.delete(x.d.id); delete S.drafts[x.d.id]; delete S.errs[x.d.id]; }
    catch (err) { failed.push(`${x.d.name}: ${err.message}`); }
  });
  lmRefresh();
  const remaining = lmTodayStats().pending;
  openModal({ title: 'Daily Update Successful', desc: `${longDate(t)}`, icon: 'circle-check-big', tone: 'green',
    body: `<div class="lm-summary">
      <div><b class="num">${updated}</b><small>Dealers updated</small></div><div><b class="num">${total}</b><small>Total leads recorded</small></div>
      <div><b class="num">${zc}</b><small>Zero leads confirmed</small></div><div class="${remaining ? 'warn' : ''}"><b class="num">${remaining}</b><small>Dealers remaining</small></div></div>
      ${failed.length ? `<div class="alert-box warn">${ico('triangle-exclamation-point')}<div>${failed.map(esc).join('<br/>')}</div></div>` : ''}`,
    foot: '<button class="btn primary" data-close>Done</button>' });
}

/* Edit Lead Count popup — today or any eligible past date the user may edit */
function openLeadEdit(did, day = todayISO(), draft = null) {
  const d = Data.dealer(did); const l = Data.lead(did, day); const can = Data.leadEditable(state.user, d, day);
  const prevTxt = l.submitted ? (l.count === 0 ? '0 — Zero Confirmed' : String(l.count)) : 'Not reported';
  openModal({ title: l.submitted ? 'Edit Lead Count' : 'Enter Lead Count', desc: `${esc(d.name)} · ${esc(longDate(day))}`, icon: 'pencil', tone: 'orange',
    body: `<dl class="kv lm-kv"><dt>Dealer Name</dt><dd>${esc(d.name)}</dd><dt>City</dt><dd>${esc(d.town || '—')}</dd><dt>Reporting Date</dt><dd>${esc(longDate(day))}</dd>
        <dt>Previous Lead Count</dt><dd>${l.submitted ? `${esc(prevTxt)} ${leadBadge(l.status)}` : `<span class="muted">${prevTxt}</span>`}</dd></dl>
      ${can.ok ? `<div class="control"><label for="leN">Updated Lead Count</label><div class="stepper big" id="leStep"><button type="button" class="step" data-le="minus" aria-label="One less">${ico('minus')}</button>
        <input class="lm-in" id="leN" type="text" inputmode="numeric" pattern="[0-9]*" maxlength="3" autocomplete="off" value="${esc(draft ?? (l.submitted ? String(l.count) : ''))}" placeholder="" />
        <button type="button" class="step" data-le="plus" aria-label="One more">${ico('plus')}</button></div><small class="lm-err" id="leErr"></small>
        <p class="hint">The new number replaces the old one (it is not added to it).</p></div>`
      : `<div class="alert-box info">${ico('lock')}<div>${esc(can.reason)}</div></div>`}
      ${l.submitted ? `<p class="hint">Submitted by ${esc(userLabel(l.by, l.rec.byName))} · ${fullStamp(l.at)}${l.rec.mat && l.rec.mat !== l.at ? `<br/>Last changed by ${esc(userLabel(l.rec.mby, l.rec.mbyName))} · ${fullStamp(l.rec.mat)}` : ''}</p>` : ''}`,
    foot: can.ok ? `<button class="btn" data-close>Cancel</button><button class="btn lm-zero" id="leZero">${ico('circle-dashed')}Confirm Zero Leads</button><button class="btn primary" id="leSave">${ico('check')}Save Changes</button>` : '<button class="btn" data-close>Close</button>',
    onMount(el, close) {
      if (!can.ok) return;
      const inp = $('#leN', el); const err = $('#leErr', el);
      const ok = () => { const v = inp.value.trim(); const good = v === '' || leadCountValid(v); err.textContent = good ? '' : 'Whole numbers only (0, 1, 2 …)'; $('#leStep', el).classList.toggle('bad', !good); return good; };
      inp.oninput = ok;
      $$('[data-le]', el).forEach((b) => { b.onclick = () => { const c = inp.value.trim(); let n = leadCountValid(c) ? +c : null; if (b.dataset.le === 'plus') n = n == null ? 1 : Math.min(999, n + 1); else if (n == null) return; else n = Math.max(0, n - 1); inp.value = String(n); ok(); }; });
      const zeroFlow = async () => { const keep = inp.value; close(); if (await lmConfirmZero([d], day)) lmCommit(did, day, 0, true); else openLeadEdit(did, day, keep); };
      $('#leZero', el).onclick = zeroFlow;
      const save = () => {
        const v = inp.value.trim();
        if (v === '') { err.textContent = 'Type the number of leads first'; inp.focus(); return; }
        if (!ok()) { inp.focus(); return; }
        if (+v === 0) { zeroFlow(); return; }
        if (lmCommit(did, day, +v, false)) close();
      };
      $('#leSave', el).onclick = save; inp.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); save(); } };
      setTimeout(() => { inp.focus(); inp.select(); }, 80);
    } });
}

/* ---- Lead History: filters, calendar matrix, list ---- */
function lmHistDealers(days) {
  const f = lmState().f; const admin = state.user.role === 'admin';
  return Data.dealersFor(state.user)
    .filter((d) => days.some((x) => lmCell(d, x) !== 'na'))
    .filter((d) => f.dealer === 'all' || d.id === f.dealer)
    .filter((d) => f.city === 'all' || d.town === f.city)
    .filter((d) => !admin || f.rm === 'all' || days.some((x) => Data.leadRmOn(d.id, x) === f.rm))
    .sort((a, b) => a.name.localeCompare(b.name));
}
const lmCellIn = (d, day) => { const f = lmState().f; const s = lmCell(d, day); if (s === 'na') return false; if (state.user.role === 'admin' && f.rm !== 'all' && Data.leadRmOn(d.id, day) !== f.rm) return false; return f.status === 'all' || s === f.status; };

function renderLmHist() {
  const S = lmState(); const f = S.f; const el = $('#lmHist'); if (!el) return; const admin = state.user.role === 'admin';
  const days = lmRangeDays(f); const scope = Data.dealersFor(state.user);
  const cities = [...new Set(scope.map((d) => d.town).filter(Boolean))].sort();
  const rmOpts = admin ? DB.rms.slice().sort((a, b) => a.name.localeCompare(b.name)) : [];
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const active = ['dealer', 'city', 'rm', 'status', 'date'].some((k) => f[k] !== LM_DEFAULT[k]) || f.range !== '30';
  const label = f.date ? fmtDate(f.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : (LM_RANGES.find((r) => r[0] === f.range) || [0, ''])[1];
  el.innerHTML = `<div class="card-head"><div><h3>${ico('calendar-days')}Lead History – Last 30 Days</h3><p>${esc(label)} · ${fmtDate(days[days.length - 1])} – ${fmtDate(days[0], { day: 'numeric', month: 'short', year: 'numeric' })} · ${days.length} day${days.length === 1 ? '' : 's'} · click a box to enter or change a number</p></div>
      <div class="lm-hist-actions"><div class="seg" role="tablist" aria-label="History view"><button class="${S.view === 'matrix' ? 'on' : ''}" data-lv="matrix" role="tab" aria-selected="${S.view === 'matrix'}">${ico('grid-3x3', 'style="width:14px;height:14px;vertical-align:-2px"')} Calendar</button><button class="${S.view === 'list' ? 'on' : ''}" data-lv="list" role="tab" aria-selected="${S.view === 'list'}">${ico('list', 'style="width:14px;height:14px;vertical-align:-2px"')} List</button></div>
        <button class="btn sm" data-lh="history">${ico('rotate-ccw-clock')}View History</button><button class="btn sm" data-lh="export">${ico('file-down')}Export</button></div></div>
    <div class="lm-filters">
      <div class="control"><label for="lfDealer">Dealer</label><select class="select" id="lfDealer">${opt('all', 'All Dealers', f.dealer)}${scope.slice().sort((a, b) => a.name.localeCompare(b.name)).map((d) => opt(d.id, d.name, f.dealer)).join('')}</select></div>
      <div class="control"><label for="lfCity">City</label><select class="select" id="lfCity">${opt('all', 'All Cities', f.city)}${cities.map((c) => opt(c, c, f.city)).join('')}</select></div>
      ${admin ? `<div class="control"><label for="lfRm">Regional Manager</label><select class="select" id="lfRm">${opt('all', 'All Regional Managers', f.rm)}${rmOpts.map((r) => opt(r.id, r.name, f.rm)).join('')}</select></div>` : ''}
      <div class="control"><label for="lfStatus">Status</label><select class="select" id="lfStatus">${opt('all', 'All Statuses', f.status)}${opt('submitted', 'Submitted', f.status)}${opt('zero', 'Zero Confirmed', f.status)}${opt('pending', 'Pending', f.status)}</select></div>
      <div class="control"><label for="lfRange">Date Range</label><select class="select" id="lfRange">${LM_RANGES.map(([v, l]) => opt(v, l, f.date ? '' : f.range)).join('')}${f.date ? '<option selected value="">Single date</option>' : ''}</select></div>
      <div class="control"><label for="lfDate">Date</label><input class="text-input" type="date" id="lfDate" max="${todayISO()}" value="${esc(f.date)}" /></div>
      ${f.range === 'custom' && !f.date ? `<div class="control"><label for="lfFrom">From</label><input class="text-input" type="date" id="lfFrom" max="${todayISO()}" value="${esc(f.from || days[days.length - 1])}" /></div><div class="control"><label for="lfTo">To</label><input class="text-input" type="date" id="lfTo" max="${todayISO()}" value="${esc(f.to || days[0])}" /></div>` : ''}
      <div class="control lm-reset"><label>&nbsp;</label><button class="btn ${active ? '' : 'ghost'}" data-lh="reset" ${active ? '' : 'disabled'}>${ico('rotate-ccw')}Reset Filters</button></div>
    </div>
    <div class="lm-legend"><span><i class="s-submitted"></i>Leads Submitted</span><span><i class="s-zero"></i>Zero Confirmed</span><span><i class="s-pending"></i>Pending Submission</span><span><i class="s-na"></i>Not in campaign yet</span></div>
    <div id="lmHistBody"></div>`;
  icons(el);
  if (S.view === 'matrix') renderLmMatrix(days); else renderLmList(days);
  if (!el.dataset.bound) { el.dataset.bound = '1'; bindLmHist(el); }
}
function bindLmHist(el) {
  const S = lmState();
  el.addEventListener('change', (e) => {
    const f = S.f; const id = e.target.id; const v = e.target.value;
    if (id === 'lfDealer') f.dealer = v; else if (id === 'lfCity') f.city = v; else if (id === 'lfRm') f.rm = v; else if (id === 'lfStatus') f.status = v;
    else if (id === 'lfRange') { if (!v) return; f.range = v; f.date = ''; if (v === 'custom' && !f.from) { f.from = addDays(todayISO(), -6); f.to = todayISO(); } }
    else if (id === 'lfDate') f.date = v;
    else if (id === 'lfFrom') f.from = v; else if (id === 'lfTo') f.to = v; else return;
    renderLmHist();
  });
  el.addEventListener('click', (e) => {
    const v = e.target.closest('[data-lv]'); if (v) { S.view = v.dataset.lv; renderLmHist(); return; }
    const h = e.target.closest('[data-lh]');
    if (h) { if (h.dataset.lh === 'reset') { S.f = { ...LM_DEFAULT }; renderLmHist(); } if (h.dataset.lh === 'export') openLeadExport(); if (h.dataset.lh === 'history') openLeadActivity(); return; }
    const c = e.target.closest('[data-cell]'); if (c) { const [did, day] = c.dataset.cell.split('|'); openLeadEdit(did, day); }
  });
  el.addEventListener('keydown', (e) => { const c = e.target.closest('[data-cell]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); } });
}
function renderLmMatrix(days) {
  const body = $('#lmHistBody'); const t = todayISO(); const f = lmState().f;
  const ds = lmHistDealers(days).filter((d) => f.status === 'all' || days.some((x) => lmCellIn(d, x)));
  if (!ds.length) { body.innerHTML = `<div class="card-body">${emptyState('calendar-x', 'No lead records match', 'Try another date range or press Reset Filters.')}</div>`; icons(body); return; }
  const head = (x) => (x === t ? 'Today' : x === addDays(t, -1) ? 'Yesterday' : fmtDate(x));
  const cell = (d, x) => {
    const s = lmCell(d, x); const inn = lmCellIn(d, x); const l = Data.lead(d.id, x);
    if (s === 'na') return `<td class="lm-c s-na ${x === t ? 'is-today' : ''}" title="${esc(d.name)} was not in the campaign on ${fmtDate(x)}"></td>`;
    const can = Data.leadEditable(state.user, d, x).ok;
    const tip = `${d.name} · ${fmtDate(x, { weekday: 'short', day: 'numeric', month: 'short' })} · ${LEAD_ST[s].label}${l.submitted ? ` · ${l.count} lead${l.count === 1 ? '' : 's'}` : ''}${can ? ` · click to ${l.submitted ? 'edit' : 'enter'}` : ''}`;
    return `<td class="lm-c s-${s} ${x === t ? 'is-today' : ''} ${inn ? '' : 'dim'} ${can ? 'can' : ''}" ${can ? `data-cell="${esc(d.id)}|${x}" tabindex="0" role="button"` : ''} title="${esc(tip)}" aria-label="${esc(tip)}">${l.submitted ? l.count : '—'}</td>`;
  };
  const tot = (d) => { const xs = days.filter((x) => lmCellIn(d, x) && Data.lead(d.id, x).submitted); return xs.length ? sum(xs.map((x) => Data.lead(d.id, x).count)) : null; };
  const dayTot = (x) => { const xs = ds.filter((d) => lmCellIn(d, x) && Data.lead(d.id, x).submitted); return xs.length ? sum(xs.map((d) => Data.lead(d.id, x).count)) : null; };
  const grand = ds.map(tot).filter((v) => v != null);
  body.innerHTML = `<div class="lm-mx-wrap" tabindex="0" aria-label="Lead calendar"><table class="lm-mx">
    <thead><tr><th class="lm-sl" scope="col">Dealer</th>${days.map((x) => `<th scope="col" class="${x === t ? 'is-today' : ''}"><span>${head(x)}</span><small>${fmtDate(x, { weekday: 'short' })}${x === t || x === addDays(t, -1) ? ` ${fmtDate(x)}` : ''}</small></th>`).join('')}<th scope="col" class="lm-tot">Total</th></tr></thead>
    <tbody>${ds.map((d) => `<tr><th scope="row" class="lm-sl"><b>${esc(d.name)}</b><small>${esc(d.town || '')}</small></th>${days.map((x) => cell(d, x)).join('')}<td class="lm-tot num">${tot(d) ?? '—'}</td></tr>`).join('')}</tbody>
    <tfoot><tr><th scope="row" class="lm-sl">Daily Total</th>${days.map((x) => `<td class="num ${x === t ? 'is-today' : ''}">${dayTot(x) ?? '—'}</td>`).join('')}<td class="lm-tot num">${grand.length ? sum(grand) : '—'}</td></tr></tfoot>
  </table></div>`;
}
function lmListRows(days, { useFilters = true } = {}) {
  const ds = useFilters ? lmHistDealers(days) : Data.dealersFor(state.user);
  const rows = [];
  days.forEach((x) => ds.forEach((d) => { const s = lmCell(d, x); if (s === 'na') return; if (useFilters && !lmCellIn(d, x)) return; rows.push({ d, day: x, s, l: Data.lead(d.id, x) }); }));
  return rows;
}
function renderLmList(days) {
  const rows = lmListRows(days);
  DataTable('lmHistBody', { columns: [
    { key: 'day', label: 'Reporting Date', value: (r) => r.day, render: (r) => `<span class="nowrap">${fmtDate(r.day, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>` },
    { key: 'd', label: 'Dealer', value: (r) => r.d.name, render: (r) => `<div class="cell-main"><b>${esc(r.d.name)}</b><small>${esc(r.d.id)}</small></div>` },
    { key: 'city', label: 'City', value: (r) => r.d.town || '' },
    { key: 'n', label: 'Leads', value: (r) => (r.l.submitted ? r.l.count : -1), render: (r) => `<b class="num lm-n ${r.s}">${r.l.submitted ? r.l.count : '—'}</b>` },
    { key: 's', label: 'Status', value: (r) => LEAD_ST[r.s].label, render: (r) => leadBadge(r.s) },
    { key: 'tm', label: 'Timing', value: (r) => Data.timingFor('lead', r.day, r.l.rec), render: (r) => timingBadge(Data.timingFor('lead', r.day, r.l.rec)) },
    { key: 'u', label: 'Last Updated', value: (r) => (r.l.submitted ? r.l.rec.mat || r.l.at : ''), render: (r) => (r.l.submitted ? `<span class="nowrap">${fullStamp(r.l.rec.mat || r.l.at)}</span><small class="muted" style="display:block">${esc(userLabel(r.l.rec.mby || r.l.by, r.l.rec.mbyName || r.l.rec.byName))}</small>` : '<span class="muted">—</span>') },
    { key: 'a', label: 'Action', sortable: false, render: (r) => (Data.leadEditable(state.user, r.d, r.day).ok ? `<button class="btn sm ${r.l.submitted ? '' : 'primary'}" data-cell="${esc(r.d.id)}|${r.day}">${ico(r.l.submitted ? 'pencil' : 'plus')}${r.l.submitted ? 'Edit' : 'Enter'}</button>` : '<span class="muted">—</span>') },
  ], rows, pageSize: 15, defaultSort: 'day', defaultDir: -1, striped: true, searchPlaceholder: 'Search dealer or city…', emptyHTML: emptyState('calendar-x', 'No lead records match', 'Try another date range or press Reset Filters.') });
}

/* ---- Export ---- */
function openLeadExport() {
  const t = todayISO(); const f = lmState().f; const fdays = lmRangeDays(f);
  const sets = [['today', "Today's Leads", [t], false], ['7', 'Last 7 Days', dateRange(addDays(t, -6), t).reverse(), false], ['30', 'Last 30 Days', dateRange(addDays(t, -29), t).reverse(), false],
    ['range', `Selected Date Range (${fmtDate(fdays[fdays.length - 1])} – ${fmtDate(fdays[0])})`, fdays, false], ['filtered', 'Filtered Dealer Records (current filters)', fdays, true]];
  openModal({ title: 'Export Leads', desc: state.user.role === 'admin' ? 'All dealers' : 'Your assigned dealers only', icon: 'file-down', tone: 'green',
    body: `<div class="control"><label>What to export</label><div class="radio-list">${sets.map(([k, l, ds, fl], i) => `<label class="opt"><input type="radio" name="leSet" value="${k}" ${i === 2 ? 'checked' : ''} /> ${esc(l)} <span class="chip">${lmListRows(ds, { useFilters: fl }).length} rows</span></label>`).join('')}</div></div>
      <div class="control"><label>File type</label><div class="toggle-row"><label class="opt"><input type="radio" name="leFmt" value="xlsx" checked /> Excel (.xlsx)</label><label class="opt"><input type="radio" name="leFmt" value="csv" /> CSV</label></div></div>
      <p class="hint">Confirmed zero is exported as <b>0 · Zero Confirmed</b>; missing reports are left blank and marked <b>Pending</b>.</p>`,
    foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="leGo">${ico('file-down')}Export</button>`,
    onMount(el, close) {
      $('#leGo', el).onclick = () => {
        const k = $('input[name=leSet]:checked', el).value; const fmtSel = $('input[name=leFmt]:checked', el).value;
        const [, lab, ds, fl] = sets.find((s) => s[0] === k);
        const rows = lmListRows(ds, { useFilters: fl }).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.d.name.localeCompare(b.d.name)));
        if (!rows.length) { toast('Nothing to export', 'No lead records in this selection.', 'info'); return; }
        const header = ['Reporting Date', 'Dealer ID', 'Dealer Business Name', 'City', 'District', 'Regional Manager', 'Sales Executive', 'Lead Count', 'Reporting Status', 'Timing', 'Submitted By', 'Submission Date and Time', 'Last Modified By', 'Last Modified Date and Time'];
        const stamp = (ts) => (ts ? new Date(ts).toLocaleString('en-GB', { timeZone: APP.tz, day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '');
        const data = rows.map((r) => { const rec = r.l.rec; const rmId = (rec && rec.rm) || Data.leadRmOn(r.d.id, r.day);
          return [r.day, r.d.id, r.d.name, r.d.town || '', r.d.district || '', (Data.rm(rmId) || {}).name || '', (Data.se(r.d.seId) || {}).name || '', r.l.submitted ? r.l.count : '', LEAD_ST[r.s].label, TIMING[Data.timingFor('lead', r.day, r.l.rec)].label,
            rec ? userLabel(rec.by, rec.byName) : '', rec ? stamp(rec.at) : '', rec ? userLabel(rec.mby || rec.by, rec.mbyName || rec.byName) : '', rec ? stamp(rec.mat || rec.at) : '']; });
        const name = `leads-${k}-${t}`; let p;
        if (fmtSel === 'xlsx' && hasXLSX()) {
          const X = window.XLSX; const ws = X.utils.aoa_to_sheet([header, ...data]);
          ws['!cols'] = header.map((h, i) => ({ wch: Math.min(40, Math.max(12, h.length + 2, ...data.map((r) => String(r[i] ?? '').length + 1))) }));
          const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Leads');
          p = saveFile(`${name}.xlsx`, X.write(wb, { bookType: 'xlsx', type: 'array' }), `${data.length} lead rows exported to Excel.`);
        } else p = saveFile(`${name}.csv`, csvText(header, data, ''), `${data.length} lead rows exported (CSV).`);
        p.then((ok) => { if (ok) { Data.log({ action: 'Lead records exported', next: `${lab} · ${data.length} row(s)`, remarks: fmtSel.toUpperCase() }); Data.save(); } });
        close();
      };
    } });
}
/* ---- Lead activity history (scope-limited) ---- */
const LEAD_ACTIONS = ['New lead submission', 'Zero leads confirmed', 'Historical lead entry', 'Lead count edited', 'Administrative correction'];
function openLeadActivity() {
  const ids = new Set(Data.dealersFor(state.user).map((d) => d.id));
  const rows = DB.activity.filter((a) => LEAD_ACTIONS.includes(a.action) && (state.user.role === 'admin' || ids.has(a.dealerId)));
  openModal({ title: 'Lead Activity History', desc: state.user.role === 'admin' ? 'All lead changes · recorded automatically' : 'Changes for your assigned dealers · recorded automatically', icon: 'rotate-ccw-clock', tone: 'green', wide: true,
    body: '<div id="lmAct"></div>', foot: '<button class="btn" data-close>Close</button>',
    onMount() {
      if (!rows.length) { $('#lmAct').innerHTML = emptyState('rotate-ccw-clock', 'No lead activity yet', 'Every submission and change will be listed here.'); icons($('#lmAct')); return; }
      DataTable('lmAct', { columns: [
        { key: 'ts', label: 'When', value: (a) => a.ts, render: (a) => `<span class="nowrap">${fullStamp(a.ts)}</span>` },
        { key: 'act', label: 'Action', value: (a) => a.action, render: (a) => `<b>${esc(a.action)}</b>` },
        { key: 'd', label: 'Dealer', value: (a) => (Data.dealer(a.dealerId) || {}).name || a.dealerId },
        { key: 'day', label: 'Reporting Date', value: (a) => a.leadDay || '', render: (a) => (a.leadDay ? dmy(a.leadDay) : '—') },
        { key: 'p', label: 'Previous', value: (a) => a.prev, render: (a) => (a.prev === '' ? '<span class="muted">—</span>' : `<span class="num">${esc(a.prev)}</span>`) },
        { key: 'n', label: 'Updated', value: (a) => a.next, render: (a) => `<b class="num">${esc(a.next)}</b>` },
        { key: 'by', label: 'Updated By', value: (a) => a.by },
      ], rows, pageSize: 8, defaultSort: 'ts', defaultDir: -1, striped: true });
    } });
}

/* =====================================================================
   18. DAILY VEHICLE VERIFICATION — one-tap Yes/No, remarks, locked history
   One record per vehicle per reporting date (a vehicle is at one dealer
   allocation per day), stored with its Allocation ID in DB.verifications[day][vehicleId].
   Storage: LocalStorage in this browser only.
   ===================================================================== */
const DV_ST = {
  available: { label: 'Available', cls: 'b-verified', icon: 'circle-check', color: '#10B981' },
  unavailable: { label: 'Not Available', cls: 'b-mismatch', icon: 'circle-x', color: '#EF4444' },
  pending: { label: 'Pending Verification', cls: 'b-pending', icon: 'clock', color: '#F59E0B' },
  notverified: { label: 'Not Verified', cls: 'b-pending', icon: 'clock', color: '#F59E0B' },
  na: { label: 'Not Applicable', cls: 'b-neutral', icon: 'minus', color: '#94A3B8' },
};
const dvBadge = (s) => `<span class="badge ${DV_ST[s].cls} dv-badge">${ico(DV_ST[s].icon)}${esc(DV_ST[s].label)}</span>`;
const DV_DEFAULT = { q: '', dealer: 'all', city: 'all', rm: 'all', status: 'all', date: '', range: '30', from: '', to: '' };
const DV_ACTIONS = ['Vehicle confirmed available', 'Vehicle confirmed unavailable', "Today's verification corrected", 'RM remarks added', 'RM remarks updated', 'Verification record locked'];
const dvState = () => { if (!state.dv) state.dv = { q: '', changing: new Set(), prompt: null, view: null, f: { ...DV_DEFAULT } }; return state.dv; };
const clock12 = (ts) => new Date(ts).toLocaleTimeString('en-US', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
const clock12s = (ts) => new Date(ts).toLocaleTimeString('en-US', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit', hour12: true });
const dvStatusOf = (rec) => (rec ? (rec.available ? 'available' : 'unavailable') : null);

/* Cell state for one allocation (vehicle at one dealer) on one date */
function dvCell(a, day) {
  const rec = Data.verification(a.vehicleId, day);
  if (rec && (!rec.allocationId || rec.allocationId === a.id)) return dvStatusOf(rec);
  const inside = a.from && a.from <= day && (!a.to || day < a.to) && day <= todayISO();
  if (!inside) return 'na';
  return day === todayISO() ? 'pending' : 'notverified';
}
const dvRecOf = (a, day) => { const rec = Data.verification(a.vehicleId, day); return rec && (!rec.allocationId || rec.allocationId === a.id) ? rec : null; };

/* Vehicles due today in the user's scope, ordered pending → not available → available, then A–Z */
function dvTodayVehicles() {
  const t = todayISO(); const rank = { pending: 0, unavailable: 1, available: 2 };
  return Data.vehiclesOf(Data.dealersFor(state.user).map((d) => d.id)).filter((v) => Data.verifEligible(v, t))
    .map((v) => ({ v, d: Data.dealer(v.dealerId), s: dvStatusOf(Data.verification(v.id, t)) || 'pending' }))
    .sort((x, y) => rank[x.s] - rank[y.s] || x.d.name.localeCompare(y.d.name) || x.v.chassis.localeCompare(y.v.chassis));
}
function dvTodayStats() {
  const rows = dvTodayVehicles(); const n = (s) => rows.filter((r) => r.s === s).length;
  const done = n('available') + n('unavailable');
  return { t: todayISO(), rows, due: rows.length, available: n('available'), unavailable: n('unavailable'), pending: n('pending'), done, pct: rows.length ? pct(done, rows.length) : null };
}

function renderDailyVerif(page) {
  const S = dvState(); const t = todayISO(); state.dvDay = t;
  if (!S.view) S.view = window.matchMedia('(max-width: 760px)').matches ? 'list' : 'matrix';
  page.innerHTML = `${pageHead({ eyebrow: 'DAILY OPERATIONS', icon: 'scan-line', title: 'Daily Vehicle Verification', sub: 'Confirm the daily availability of vehicles deployed across your dealer network.',
    actions: `<div class="lm-date"><span class="lm-today-badge">${ico('calendar-check')}Today's Verification</span><b id="dvDate">${longDate(t)}</b><small>Sri Lanka time · set automatically</small></div>` })}
    <div class="kpi-grid k5" id="dvKpis"></div>
    <section class="card lm-entry dv-today" id="dvToday"></section>
    <section class="card lm-hist" id="dvHist"></section>
`;
  renderDvKpis(); renderDvToday(); renderDvHist();
  if (state.dvFocus) { const vid = state.dvFocus; state.dvFocus = null; setTimeout(() => dvFocusRow(vid), 60); }
  clearInterval(state.dvTick);
  state.dvTick = setInterval(() => {
    if (state.route !== 'daily-verification' || !page.isConnected) { clearInterval(state.dvTick); return; }
    if (todayISO() !== state.dvDay) { Data.normalizeVerifs(); Data.save(); S.changing.clear(); S.prompt = null; renderDailyVerif(page); icons(page); }
  }, 30000);
}
function dvRefresh() {
  renderNav(); updateBell();
  if (state.route === 'daily-verification') { renderDvKpis(); renderDvToday(); renderDvHist(); }
  else if (state.route === 'dashboard') renderDashBody();
}
function dvFocusRow(vid) {
  const row = $(`#dvToday .dv-row[data-vid="${vid}"]`); if (!row) return;
  const S = dvState(); if (row.classList.contains('hidden')) { S.q = ''; renderDvToday(); return dvFocusRow(vid); }
  row.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
  row.classList.remove('lm-flash'); void row.offsetWidth; row.classList.add('lm-flash');
  const b = $('.dv-yes', row) || $('.dv-note', row); if (b) b.focus({ preventScroll: true });
}

function renderDvKpis() {
  const s = dvTodayStats(); const el = $('#dvKpis'); if (!el) return;
  el.innerHTML = [
    kpi({ label: 'Vehicles Deployed', value: s.due, icon: 'car', color: '#14B8A6', grad: 'var(--grad-northern)', desc: 'Allocated and at the dealer today' }),
    kpi({ label: 'Available Today', value: s.available, icon: 'circle-check-big', color: '#10B981', desc: 'Confirmed YES', bar: s.due ? pct(s.available, s.due) : null }),
    kpi({ label: 'Not Available', value: s.unavailable, icon: 'circle-x', color: '#EF4444', desc: 'Confirmed NO · Admin alerted', glow: s.unavailable > 0 }),
    kpi({ label: 'Pending Verification', value: s.pending, icon: 'clock', color: '#F59E0B', desc: s.pending ? 'Still to check today' : s.due ? 'All vehicles checked' : '—', glow: s.pending > 0 }),
    kpi({ label: 'Verification Completion', value: s.pct || 0, suffix: s.pct == null ? '' : '%', text: s.pct == null ? 'Not Applicable' : null, icon: 'clipboard-check', color: '#F0440A', grad: 'var(--grad-sunset)', desc: s.due ? `${s.done} of ${s.due} vehicles verified` : 'No vehicles due today', bar: s.pct }),
  ].join('');
  icons(el); animateCounters(el);
}

function renderDvToday() {
  const S = dvState(); const el = $('#dvToday'); if (!el) return;
  const s = dvTodayStats(); const admin = state.user.role === 'admin'; const w = !state.user.preview;
  const drafts = (DB.verifDrafts || {})[s.t] || {};
  const remindBox = (v, d, rec) => {
    if (!admin || state.user.preview) return '';
    const rm = Data.rm(d.rmId); const can = rm && Data.rmRecipient(rm.id).length;
    const leadDone = !!((DB.leads[d.id] || {})[s.t]); const verDone = !!rec;
    const last = Data.lastRmReminder(v.id, s.t);
    const box = (k, label, done) => `<label class="dv-rk ${done ? 'done' : ''}"><input type="checkbox" data-rk="${k}" ${!done && can ? 'checked' : ''} ${can ? '' : 'disabled'} /><span>${label}</span><em>${done ? 'done' : 'pending'}</em></label>`;
    return `<div class="dv-remind" role="group" aria-label="Remind ${esc(rm ? rm.name : 'RM')} about ${esc(d.name)}">
      <div class="dv-rh">${ico('bell-ring')}<span>Remind <b>${esc(rm ? rm.name : 'RM')}</b></span></div>
      ${box('leads', 'Leads', leadDone)}${box('verif', 'Stock verification', verDone)}
      <button type="button" class="btn sm dv-rsend" data-dv="remind" ${can && !(leadDone && verDone) ? '' : 'disabled'} ${can ? '' : `title="${esc(rm ? `${rm.name} has no sign-in account` : 'No RM assigned')}"`}>${ico('send')}Send reminder</button>
      ${last ? `<small class="dv-rlast">${ico('check')}Sent ${clock12(last.at)} · ${esc(last.items.join(' + '))}</small>` : can ? '' : `<small class="dv-rlast warn">${rm ? 'No sign-in account' : 'No RM assigned'}</small>`}
    </div>`;
  };
  const row = ({ v, d, s: st }) => {
    const rec = Data.verification(v.id, s.t); const changing = S.changing.has(v.id); const showBtns = w && (!rec || changing);
    const note = rec ? rec.note || '' : drafts[v.id] || ''; const ask = S.prompt === v.id && st === 'unavailable' && !note;
    const rm = Data.rm(d.rmId) || {}; const hold = Data.holdingDays(v); const ship = Data.shipmentAgeing(v);
    return `<div class="dv-row s-${st} ${changing ? 'editing' : ''}" data-vid="${esc(v.id)}" data-q="${esc(`${d.name} ${d.town || ''} ${v.chassis} ${d.id} ${admin ? rm.name || '' : ''}`.toLowerCase())}">
      <div class="dv-dealer"><b>${esc(d.name)}</b><small>${ico('map-pin')}${esc(d.town || '—')}</small>${admin ? `<span class="rm-dot"><i style="background:${rm.color || '#94A3B8'}"></i>${esc(rm.name || '—')}</span>` : ''}</div>
      <div class="dv-veh"><div class="dv-vline"><span class="dv-model">${esc(Data.model(v.modelId).short)}</span>${colourChip(v.colourId)}</div>
        <span class="chassis">${esc(v.chassis)}</span>
        <div class="dv-ages"><span>At dealer <b>${hold ?? '—'}</b>d ${ageBadge(hold)}</span><span>Ageing <b>${ship ?? '—'}</b>d ${ageBadge(ship)}</span></div></div>
      <div class="dv-avail">${showBtns ? `<small class="dv-q">Is the allocated vehicle shown here physically available at this dealer today?</small>
          <div class="dv-yn"><button type="button" class="dv-yes ${changing && st === 'available' ? 'cur' : ''}" data-dv="yes" aria-label="Yes, ${esc(v.chassis)} is available at ${esc(d.name)}">${ico('check')}YES</button><button type="button" class="dv-no ${changing && st === 'unavailable' ? 'cur' : ''}" data-dv="no" aria-label="No, ${esc(v.chassis)} is not available at ${esc(d.name)}">${ico('x')}NO</button></div>
          ${changing ? '<button type="button" class="link-btn dv-cancel" data-dv="cancel">Cancel</button>' : ''}`
        : `${dvBadge(st)}${w ? '<button type="button" class="link-btn dv-change" data-dv="change">Change Status</button>' : ''}`}</div>
      <div class="dv-rem"><label class="sr-only" for="dvn-${esc(v.id)}">RM remarks for ${esc(d.name)}</label>
        <textarea class="text-input dv-note ${ask ? 'ask' : ''}" id="dvn-${esc(v.id)}" rows="1" maxlength="500" placeholder="${st === 'unavailable' ? 'Reason, e.g. vehicle at workshop' : 'Enter remarks, if any...'}" ${w ? '' : 'disabled'}>${esc(note)}</textarea>
        ${ask ? `<small class="dv-ask">${ico('message-square-text')}Please add a short reason — e.g. “Vehicle sent to workshop” or “Different chassis at dealer”.</small>` : ''}<small class="dv-saved" aria-live="polite"></small></div>
      <div class="dv-time">${timingBadge(Data.timingFor('ver', s.t, rec))}${rec ? `<b>${clock12(rec.at)}</b><small>${dmy(s.t)} · ${esc(userLabel(rec.by, rec.byName))}</small>${rec.mat && rec.mat !== rec.at ? `<small class="dv-chg">Changed ${clock12s(rec.mat)} · ${esc(userLabel(rec.mby, rec.mbyName))}</small>` : ''}` : '<span class="muted">Not verified yet</span>'}${remindBox(v, d, rec)}</div>
    </div>`;
  };
  el.innerHTML = `<div class="card-head lm-entry-head"><div><h3>${ico('scan-line')}Today's Vehicle Verification</h3><p>Confirm whether the allocated vehicle is physically available at each dealer location today.</p></div>
      <div class="lm-progress"><div class="top"><b>Today's Verification Progress</b><span>${s.pct == null ? 'Not Applicable' : `${s.pct}% Complete`}</span></div>
        <div class="prog" role="progressbar" aria-valuenow="${s.pct || 0}" aria-valuemin="0" aria-valuemax="100" aria-label="Today's verification progress"><i style="width:${s.pct || 0}%"></i></div>
        <small>${s.due ? `<b>${s.done}</b> of <b>${s.due}</b> vehicles verified` : 'No vehicles are due for verification today'}</small><small class="cut-info ${cutoffInfo('ver').cls}">${ico('clock')}${esc(cutoffInfo('ver').text)}</small></div></div>${cutBlockHTML('ver')}
    ${s.rows.length ? `<div class="dv-instr">${ico('info')}<span><b>Is the allocated vehicle shown physically available at this dealer today?</b> Tap <b class="y">YES</b> only if the chassis number shown is at the dealer. If it is missing or a different chassis is there, tap <b class="n">NO</b> and add a remark. Date, time and your name are saved automatically.</span></div>
      <div class="lm-search"><label class="lm-find">${ico('search')}<span class="sr-only">Search today's vehicles</span><input id="dvQ" type="search" autocomplete="off" placeholder="Search dealer name, city or chassis number..." value="${esc(S.q || '')}" /></label><span class="lm-qinfo" id="dvQn" aria-live="polite"></span></div>
      <div class="lm-nomatch hidden" id="dvNoMatch">${ico('search-x')}<div><b>No vehicle matches “<span></span>”</b><small>Check the spelling, or clear the search.</small></div><button class="btn sm" data-dv="clearq">Clear search</button></div>
      <div class="dv-list"><div class="dv-row dv-headrow" aria-hidden="true"><div>Dealer · City${admin ? ' · RM' : ''}</div><div>Vehicle · Colour · Chassis</div><div>Availability</div><div>RM Remarks</div><div>Verified Time</div></div>
        ${s.rows.map(row).join('')}</div>`
      : `<div class="card-body">${emptyState('car', 'No vehicles to verify today', admin ? 'Vehicles appear here once they are allocated and delivered to a dealer (Vehicle Allocation).' : 'No vehicles are currently allocated to your assigned dealers.')}</div>`}`;
  icons(el); dvApplyQ();
  if (!el.dataset.bound) { el.dataset.bound = '1'; bindDvToday(el); }
}
function dvApplyQ() {
  const S = dvState(); const q = (S.q || '').trim().toLowerCase(); const el = $('#dvToday'); if (!el) return 0;
  const rows = $$('.dv-row[data-vid]', el); let shown = 0;
  rows.forEach((r) => { const hit = !q || q.split(/\s+/).every((x) => r.dataset.q.includes(x)); r.classList.toggle('hidden', !hit); if (hit) shown += 1; });
  const info = $('#dvQn', el); if (info) info.innerHTML = q ? `<b>${shown}</b> of ${rows.length} vehicle${rows.length === 1 ? '' : 's'}` : `${rows.length} vehicle${rows.length === 1 ? '' : 's'} due today`;
  const nm = $('#dvNoMatch', el); if (nm) { nm.classList.toggle('hidden', !(q && !shown)); $('span', nm).textContent = S.q || ''; }
  const head = $('.dv-headrow', el); if (head) head.classList.toggle('hidden', !!q && !shown);
  return shown;
}
function bindDvToday(el) {
  const S = dvState(); const timers = {};
  const rowOf = (n) => n.closest('.dv-row[data-vid]');
  const saveNote = (ta, quiet) => {
    const vid = rowOf(ta).dataset.vid; clearTimeout(timers[vid]);
    try {
      const r = Data.saveVerifRemarks(state.user, vid, ta.value);
      const tag = $('.dv-saved', rowOf(ta)); if (tag && !r.unchanged) { tag.textContent = r.draft ? 'Saved · will be stored with your YES / NO' : 'Remarks saved'; tag.classList.add('on'); setTimeout(() => tag.classList.remove('on'), 2200); }
      if (!r.unchanged && S.prompt === vid && ta.value.trim()) { S.prompt = null; ta.classList.remove('ask'); const a = $('.dv-ask', rowOf(ta)); if (a) a.remove(); }
      if (!r.unchanged && !r.draft && !quiet) toast('Remarks saved', `${Data.dealer(Data.vehicle(vid).dealerId).name} · ${clock12s(new Date().toISOString())}`, 'info', 1800);
    } catch (err) { toast('Remarks not saved', err.message, 'error'); }
  };
  el.addEventListener('input', (e) => {
    if (e.target.id === 'dvQ') { S.q = e.target.value; dvApplyQ(); return; }
    const ta = e.target.closest('.dv-note'); if (!ta) return;
    ta.style.height = 'auto'; ta.style.height = `${Math.min(140, ta.scrollHeight)}px`;
    const vid = rowOf(ta).dataset.vid; clearTimeout(timers[vid]); timers[vid] = setTimeout(() => saveNote(ta, true), 900);
  });
  el.addEventListener('focusout', (e) => { const ta = e.target.closest && e.target.closest('.dv-note'); if (ta) saveNote(ta, true); });
  el.addEventListener('change', (e) => {
    const c = e.target.closest && e.target.closest('[data-rk]'); if (!c) return;
    const box = c.closest('.dv-remind'); const btn = $('.dv-rsend', box); if (btn) btn.disabled = !$$('[data-rk]:checked', box).length;
  });
  el.addEventListener('keydown', (e) => {
    if (e.target.id === 'dvQ') {
      if (e.key === 'Enter') { e.preventDefault(); const r = $('#dvToday .dv-row[data-vid]:not(.hidden)'); if (r) dvFocusRow(r.dataset.vid); }
      if (e.key === 'Escape') { e.target.value = ''; S.q = ''; dvApplyQ(); }
    }
  });
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-dv]'); if (!b) return; const act = b.dataset.dv;
    if (act === 'clearq') { S.q = ''; const q = $('#dvQ'); if (q) { q.value = ''; q.focus(); } dvApplyQ(); return; }
    const row = rowOf(b); if (!row) return; const vid = row.dataset.vid;
    if (act === 'change') { S.changing.add(vid); renderDvToday(); const y = $(`.dv-row[data-vid="${vid}"] .dv-yes`); if (y) y.focus(); return; }
    if (act === 'cancel') { S.changing.delete(vid); renderDvToday(); return; }
    if (act === 'remind') {
      const pick = (k) => { const c = $(`[data-rk="${k}"]`, row); return !!(c && c.checked); };
      const r = Data.sendRmReminder(state.user, vid, { leads: pick('leads'), verif: pick('verif') });
      if (r.error) { toast('Reminder not sent', r.error, 'warning'); return; }
      toast('Reminder sent', `${r.rm.name} · ${r.n.items.join(' + ')} · ${r.d.name} · in-app notification`);
      renderDvToday(); return;
    }
    if (act === 'yes' || act === 'no') {
      const ta = $('.dv-note', row); const avail = act === 'yes'; const v = Data.vehicle(vid); const d = Data.dealer(v.dealerId);
      try {
        const r = Data.saveVerification(state.user, vid, { available: avail, note: ta ? ta.value : undefined });
        S.changing.delete(vid);
        const note = r.rec.note;
        if (r.unchanged) toast('No change', `${d.name} is already marked ${avail ? 'Available' : 'Not Available'}.`, 'info', 2000);
        else if (avail) toast(r.corrected ? 'Status changed to Available' : 'Vehicle available', `${d.name} · ${v.chassis} · ${clock12(r.rec.mat)}`);
        else toast(r.corrected ? 'Status changed to Not Available' : 'Marked not available', `${d.name} · ${v.chassis} · Admin can see this now`, 'warning');
        S.prompt = !avail && !note ? vid : null;
        dvRefresh();
        if (S.prompt) { const t2 = $(`.dv-row[data-vid="${vid}"] .dv-note`); if (t2) t2.focus(); }
        else if (S.q) { const q = $('#dvQ'); if (q) { q.focus({ preventScroll: true }); q.select(); } }
      } catch (err) { toast('Not saved', err.message, 'error'); }
    }
  });
}

/* ---- History: filters, matrix, list (read-only) ---- */
function dvHistAllocs(days) {
  const f = dvState().f; const admin = state.user.role === 'admin';
  const ids = new Set(Data.dealersFor(state.user).map((d) => d.id));
  const from = days[days.length - 1]; const to = days[0]; const q = f.q.trim().toLowerCase();
  return DB.allocations.filter((a) => ids.has(a.dealerId) && a.from && a.from <= to && (!a.to || a.to > from))
    .filter((a) => f.dealer === 'all' || a.dealerId === f.dealer)
    .filter((a) => f.city === 'all' || (Data.dealer(a.dealerId) || {}).town === f.city)
    .filter((a) => !admin || f.rm === 'all' || days.some((x) => dvRmOn(a, x) === f.rm))
    .filter((a) => { if (!q) return true; const d = Data.dealer(a.dealerId) || {}; const hay = `${d.name} ${d.town || ''} ${a.chassis} ${d.id}`.toLowerCase(); return q.split(/\s+/).every((w) => hay.includes(w)); })
    .sort((a, b) => (Data.dealer(a.dealerId).name.localeCompare(Data.dealer(b.dealerId).name)) || a.chassis.localeCompare(b.chassis) || (a.from < b.from ? 1 : -1));
}
const dvRmOn = (a, day) => { const r = dvRecOf(a, day); return (r && r.rm) || Data.rmOfDealerOn(a.dealerId, day) || (Data.dealer(a.dealerId) || {}).rmId; };
const dvStatusMatch = (s, f) => f === 'all' ? s !== 'na' : f === 'pending' ? (s === 'pending' || s === 'notverified') : s === f;
const dvCellIn = (a, day) => { const f = dvState().f; const s = dvCell(a, day); if (state.user.role === 'admin' && f.rm !== 'all' && dvRmOn(a, day) !== f.rm) return false; return dvStatusMatch(s, f.status); };

function renderDvHist() {
  const S = dvState(); const f = S.f; const el = $('#dvHist'); if (!el) return; const admin = state.user.role === 'admin';
  const days = lmRangeDays(f); const scope = Data.dealersFor(state.user);
  const cities = [...new Set(scope.map((d) => d.town).filter(Boolean))].sort();
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const label = f.date ? fmtDate(f.date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) : (LM_RANGES.find((r) => r[0] === f.range) || [0, ''])[1];
  const allocs = dvHistAllocs(days); const matches = allocs.reduce((n, a) => n + days.filter((x) => dvCellIn(a, x)).length, 0);
  const chips = [];
  if (f.q) chips.push(['q', `Search: “${f.q}”`]);
  if (f.dealer !== 'all') chips.push(['dealer', `Dealer: ${(Data.dealer(f.dealer) || {}).name || f.dealer}`]);
  if (f.city !== 'all') chips.push(['city', `City: ${f.city}`]);
  if (admin && f.rm !== 'all') chips.push(['rm', `RM: ${(Data.rm(f.rm) || {}).name || f.rm}`]);
  if (f.status !== 'all') chips.push(['status', `Status: ${{ available: 'Available', unavailable: 'Not Available', pending: 'Pending / Not Verified', na: 'Not Applicable' }[f.status]}`]);
  if (f.date) chips.push(['date', `Date: ${dmy(f.date)}`]); else if (f.range !== '30') chips.push(['range', `Range: ${label}`]);
  el.innerHTML = `<div class="card-head"><div><h3>${ico('calendar-days')}Verification History – Last 30 Days</h3><p>${esc(label)} · ${fmtDate(days[days.length - 1])} – ${fmtDate(days[0], { day: 'numeric', month: 'short', year: 'numeric' })} · read-only · click a box to see its details</p></div>
      <div class="lm-hist-actions"><div class="seg" role="tablist" aria-label="History view"><button class="${S.view === 'matrix' ? 'on' : ''}" data-dvv="matrix" role="tab" aria-selected="${S.view === 'matrix'}">${ico('grid-3x3', 'style="width:14px;height:14px;vertical-align:-2px"')} Calendar</button><button class="${S.view === 'list' ? 'on' : ''}" data-dvv="list" role="tab" aria-selected="${S.view === 'list'}">${ico('list', 'style="width:14px;height:14px;vertical-align:-2px"')} List</button></div>
        <button class="btn sm" data-dvh="history">${ico('rotate-ccw-clock')}View History</button><button class="btn sm" data-dvh="export">${ico('file-down')}Export</button></div></div>
    <div class="lm-search dv-hsearch"><label class="lm-find">${ico('search')}<span class="sr-only">Search history</span><input id="dvfQ" type="search" autocomplete="off" placeholder="Search dealer name, city or chassis number..." value="${esc(f.q)}" /></label></div>
    <div class="lm-filters">
      <div class="control"><label for="dvfDealer">Dealer</label><select class="select" id="dvfDealer">${opt('all', 'All Dealers', f.dealer)}${scope.slice().sort((a, b) => a.name.localeCompare(b.name)).map((d) => opt(d.id, d.name, f.dealer)).join('')}</select></div>
      <div class="control"><label for="dvfCity">City</label><select class="select" id="dvfCity">${opt('all', 'All Cities', f.city)}${cities.map((c) => opt(c, c, f.city)).join('')}</select></div>
      ${admin ? `<div class="control"><label for="dvfRm">Regional Manager</label><select class="select" id="dvfRm">${opt('all', 'All Regional Managers', f.rm)}${DB.rms.slice().sort((a, b) => a.name.localeCompare(b.name)).map((r) => opt(r.id, r.name, f.rm)).join('')}</select></div>` : ''}
      <div class="control"><label for="dvfStatus">Availability</label><select class="select" id="dvfStatus">${opt('all', 'All Statuses', f.status)}${opt('available', 'Available', f.status)}${opt('unavailable', 'Not Available', f.status)}${opt('pending', 'Pending Verification', f.status)}${opt('na', 'Not Applicable', f.status)}</select></div>
      <div class="control"><label for="dvfRange">Date Range</label><select class="select" id="dvfRange">${LM_RANGES.map(([v, l]) => opt(v, l, f.date ? '' : f.range)).join('')}${f.date ? '<option selected value="">Single date</option>' : ''}</select></div>
      <div class="control"><label for="dvfDate">Date</label><input class="text-input" type="date" id="dvfDate" max="${todayISO()}" value="${esc(f.date)}" /></div>
      ${f.range === 'custom' && !f.date ? `<div class="control"><label for="dvfFrom">From</label><input class="text-input" type="date" id="dvfFrom" max="${todayISO()}" value="${esc(f.from || days[days.length - 1])}" /></div><div class="control"><label for="dvfTo">To</label><input class="text-input" type="date" id="dvfTo" max="${todayISO()}" value="${esc(f.to || days[0])}" /></div>` : ''}
      <div class="control lm-reset"><label>&nbsp;</label><button class="btn ${chips.length ? '' : 'ghost'}" data-dvh="reset" ${chips.length ? '' : 'disabled'}>${ico('rotate-ccw')}Reset Filters</button></div>
    </div>
    <div class="dv-chips">${chips.map(([k, l]) => `<button class="chip on" data-dvx="${k}" aria-label="Remove filter ${esc(l)}">${esc(l)} ${ico('x', 'style="width:12px;height:12px"')}</button>`).join('')}<span class="lm-qinfo"><b>${matches}</b> matching record${matches === 1 ? '' : 's'}</span></div>
    <div class="lm-legend">${['available', 'unavailable', 'pending', 'na'].map((k) => `<span><i class="dv-li s-${k}">${ico(DV_ST[k].icon)}</i>${k === 'pending' ? 'Pending / Not Verified' : DV_ST[k].label}</span>`).join('')}</div>
    <div id="dvHistBody"></div>`;
  icons(el);
  if (S.view === 'matrix') renderDvMatrix(days, allocs); else renderDvList(days, allocs);
  if (!el.dataset.bound) { el.dataset.bound = '1'; bindDvHist(el); }
}
function bindDvHist(el) {
  const S = dvState(); let tq;
  el.addEventListener('input', (e) => { if (e.target.id === 'dvfQ') { clearTimeout(tq); const v = e.target.value; tq = setTimeout(() => { S.f.q = v; renderDvHist(); const q = $('#dvfQ'); if (q) { q.focus(); q.setSelectionRange(v.length, v.length); } }, 250); } });
  el.addEventListener('change', (e) => {
    const f = S.f; const id = e.target.id; const v = e.target.value;
    if (id === 'dvfDealer') f.dealer = v; else if (id === 'dvfCity') f.city = v; else if (id === 'dvfRm') f.rm = v; else if (id === 'dvfStatus') f.status = v;
    else if (id === 'dvfRange') { if (!v) return; f.range = v; f.date = ''; if (v === 'custom' && !f.from) { f.from = addDays(todayISO(), -6); f.to = todayISO(); } }
    else if (id === 'dvfDate') f.date = v; else if (id === 'dvfFrom') f.from = v; else if (id === 'dvfTo') f.to = v; else return;
    renderDvHist();
  });
  el.addEventListener('click', (e) => {
    const v = e.target.closest('[data-dvv]'); if (v) { S.view = v.dataset.dvv; renderDvHist(); return; }
    const x = e.target.closest('[data-dvx]'); if (x) { const k = x.dataset.dvx; if (k === 'range') S.f.range = '30'; else S.f[k] = DV_DEFAULT[k]; renderDvHist(); return; }
    const h = e.target.closest('[data-dvh]');
    if (h) { if (h.dataset.dvh === 'reset') { S.f = { ...DV_DEFAULT }; renderDvHist(); } if (h.dataset.dvh === 'export') openDvExport(); if (h.dataset.dvh === 'history') openDvActivity(); return; }
    const c = e.target.closest('[data-dvc]'); if (c) { const [aid, day] = c.dataset.dvc.split('|'); openDvDetail(aid, day); }
  });
  el.addEventListener('keydown', (e) => { const c = e.target.closest('[data-dvc]'); if (c && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); c.click(); } });
}
function dvAllocStats(a, days) {
  const f = dvState().f; const st = days.map((x) => (state.user.role === 'admin' && f.rm !== 'all' && dvRmOn(a, x) !== f.rm ? 'na' : dvCell(a, x)));
  const av = st.filter((s) => s === 'available').length; const un = st.filter((s) => s === 'unavailable').length; const due = st.filter((s) => s !== 'na').length;
  return { av, un, done: av + un, due, availPct: av + un ? pct(av, av + un) : null };
}
function renderDvMatrix(days, allocs) {
  const body = $('#dvHistBody'); const t = todayISO(); const f = dvState().f;
  const rows = allocs.filter((a) => days.some((x) => dvCellIn(a, x)));
  if (!rows.length) { body.innerHTML = `<div class="card-body">${emptyState('calendar-x', 'No verification records match', 'Try another date range or press Reset Filters.')}</div>`; icons(body); return; }
  const head = (x) => (x === t ? 'Today' : x === addDays(t, -1) ? 'Yesterday' : fmtDate(x));
  const cell = (a, x) => {
    const s = dvCell(a, x); const inn = dvCellIn(a, x); const d = Data.dealer(a.dealerId);
    const tip = `${d.name} · ${a.chassis} · ${fmtDate(x, { weekday: 'short', day: 'numeric', month: 'short' })} · ${DV_ST[s].label}`;
    if (s === 'na') return `<td class="dv-c s-na ${x === t ? 'is-today' : ''}" title="${esc(tip)}"><span class="dv-dash">–</span></td>`;
    return `<td class="dv-c s-${s} ${x === t ? 'is-today' : ''} ${inn ? '' : 'dim'}" data-dvc="${esc(a.id)}|${x}" tabindex="0" role="button" title="${esc(tip)}" aria-label="${esc(tip)}">${ico(DV_ST[s].icon)}</td>`;
  };
  const dayDone = (x) => { const due = rows.filter((a) => dvCell(a, x) !== 'na' && (state.user.role !== 'admin' || f.rm === 'all' || dvRmOn(a, x) === f.rm)); const done = due.filter((a) => ['available', 'unavailable'].includes(dvCell(a, x))); return due.length ? `${done.length}/${due.length}` : '—'; };
  body.innerHTML = `<div class="lm-mx-wrap" tabindex="0" aria-label="Verification calendar"><table class="lm-mx dv-mx">
    <thead><tr><th class="lm-sl" scope="col">Dealer · Chassis</th>${days.map((x) => `<th scope="col" class="${x === t ? 'is-today' : ''}"><span>${head(x)}</span><small>${fmtDate(x, { weekday: 'short' })}${x === t || x === addDays(t, -1) ? ` ${fmtDate(x)}` : ''}</small></th>`).join('')}<th scope="col" class="lm-tot" title="Available ÷ completed verifications (pending and not applicable excluded)">Availability %</th><th scope="col" class="lm-tot" title="Completed ÷ due verifications">Verified</th></tr></thead>
    <tbody>${rows.map((a) => { const d = Data.dealer(a.dealerId); const s = dvAllocStats(a, days); return `<tr><th scope="row" class="lm-sl"><b>${esc(d.name)}</b><small class="mono">${esc(a.chassis)}</small>${a.to ? `<small class="muted">until ${fmtDate(a.to)}</small>` : ''}</th>${days.map((x) => cell(a, x)).join('')}
      <td class="lm-tot num">${s.availPct == null ? '<span class="muted" style="font-weight:600;font-size:11px">Not Reported</span>' : `${s.availPct}%`}</td><td class="lm-tot num">${s.due ? `${s.done}/${s.due}` : '—'}</td></tr>`; }).join('')}</tbody>
    <tfoot><tr><th scope="row" class="lm-sl">Verified that day</th>${days.map((x) => `<td class="num ${x === t ? 'is-today' : ''}">${dayDone(x)}</td>`).join('')}<td class="lm-tot"></td><td class="lm-tot"></td></tr></tfoot>
  </table></div>`;
  icons(body);
}
function dvListRows(days, allocs, { useFilters = true, includeNa = false } = {}) {
  const rows = [];
  days.forEach((x) => allocs.forEach((a) => {
    const s = dvCell(a, x);
    if (useFilters) { if (!dvCellIn(a, x)) return; } else if (s === 'na' && !includeNa) return;
    rows.push({ a, day: x, s, d: Data.dealer(a.dealerId), v: Data.vehicle(a.vehicleId), rec: dvRecOf(a, x) });
  }));
  return rows;
}
function renderDvList(days, allocs) {
  const rows = dvListRows(days, allocs);
  DataTable('dvHistBody', { columns: [
    { key: 'day', label: 'Date', value: (r) => r.day, render: (r) => `<span class="nowrap">${fmtDate(r.day, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span>` },
    { key: 'd', label: 'Dealer', value: (r) => r.d.name, render: (r) => `<div class="cell-main"><b>${esc(r.d.name)}</b><small>${esc(r.d.id)}</small></div>` },
    { key: 'city', label: 'City', value: (r) => r.d.town || '' },
    { key: 'ch', label: 'Chassis Number', value: (r) => r.a.chassis, render: (r) => `<span class="chassis">${esc(r.a.chassis)}</span>` },
    { key: 's', label: 'Availability', value: (r) => DV_ST[r.s].label, render: (r) => dvBadge(r.s) },
    { key: 'tm', label: 'Timing', value: (r) => Data.timingFor('ver', r.day, r.rec, r.s !== 'na'), render: (r) => timingBadge(Data.timingFor('ver', r.day, r.rec, r.s !== 'na')) },
    { key: 'n', label: 'RM Remarks', value: (r) => (r.rec && r.rec.note) || '', render: (r) => noteCell(r.rec) },
    { key: 'by', label: 'Verified By', value: (r) => (r.rec ? userLabel(r.rec.by, r.rec.byName) : ''), render: (r) => (r.rec ? esc(userLabel(r.rec.by, r.rec.byName)) : '<span class="muted">—</span>') },
    { key: 'at', label: 'Verified Time', value: (r) => (r.rec ? r.rec.at : ''), render: (r) => (r.rec ? `<span class="nowrap">${clock12(r.rec.at)}</span>${r.rec.mat && r.rec.mat !== r.rec.at ? `<small class="muted" style="display:block">changed ${clock12s(r.rec.mat)}</small>` : ''}` : '<span class="muted">—</span>') },
    { key: 'go', label: '', sortable: false, render: (r) => `<button class="btn sm ghost" data-dvc="${esc(r.a.id)}|${r.day}" aria-label="Details">${ico('eye')}</button>` },
  ], rows, pageSize: 15, defaultSort: 'day', defaultDir: -1, striped: true, search: false, emptyHTML: emptyState('calendar-x', 'No verification records match', 'Try another date range or press Reset Filters.') });
}
/* Read-only details of one day's verification */
function openDvDetail(aid, day) {
  const a = DB.allocations.find((x) => x.id === aid); if (!a) return;
  const d = Data.dealer(a.dealerId); const v = Data.vehicle(a.vehicleId); const s = dvCell(a, day); const rec = dvRecOf(a, day); const t = todayISO();
  const rm = Data.rm(dvRmOn(a, day)) || {};
  const canToday = day === t && s !== 'na' && Data.verifCan(state.user, v).ok;
  openModal({ title: 'Verification Details', desc: `${esc(d.name)} · ${esc(longDate(day))}`, icon: 'scan-line', tone: s === 'unavailable' ? 'red' : 'green',
    body: `<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">${dvBadge(s)}${day < t ? `<span class="chip">${ico('lock', 'style="width:12px;height:12px"')}Locked · read-only</span>` : '<span class="chip">Open until midnight today</span>'}</div>
      <dl class="kv lm-kv"><dt>Reporting Date</dt><dd>${dmy(day)}</dd><dt>Dealer</dt><dd>${esc(d.name)} <span class="muted mono">${esc(d.id)}</span></dd><dt>City</dt><dd>${esc(d.town || '—')}</dd><dt>Regional Manager</dt><dd>${esc(rm.name || '—')}</dd>
        <dt>Vehicle</dt><dd>${esc(Data.model(v.modelId).name)} · ${colourChip(v.colourId)}</dd><dt>Chassis Number</dt><dd><span class="chassis">${esc(a.chassis)}</span></dd><dt>Allocation</dt><dd class="mono">${esc(a.id)} · from ${dmy(a.from)}${a.to ? ` to ${dmy(a.to)}` : ''}</dd>
        ${rec ? `<dt>RM Remarks</dt><dd>${rec.note ? esc(rec.note) : '<span class="muted">None</span>'}</dd><dt>Verified on</dt><dd>${dmy(isoOfTs(rec.at))}</dd><dt>Verified at</dt><dd>${clock12(rec.at)}</dd><dt>Verified by</dt><dd>${esc(userLabel(rec.by, rec.byName))}</dd>
          ${rec.mat && rec.mat !== rec.at ? `<dt>Last changed</dt><dd>${clock12(rec.mat)} · ${esc(userLabel(rec.mby, rec.mbyName))}</dd>` : ''}<dt>Record ID</dt><dd class="mono">${esc(rec.id || '—')}</dd>`
          : `<dt>Result</dt><dd>${s === 'na' ? 'Vehicle was not at this dealer on this date — no verification was due.' : s === 'pending' ? 'Not verified yet today.' : '<b>Not Verified</b> — no confirmation was received on this date. Past dates cannot be filled in later.'}</dd>`}</dl>`,
    foot: canToday ? `<button class="btn" data-close>Close</button><button class="btn primary" id="dvGoToday">${ico('scan-line')}${rec ? 'Change Status' : 'Verify now'}</button>` : '<button class="btn" data-close>Close</button>',
    onMount(el, close) { const g = $('#dvGoToday', el); if (g) g.onclick = () => { close(); if (rec) dvState().changing.add(v.id); renderDvToday(); dvFocusRow(v.id); }; } });
}
/* ---- Export ---- */
function openDvExport() {
  const t = todayISO(); const S = dvState(); const fdays = lmRangeDays(S.f);
  const all = (days) => { const ids = new Set(Data.dealersFor(state.user).map((d) => d.id)); const from = days[days.length - 1]; const to = days[0]; return DB.allocations.filter((a) => ids.has(a.dealerId) && a.from && a.from <= to && (!a.to || a.to > from)); };
  const sets = [['today', "Today's Verification", [t], false], ['7', 'Last 7 Days', dateRange(addDays(t, -6), t).reverse(), false], ['30', 'Last 30 Days', dateRange(addDays(t, -29), t).reverse(), false],
    ['range', `Selected Date Range (${fmtDate(fdays[fdays.length - 1])} – ${fmtDate(fdays[0])})`, fdays, false], ['filtered', 'Filtered Dealer Records (current filters)', fdays, true]];
  const rowsFor = ([, , ds, fl]) => (fl ? dvListRows(ds, dvHistAllocs(ds)) : dvListRows(ds, all(ds), { useFilters: false }));
  openModal({ title: 'Export Verification Report', desc: state.user.role === 'admin' ? 'All dealers' : 'Your assigned dealers only', icon: 'file-down', tone: 'green',
    body: `<div class="control"><label>What to export</label><div class="radio-list">${sets.map((st, i) => `<label class="opt"><input type="radio" name="dveSet" value="${st[0]}" ${i === 2 ? 'checked' : ''} /> ${esc(st[1])} <span class="chip">${rowsFor(st).length} rows</span></label>`).join('')}</div></div>
      <div class="control"><label>File type</label><div class="toggle-row"><label class="opt"><input type="radio" name="dveFmt" value="xlsx" checked /> Excel (.xlsx)</label><label class="opt"><input type="radio" name="dveFmt" value="csv" /> CSV</label></div></div>
      <p class="hint">Statuses are kept apart: <b>Available</b>, <b>Not Available</b>, <b>Not Verified</b> (past date with no confirmation), <b>Pending Verification</b> (today) and <b>Not Applicable</b>.</p>`,
    foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="dveGo">${ico('file-down')}Export</button>`,
    onMount(el, close) {
      $('#dveGo', el).onclick = () => {
        const k = $('input[name=dveSet]:checked', el).value; const fmtSel = $('input[name=dveFmt]:checked', el).value; const st = sets.find((x) => x[0] === k);
        const rows = rowsFor(st).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : a.d.name.localeCompare(b.d.name)));
        if (!rows.length) { toast('Nothing to export', 'No verification records in this selection.', 'info'); return; }
        const header = ['Reporting Date', 'Regional Manager', 'Sales Executive', 'Dealer Business Name', 'City', 'District', 'Vehicle Model', 'Vehicle Colour', 'Chassis Number', 'Vehicle Delivery Date', 'Availability Status', 'Timing', 'RM Remarks', 'Verified By', 'Verification Date', 'Verification Time'];
        const data = rows.map((r) => [r.day, (Data.rm(dvRmOn(r.a, r.day)) || {}).name || '', (Data.se(r.d.seId) || {}).name || '', r.d.name, r.d.town || '', r.d.district || '', Data.model(r.v.modelId).name, colourInfo(r.v.colourId).name, r.a.chassis, r.a.deliveryDate || r.a.from || '',
          DV_ST[r.s].label, TIMING[Data.timingFor('ver', r.day, r.rec, r.s !== 'na')].label, (r.rec && r.rec.note) || '', r.rec ? userLabel(r.rec.by, r.rec.byName) : '', r.rec ? dmy(isoOfTs(r.rec.at)) : '', r.rec ? clock12(r.rec.at) : '']);
        const name = `verification-${k}-${t}`; let p;
        if (fmtSel === 'xlsx' && hasXLSX()) {
          const X = window.XLSX; const ws = X.utils.aoa_to_sheet([header, ...data]);
          ws['!cols'] = header.map((h, i) => ({ wch: Math.min(44, Math.max(12, h.length + 2, ...data.map((r) => String(r[i] ?? '').length + 1))) }));
          const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Verification');
          p = saveFile(`${name}.xlsx`, X.write(wb, { bookType: 'xlsx', type: 'array' }), `${data.length} verification rows exported to Excel.`);
        } else p = saveFile(`${name}.csv`, csvText(header, data, ''), `${data.length} verification rows exported (CSV).`);
        p.then((ok) => { if (ok) { Data.log({ action: 'Verification report exported', next: `${st[1]} · ${data.length} row(s)`, remarks: fmtSel.toUpperCase() }); Data.save(); } });
        close();
      };
    } });
}
function openDvActivity() {
  const ids = new Set(Data.dealersFor(state.user).map((d) => d.id));
  const rows = DB.activity.filter((a) => DV_ACTIONS.includes(a.action) && (state.user.role === 'admin' || ids.has(a.dealerId)));
  openModal({ title: 'Verification Activity History', desc: state.user.role === 'admin' ? 'All verification changes · recorded automatically' : 'Your assigned dealers · recorded automatically', icon: 'rotate-ccw-clock', tone: 'green', wide: true,
    body: '<div id="dvAct"></div>', foot: '<button class="btn" data-close>Close</button>',
    onMount() {
      if (!rows.length) { $('#dvAct').innerHTML = emptyState('rotate-ccw-clock', 'No verification activity yet', 'Every YES / NO, correction and remark will be listed here.'); icons($('#dvAct')); return; }
      DataTable('dvAct', { columns: [
        { key: 'ts', label: 'When', value: (a) => a.ts, render: (a) => `<span class="nowrap">${fullStamp(a.ts)}</span>` },
        { key: 'act', label: 'Action', value: (a) => a.action, render: (a) => `<b>${esc(a.action)}</b>` },
        { key: 'day', label: 'Reporting Date', value: (a) => a.leadDay || '', render: (a) => (a.leadDay ? dmy(a.leadDay) : '—') },
        { key: 'd', label: 'Dealer', value: (a) => (Data.dealer(a.dealerId) || {}).name || a.dealerId },
        { key: 'ch', label: 'Chassis', value: (a) => a.chassis, render: (a) => `<span class="mono" style="font-size:12px">${esc(a.chassis || '')}</span>` },
        { key: 'p', label: 'Previous', value: (a) => a.prev, render: (a) => (a.prev === '' ? '<span class="muted">—</span>' : esc(a.prev)) },
        { key: 'n', label: 'Updated', value: (a) => a.next, render: (a) => `<b>${esc(a.next)}</b>` },
        { key: 'by', label: 'By', value: (a) => a.by },
      ], rows, pageSize: 8, defaultSort: 'ts', defaultDir: -1, striped: true });
    } });
}

/* =====================================================================
   19. SETTINGS & ADMINISTRATION — data layer
   Reporting rules (effective-dated), timing statuses, notification templates and
   in-app delivery, brand/model/variant/colour masters, vehicle master, user
   accounts and password requests. No passwords or reset tokens are ever stored.
   ===================================================================== */
const REPORTING_DEFAULTS = { leadStart: '00:00', leadCutoff: '18:00', verStart: '00:00', verCutoff: '18:00', remind1: '16:00', remind2: '17:30', overdue: '18:01', leadEditDays: 30, leadPolicy: 'late', verPolicy: 'late' };
const TIMING = {
  ontime: { label: 'On Time', cls: 'b-verified', color: '#10B981', icon: 'circle-check' },
  late: { label: 'Late', cls: 'b-late', color: '#F97316', icon: 'timer' },
  pending: { label: 'Pending', cls: 'b-pending', color: '#F59E0B', icon: 'hourglass' },
  overdue: { label: 'Overdue', cls: 'b-mismatch', color: '#EF4444', icon: 'alarm-clock' },
  na: { label: 'Not Applicable', cls: 'b-neutral', color: '#94A3B8', icon: 'minus' },
};
const timingBadge = (k, extra = '') => `<span class="badge ${TIMING[k].cls} tm-badge" title="${esc(TIMING[k].label)}${extra ? ` · ${esc(extra)}` : ''}">${ico(TIMING[k].icon)}${esc(TIMING[k].label)}</span>`;
const hm12 = (hhmm) => { if (!hhmm) return '—'; const [h, m] = hhmm.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
const tsOfDayTime = (day, hhmm) => new Date(`${day}T${hhmm}:00+05:30`).getTime();
const VEH_CATEGORIES = ['Passenger Vehicle', 'SUV', 'Hatchback', 'Sedan', 'MPV', 'Commercial Vehicle', 'Other'];
const FUEL_TYPES = ['Electric', 'Hybrid', 'Plug-in Hybrid', 'Petrol', 'Diesel', 'Other'];
const FINISHES = ['Solid', 'Metallic', 'Pearl', 'Matte', 'Other'];
const VEH_LOCATIONS = ['Campaign stock', 'Warehouse', 'In transit', 'Showroom (awaiting allocation)', 'Other'];
const CHASSIS_RULES = { vin17: { label: '17-character VIN (letters and digits)', re: /^[A-HJ-NPR-Z0-9]{17}$/ }, any: { label: 'Any format (6–25 letters/digits)', re: /^[A-Z0-9-]{6,25}$/ } };
const NOTIF_VARS = [['rm_name', 'Regional Manager name'], ['dealer_name', 'Dealer business name'], ['city', 'Dealer city'], ['vehicle_model', 'Allocated vehicle model'], ['vehicle_color', 'Vehicle colour'], ['chassis_number', 'Allocated chassis number'], ['reporting_date', 'Reporting date'], ['cutoff_time', 'Applicable reporting deadline'], ['pending_dealers', 'Number of pending dealers'], ['pending_vehicles', 'Number of pending vehicles'], ['total_leads', 'Total reported leads'], ['remarks', 'RM remarks'], ['system_link', 'Application URL']];
const NOTIF_EXAMPLE = { rm_name: 'Nimal Perera', dealer_name: 'Sunrise Auto Traders', city: 'Kandy', vehicle_model: 'Kaiyi E04 (E-Vibe)', vehicle_color: 'Aqua Frost', chassis_number: 'LUYJB2YJ0TA000000', reporting_date: '20-Dec-2026', cutoff_time: '6:00 PM', pending_dealers: '2', pending_vehicles: '3', total_leads: '14', remarks: 'Vehicle sent to workshop', system_link: 'https://bdcc.example/app' };
const CHANNELS = { inapp: { label: 'In-App Notification', icon: 'bell', connected: true }, email: { label: 'Email', icon: 'mail', connected: false }, sms: { label: 'SMS', icon: 'message-square', connected: false }, whatsapp: { label: 'WhatsApp', icon: 'message-circle', connected: false } };
const RECIPIENTS = ['Assigned Regional Manager', 'All Regional Managers', 'All Admins', 'Affected user'];
const DEFAULT_TEMPLATES = [
  { key: 'lead_reminder', name: 'Daily Lead Reminder', type: 'Daily Lead Reminder', recipient: 'Assigned Regional Manager', trigger: 'First reminder time — leads still pending', title: "Today's leads are due", body: "Hi {{rm_name}},\n\nPlease update today's lead count for your assigned dealers before {{cutoff_time}}.\n\nPending dealers: {{pending_dealers}}\n\nBIKE DEALER CAR CORNER" },
  { key: 'verif_reminder', name: 'Daily Verification Reminder', type: 'Daily Verification Reminder', recipient: 'Assigned Regional Manager', trigger: 'First reminder time — vehicles still pending', title: "Today's vehicle checks are due", body: "Hi {{rm_name}},\n\nPlease confirm today's vehicle availability for your assigned dealers before {{cutoff_time}}.\n\nPending vehicles: {{pending_vehicles}}\n\nBIKE DEALER CAR CORNER" },
  { key: 'final_reminder', name: 'Final Reporting Reminder', type: 'Final Reporting Reminder', recipient: 'Assigned Regional Manager', trigger: 'Final reminder time — anything still pending', title: 'Final reminder before the cut-off', body: "Hi {{rm_name}},\n\nThe reporting cut-off is {{cutoff_time}}. Pending dealers: {{pending_dealers}} · Pending vehicles: {{pending_vehicles}}.\n\nBIKE DEALER CAR CORNER" },
  { key: 'overdue', name: 'Overdue Reporting Alert', type: 'Overdue Submission Alert', recipient: 'Assigned Regional Manager', trigger: 'Overdue notification time — reports missing', title: 'Daily reporting deadline passed', body: 'Hi {{rm_name}},\n\nYour daily reporting deadline has passed. Please review your pending submissions in BIKE DEALER CAR CORNER.' },
  { key: 'unavailable', name: 'Vehicle Unavailable Alert', type: 'Vehicle Unavailable Alert', recipient: 'All Admins', trigger: 'An RM marks a vehicle NO (not available)', title: 'Vehicle availability alert', body: 'VEHICLE AVAILABILITY ALERT\n\nDealer: {{dealer_name}}\nCity: {{city}}\nRM: {{rm_name}}\nVehicle: {{vehicle_model}}\nChassis: {{chassis_number}}\nRemarks: {{remarks}}\n\nPlease review the vehicle status.' },
  { key: 'zero_leads', name: 'Zero Leads Alert', type: 'Zero Leads Alert', recipient: 'All Admins', trigger: 'Zero leads confirmed for a dealer', title: 'Zero leads confirmed', body: '{{rm_name}} confirmed zero leads for {{dealer_name}} ({{city}}) on {{reporting_date}}.' },
  { key: 'allocation', name: 'Vehicle Allocation Notification', type: 'Vehicle Allocation Notification', recipient: 'Assigned Regional Manager', trigger: 'A vehicle is allocated to one of the RM’s dealers', title: 'New vehicle allocated', body: 'Hi {{rm_name}},\n\nA {{vehicle_model}} ({{vehicle_color}}, chassis {{chassis_number}}) has been allocated to {{dealer_name}}, {{city}}.\n\nPlease include it in your daily verification.' },
  { key: 'assignment', name: 'New Dealer Assignment', type: 'Dealer Assignment Notification', recipient: 'Assigned Regional Manager', trigger: 'A dealer is assigned to the RM', title: 'New dealer assigned', body: 'Hi {{rm_name}},\n\nA new dealer has been assigned to your dealer network.\n\nDealer: {{dealer_name}}\nCity: {{city}}\n\nPlease review your updated dashboard.' },
  { key: 'movement', name: 'Vehicle Movement Notification', type: 'Vehicle Movement Notification', recipient: 'Assigned Regional Manager', trigger: 'A vehicle is removed from or moved between dealers', title: 'Vehicle movement', body: 'Hi {{rm_name}},\n\nVehicle {{chassis_number}} at {{dealer_name}} ({{city}}) has been updated: {{remarks}}.' },
  { key: 'pw_request', name: 'Password Reset Request', type: 'Password Reset Request', recipient: 'All Admins', trigger: 'A user submits Forgot Password', title: 'Password reset requested', body: 'A password reset was requested for {{rm_name}}. Review it in Settings → Password Requests.' },
  { key: 'new_user', name: 'New User Account', type: 'New User Account', recipient: 'Affected user', trigger: 'A user account is created', title: 'Welcome to BIKE DEALER CAR CORNER', body: 'Hi {{rm_name}},\n\nYour BIKE DEALER CAR CORNER account has been created. Sign in at {{system_link}}.' },
  { key: 'daily_summary', name: 'Daily Management Summary', type: 'Daily Management Summary', recipient: 'All Admins', trigger: 'After the overdue notification time each day', title: 'Daily campaign summary · {{reporting_date}}', body: 'Daily summary for {{reporting_date}}\n\nTotal leads: {{total_leads}}\nPending dealers: {{pending_dealers}}\nPending vehicles: {{pending_vehicles}}' },
];
const fillVars = (text, vars) => String(text || '').replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => (vars[k] !== undefined && vars[k] !== null && vars[k] !== '' ? String(vars[k]) : m));

Object.assign(Data, {
  /* ---------- reporting rules (effective-dated) ---------- */
  rules(day = todayISO()) {
    const h = (DB.settings && DB.settings.reporting) || [];
    let r = null; h.forEach((x) => { if (x.from <= day && (!r || x.from >= r.from)) r = x; });
    return { ...REPORTING_DEFAULTS, ...(r || {}) };
  },
  saveRules(next) {
    const t = todayISO(); const cur = this.rules(t); const labels = { leadStart: 'Lead start', leadCutoff: 'Lead cut-off', verStart: 'Verification start', verCutoff: 'Verification cut-off', remind1: 'First reminder', remind2: 'Final reminder', overdue: 'Overdue notification', leadEditDays: 'Historical lead editing (days)', leadPolicy: 'Lead cut-off policy', verPolicy: 'Verification cut-off policy' };
    const fmtV = (k, v) => (k.endsWith('Policy') ? (v === 'strict' ? 'Strict cut-off' : 'Allow late submissions') : k === 'leadEditDays' ? `${v} days` : hm12(v));
    const changes = Object.keys(labels).filter((k) => String(cur[k]) !== String(next[k]));
    if (!changes.length) return { unchanged: true };
    DB.settings.reporting = DB.settings.reporting.filter((x) => x.from !== t);
    const pick = {}; Object.keys(REPORTING_DEFAULTS).forEach((k) => { pick[k] = next[k]; });
    DB.settings.reporting.push({ ...pick, leadEditDays: +next.leadEditDays, from: t, savedAt: new Date().toISOString(), by: currentActor().name });
    changes.forEach((k) => this.log({ action: k.endsWith('Policy') ? 'Reporting policy changed' : 'Cut-off time changed', prev: `${labels[k]}: ${fmtV(k, cur[k])}`, next: `${labels[k]}: ${fmtV(k, next[k])}`, remarks: `Effective from ${dmy(t)} · earlier dates keep their own deadlines` }));
    this.save(); return { changes: changes.length };
  },
  cutoffOf(kind, day) { const r = this.rules(day); return kind === 'lead' ? r.leadCutoff : r.verCutoff; },
  startOf(kind, day) { const r = this.rules(day); return kind === 'lead' ? r.leadStart : r.verStart; },
  /* On Time / Late is fixed when a report is first submitted; missing reports are Pending or Overdue */
  timingFor(kind, day, rec, eligible = true) {
    if (rec) return rec.timing || (new Date(rec.at).getTime() <= tsOfDayTime(day, this.cutoffOf(kind, day)) ? 'ontime' : 'late');
    if (!eligible) return 'na';
    if (day < todayISO()) return 'overdue';
    return Date.now() > tsOfDayTime(day, this.cutoffOf(kind, day)) ? 'overdue' : 'pending';
  },
  stampTiming(kind, day) { const c = this.cutoffOf(kind, day); return { timing: Date.now() <= tsOfDayTime(day, c) ? 'ontime' : 'late', cutoff: c }; },
  extensionFor(rmId, kind, day = todayISO()) { return ((DB.settings && DB.settings.extensions) || []).find((x) => x.rmId === rmId && x.kind === kind && x.day === day && !x.revoked && Date.now() <= tsOfDayTime(day, x.until)); },
  /* Strict cut-off blocks RMs from today's report after the deadline unless the Admin granted an extension */
  cutoffBlock(user, kind, day) {
    const t = todayISO(); if (user.role === 'admin' || day !== t) return '';
    const r = this.rules(t); const pol = kind === 'lead' ? r.leadPolicy : r.verPolicy; const c = this.cutoffOf(kind, t); const s = this.startOf(kind, t);
    if (Date.now() < tsOfDayTime(t, s)) return `Today's ${kind === 'lead' ? 'lead reporting' : 'verification'} opens at ${hm12(s)}.`;
    if (pol !== 'strict' || Date.now() <= tsOfDayTime(t, c)) return '';
    if (this.extensionFor(user.rmId, kind, t)) return '';
    return `The ${hm12(c)} cut-off has passed. Ask the Admin for a same-day extension.`;
  },
  grantExtension({ rmId, kind, until, reason }) {
    const t = todayISO(); const rm = this.rm(rmId); if (!rm) return { error: 'Choose a Regional Manager.' };
    if (!/^\d\d:\d\d$/.test(until) || tsOfDayTime(t, until) <= Date.now()) return { error: 'Choose a time later than now.' };
    if (!reason || reason.trim().length < 3) return { error: 'Enter a reason.' };
    DB.settings.extensions.push({ id: `EXT-${pad(DB.settings.extensions.length + 1, 4)}`, rmId, kind, day: t, until, reason: reason.trim(), at: new Date().toISOString(), by: currentActor().name });
    this.log({ action: 'Cut-off extension granted', rmId, next: `${kind === 'lead' ? 'Lead reporting' : 'Daily verification'} until ${hm12(until)} today`, remarks: reason.trim() });
    this.save(); return { ok: true };
  },
  revokeExtension(id) { const x = DB.settings.extensions.find((e) => e.id === id); if (!x) return; x.revoked = true; this.log({ action: 'Cut-off extension revoked', rmId: x.rmId, prev: `Until ${hm12(x.until)}`, next: 'Revoked' }); this.save(); },

  /* ---------- notifications: templates + in-app delivery (other channels are not connected) ---------- */
  template(key) { return DB.settings.templates.find((t) => t.key === key); },
  saveTemplate(key, p) {
    const t = this.template(key); const before = JSON.stringify([t.name, t.title, t.body, t.recipient, t.trigger, t.channels]);
    Object.assign(t, { name: p.name.trim(), title: p.title.trim(), body: p.body, recipient: p.recipient, trigger: p.trigger, channels: p.channels, updatedAt: new Date().toISOString(), updatedBy: currentActor().name });
    if (before === JSON.stringify([t.name, t.title, t.body, t.recipient, t.trigger, t.channels])) return { unchanged: true };
    this.log({ action: 'Notification template edited', next: t.name, remarks: `Channels: ${t.channels.map((c) => CHANNELS[c].label).join(', ') || 'none'}` }); this.save(); return { ok: true };
  },
  setTemplateActive(key, active) { const t = this.template(key); if (t.active === active) return; t.active = active; this.log({ action: active ? 'Notification enabled' : 'Notification disabled', prev: active ? 'Inactive' : 'Active', next: `${t.name} · ${active ? 'Active' : 'Inactive'}` }); this.save(); },
  restoreTemplate(key) { const d = DEFAULT_TEMPLATES.find((x) => x.key === key); const t = this.template(key); Object.assign(t, { name: d.name, title: d.title, body: d.body, recipient: d.recipient, trigger: d.trigger, channels: ['inapp'] }); this.log({ action: 'Notification template restored', next: t.name, remarks: 'Default wording restored' }); this.save(); },
  /* Deliver an in-app notification if the template is active and uses the in-app channel. Returns the stored items. */
  notify(key, recipients, vars = {}, { test = false, dedupe = '', override = null } = {}) {
    const t0 = this.template(key); if (!t0 || (!test && (!t0.active || !t0.channels.includes('inapp')))) return [];
    const t = override ? { ...t0, ...override } : t0;
    DB.notifs = DB.notifs || [];
    if (dedupe && DB.notifs.some((n) => n.dedupe === dedupe)) return [];
    const vv = { system_link: location.href.split('#')[0], reporting_date: dmy(todayISO()), ...vars };
    const out = recipients.map((to) => { DB.meta.seq.notif = (DB.meta.seq.notif || 0) + 1; const n = { id: `NT-${pad(DB.meta.seq.notif, 6)}`, key, type: t.type, title: fillVars(t.title, vv), body: fillVars(t.body, vv), to, at: new Date().toISOString(), channel: 'inapp', status: 'Delivered in-app', test, dedupe, read: false }; DB.notifs.unshift(n); return n; });
    if (DB.notifs.length > 600) DB.notifs.length = 600;
    return out;
  },
  adminRecipients() { return DB.users.filter((u) => u.type === 'admin' && u.status !== 'inactive').map((u) => u.id); },
  rmRecipient(rmId) { const u = this.userOfRm(rmId); return u ? [u.id] : []; },
  /* Admin → RM manual reminder for one dealer row (in-app only) */
  lastRmReminder(vid, day = todayISO()) { return (DB.notifs || []).find((n) => n.key === 'admin_reminder' && n.vid === vid && isoOfTs(n.at) === day); },
  sendRmReminder(user, vid, { leads = false, verif = false } = {}) {
    if (!user || user.role !== 'admin' || user.preview) return { error: 'Only an Admin can send reminders.' };
    if (!leads && !verif) return { error: 'Tick Leads, Stock verification or both.' };
    const v = this.vehicle(vid); const d = v && v.dealerId ? this.dealer(v.dealerId) : null;
    if (!d) return { error: 'This vehicle is no longer at a dealer.' };
    const rm = this.rm(d.rmId); if (!rm) return { error: `${d.name} has no Regional Manager assigned.` };
    const to = this.rmRecipient(rm.id); if (!to.length) return { error: `${rm.name} has no sign-in account, so the reminder cannot be delivered.` };
    const day = todayISO(); const items = [];
    const lines = [`Hi ${rm.name},`, ''];
    if (leads) { items.push('Leads'); lines.push(`• Enter today's prospect lead count for ${d.name}${d.town ? `, ${d.town}` : ''} — due by ${hm12(this.cutoffOf('lead', day))}.`); }
    if (verif) { const m = this.model(v.modelId) || {}; items.push('Stock verification'); lines.push(`• Confirm whether ${m.short || m.name || 'the vehicle'} ${colourInfo(v.colourId).name} (chassis ${v.chassis}) is physically at ${d.name} today — due by ${hm12(this.cutoffOf('ver', day))}.`); }
    lines.push('', `Sent by ${user.name || 'Admin'}`);
    const title = leads && verif ? `Reminder: leads & stock verification · ${d.name}` : leads ? `Reminder: enter today's leads · ${d.name}` : `Reminder: verify stock · ${d.name}`;
    DB.notifs = DB.notifs || []; DB.meta.seq.notif = (DB.meta.seq.notif || 0) + 1;
    const n = { id: `NT-${pad(DB.meta.seq.notif, 6)}`, key: 'admin_reminder', type: 'Admin Reminder', title, body: lines.join('\n'), to: to[0], at: new Date().toISOString(), channel: 'inapp', status: 'Delivered in-app', test: false, read: false, vid, dealerId: d.id, items, from: user.id, fromName: user.name || 'Admin', route: verif ? 'daily-verification' : 'lead-management' };
    DB.notifs.unshift(n); if (DB.notifs.length > 600) DB.notifs.length = 600;
    this.log({ action: 'RM reminder sent', rmId: rm.id, dealerId: d.id, chassis: verif ? v.chassis : '', next: items.join(' + '), remarks: 'In-app notification' });
    this.save(); return { n, rm, d };
  },
  myNotifs(user) { return (DB.notifs || []).filter((n) => n.to === user.id && !n.cleared); },
  clearNotif(user, id) { const n = (DB.notifs || []).find((x) => x.id === id && x.to === user.id); if (!n) return false; n.cleared = true; n.read = true; n.clearedAt = new Date().toISOString(); this.save(); return true; },
  clearAllNotifs(user) { const now = new Date().toISOString(); let c = 0; (DB.notifs || []).forEach((n) => { if (n.to === user.id && !n.cleared) { n.cleared = true; n.read = true; n.clearedAt = now; c += 1; } }); this.save(); return c; },
  /* today's alerts are worked out live: "clear" hides each one for today until its count goes up */
  alertCleared(user) { const a = ((DB.alertClear || {})[user.id]) || {}; return a.day === todayISO() ? a.keys || {} : {}; },
  clearAlerts(user, alerts) { DB.alertClear = DB.alertClear || {}; const keys = { ...this.alertCleared(user) }; alerts.forEach((a) => { keys[a.key] = a.list.length; }); DB.alertClear[user.id] = { day: todayISO(), keys }; this.save(); },

  /* ---------- brands / models / variants / colours ---------- */
  brand: (id) => (DB.brands || []).find((b) => b.id === id),
  brandOf(modelId) { const m = this.model(modelId); return m ? this.brand(m.brandId) : null; },
  addBrand(name) {
    name = String(name || '').trim().replace(/\s+/g, ' ').toUpperCase(); if (name.length < 2) return { error: 'Enter a brand name.' };
    if (DB.brands.some((b) => normKey(b.name) === normKey(name))) return { error: `${name} already exists.` };
    DB.meta.seq.brand = (DB.meta.seq.brand || DB.brands.length) + 1; const b = { id: `BR-${pad(DB.meta.seq.brand, 2)}`, name, active: true };
    DB.brands.push(b); this.log({ action: 'Vehicle brand added', next: name }); this.save(); return { brand: b };
  },
  setBrandActive(id, active) { const b = this.brand(id); if (b.active === active) return; b.active = active; this.log({ action: active ? 'Vehicle brand activated' : 'Vehicle brand deactivated', next: b.name }); this.save(); },
  saveModel(p, id = null) {
    const e = {}; const name = String(p.model || '').trim(); const code = String(p.code || '').trim().toUpperCase();
    if (!p.brandId || !this.brand(p.brandId)) e.brand = 'Choose a brand.';
    if (!name) e.model = 'Model name is required.';
    if (!code) e.code = 'Model code is required.'; else if (DB.models.some((m) => m.id !== id && (m.code || '').toUpperCase() === code && m.brandId === p.brandId)) e.code = `Model code ${code} is already used for this brand.`;
    if (Object.keys(e).length) return { errors: e };
    const b = this.brand(p.brandId); const commercial = String(p.commercial || '').trim();
    const brandTitle = b.name.length <= 4 ? b.name : b.name.charAt(0) + b.name.slice(1).toLowerCase();
    const fields = { brandId: p.brandId, model: name, commercial, code, category: p.category, fuel: p.fuel, colours: p.colours || [], status: p.status === 'inactive' ? 'inactive' : 'active', remarks: String(p.remarks || '').trim(), chassisRule: p.chassisRule || 'vin17' };
    if (p.image !== undefined) fields.image = p.image;
    if (id) {
      const m = this.model(id); const changed = Object.keys(fields).filter((k) => JSON.stringify(m[k]) !== JSON.stringify(fields[k]));
      Object.assign(m, fields);
      if (changed.some((k) => ['model', 'commercial', 'brandId'].includes(k))) { m.name = `${brandTitle} ${name}${commercial ? ` (${commercial})` : ''}`; m.short = `${brandTitle} ${name}`; }
      if (changed.length) { this.log({ action: 'Vehicle model edited', next: m.name, remarks: `Changed: ${changed.join(', ')}` }); this.save(); }
      return { model: m, changed: changed.length };
    }
    DB.meta.seq.model = (DB.meta.seq.model || DB.models.length) + 1;
    const m = { id: `MDL-${pad(DB.meta.seq.model, 3)}`, ...fields, name: `${brandTitle} ${name}${commercial ? ` (${commercial})` : ''}`, short: `${brandTitle} ${name}`, type: fields.fuel, image: fields.image || '', createdAt: new Date().toISOString() };
    DB.models.push(m); this.log({ action: 'Vehicle model created', next: m.name, remarks: `${fields.category} · ${fields.fuel}` }); this.save(); return { model: m };
  },
  modelInUse(id) { return DB.vehicles.some((v) => v.modelId === id); },
  addVariant(modelId, name) {
    name = String(name || '').trim(); const m = this.model(modelId); if (!name) return { error: 'Enter a variant name.' };
    if (DB.variants.some((x) => x.modelId === modelId && normKey(x.name) === normKey(name))) return { error: `${name} already exists for ${m.short}.` };
    DB.meta.seq.variant = (DB.meta.seq.variant || 0) + 1; const v = { id: `VAR-${pad(DB.meta.seq.variant, 3)}`, modelId, name, active: true };
    DB.variants.push(v); this.log({ action: 'Vehicle variant added', next: `${m.short} · ${name}` }); this.save(); return { variant: v };
  },
  setVariantActive(id, active) { const v = DB.variants.find((x) => x.id === id); v.active = active; this.log({ action: active ? 'Vehicle variant activated' : 'Vehicle variant deactivated', next: v.name }); this.save(); },
  saveColour(p, id = null) {
    const name = String(p.name || '').trim().replace(/\s+/g, ' '); const hex = String(p.hex || '').trim().toUpperCase();
    if (name.length < 2) return { error: 'Enter a colour name.' };
    if (!/^#[0-9A-F]{6}$/.test(hex)) return { error: 'Enter a HEX code such as #A8D5CC.' };
    if (DB.colours.some((c) => c.id !== id && normKey(c.name) === normKey(name))) return { error: `“${name}” already exists.` };
    if (id) {
      const c = this.colour(id); const prev = `${c.name} ${c.hex} ${c.finish || ''} ${c.active === false ? 'inactive' : 'active'}`;
      Object.assign(c, { name, hex, from: shade(hex, 0.35), to: shade(hex, -0.18), finish: p.finish || 'Solid', models: p.models || [], active: p.active !== false }); delete c.review;
      const next = `${c.name} ${c.hex} ${c.finish} ${c.active ? 'active' : 'inactive'}`;
      if (prev !== next) { this.log({ action: 'Vehicle colour changed', prev, next, remarks: 'Colour master' }); this.save(); }
      return { colour: c };
    }
    const res = this.addColour(name, hex); if (res.error) return res;
    Object.assign(res.colour, { finish: p.finish || 'Solid', models: p.models || [], active: p.active !== false }); this.save(); return res;
  },
  colourInUse(id) { return DB.vehicles.some((v) => v.colourId === id); },
  activeModels() { return DB.models.filter((m) => m.status !== 'inactive' && (!m.brandId || (this.brand(m.brandId) || {}).active !== false)); },

  /* ---------- vehicle master ---------- */
  vehicleStatus(v) { return v.status === 'inactive' ? 'inactive' : 'active'; },
  allocStatus(v) { return v.removedOn ? 'removed' : v.dealerId ? 'allocated' : 'available'; },
  nextVehicleNo() { return `VEH-${pad((DB.meta.seq.veh || 0) + 1, 4)}`; },
  hasHistory(v) { return DB.allocations.some((a) => a.vehicleId === v.id) || Object.values(DB.verifications).some((d) => d && d[v.id]); },
  validateMasterVehicle(p, editId = null) {
    const e = {}; const ch = normChassis(p.chassis); const m = this.model(p.modelId);
    if (!p.brandId) e.brand = 'Choose a brand.';
    if (!m) e.model = 'Choose a vehicle model.';
    if (!p.colourId || !this.colour(p.colourId)) e.colour = 'Choose a vehicle colour.';
    if (!ch) e.chassis = 'Chassis number is required.';
    else {
      const rule = CHASSIS_RULES[(m && m.chassisRule) || 'vin17'];
      if (!rule.re.test(ch)) e.chassis = `Chassis format for ${m ? m.short : 'this model'}: ${rule.label}.`;
      const dup = DB.vehicles.find((v) => v.chassis === ch && v.id !== editId); if (dup) e.chassis = `Chassis ${ch} is already registered as ${dup.vno || dup.id}.`;
    }
    if (p.stockDate && p.stockDate > todayISO()) e.stock = 'Date cannot be in the future.';
    if (p.campaignDate && p.campaignDate > todayISO()) e.campaign = 'Date cannot be in the future.';
    return e;
  },
  registerVehicle(p) {
    const errors = this.validateMasterVehicle(p); if (Object.keys(errors).length) return { errors };
    const ch = normChassis(p.chassis); DB.meta.seq.veh = (DB.meta.seq.veh || 0) + 1; const now = new Date().toISOString();
    const v = { id: ch, vno: `VEH-${pad(DB.meta.seq.veh, 4)}`, chassis: ch, modelId: p.modelId, variantId: p.variantId || '', colourId: p.colourId, regNo: (p.regNo || '').trim().toUpperCase(), stockDate: p.stockDate || '', campaignDate: p.campaignDate || '', location: p.location || 'Campaign stock', status: p.status === 'inactive' ? 'inactive' : 'active', remarks: (p.remarks || '').trim(), deploymentDate: '', shipmentDate: p.shipmentDate || '', registeredAt: now, dealerId: null };
    DB.vehicles.push(v);
    this.log({ action: 'Vehicle registered', chassis: ch, next: `${v.vno} · ${this.model(v.modelId).name} · ${this.colour(v.colourId).name}`, remarks: 'Vehicle Master · not allocated' });
    this.save(); return { vehicle: v };
  },
  editMasterVehicle(id, p) {
    const v = this.vehicle(id); const hist = this.hasHistory(v); const newCh = normChassis(p.chassis);
    if (hist && newCh !== v.chassis) return { errors: { chassis: 'This chassis has allocation or verification history and cannot be changed here.' } };
    const errors = this.validateMasterVehicle(p, v.id); if (Object.keys(errors).length) return { errors };
    const labels = { modelId: 'Model', variantId: 'Variant', colourId: 'Colour', regNo: 'Registration', stockDate: 'Stock received', campaignDate: 'Campaign entry', location: 'Location', status: 'Status', remarks: 'Remarks' };
    const show = (k, x) => (k === 'modelId' ? (this.model(x) || {}).name : k === 'colourId' ? (this.colour(x) || {}).name : k === 'variantId' ? ((DB.variants.find((y) => y.id === x) || {}).name || '—') : x || '—');
    const nv = { modelId: p.modelId, variantId: p.variantId || '', colourId: p.colourId, regNo: (p.regNo || '').trim().toUpperCase(), stockDate: p.stockDate || '', campaignDate: p.campaignDate || '', location: v.dealerId ? v.location : (p.location || 'Campaign stock'), status: p.status === 'inactive' ? 'inactive' : 'active', remarks: (p.remarks || '').trim() };
    if (nv.status === 'inactive' && v.dealerId) return { errors: { status: 'This vehicle is allocated to a dealer. Remove it in Vehicle Allocation before deactivating.' } };
    let n = 0;
    Object.keys(labels).forEach((k) => { if ((v[k] || '') !== (nv[k] || '')) { n += 1; this.log({ action: k === 'status' ? (nv.status === 'active' ? 'Vehicle activated' : 'Vehicle deactivated') : 'Vehicle master edited', chassis: v.chassis, dealerId: v.dealerId || '', prev: `${labels[k]}: ${show(k, v[k])}`, next: `${labels[k]}: ${show(k, nv[k])}` }); v[k] = nv[k]; } });
    if (newCh !== v.chassis) { this.log({ action: 'Vehicle master edited', chassis: newCh, prev: `Chassis: ${v.chassis}`, next: `Chassis: ${newCh}`, remarks: 'No allocation or verification history' }); v.id = newCh; v.chassis = newCh; n += 1; }
    if (n) this.save(); return { vehicle: v, changed: n };
  },
  setVehicleActive(id, active) {
    const v = this.vehicle(id); if (!active && v.dealerId) return { error: 'This vehicle is allocated to a dealer. Remove it in Vehicle Allocation before deactivating.' };
    if (this.vehicleStatus(v) === (active ? 'active' : 'inactive')) return {};
    v.status = active ? 'active' : 'inactive'; this.log({ action: active ? 'Vehicle activated' : 'Vehicle deactivated', chassis: v.chassis, prev: active ? 'Inactive' : 'Active', next: active ? 'Active' : 'Inactive' }); this.save(); return {};
  },

  /* ---------- users (exactly two roles; RM accounts stay linked to RM profiles) ---------- */
  userRole: (u) => (u.type === 'admin' ? 'admin' : 'rm'),
  userView(u) {
    if (u.type === 'admin') return { u, id: u.id, role: 'admin', name: u.name, username: u.username, email: u.email || '', photo: u.photo || '', empNo: u.empNo || '', designation: u.designation || 'Administrator', mobile: u.mobile || '', status: u.status === 'inactive' ? 'inactive' : 'active', login: u.loginEnabled !== false, lastLogin: u.lastLogin, created: u.createdAt || (DB.meta && DB.meta.createdAt), dealers: [], vehicles: [] };
    const r = this.rm(u.rmId) || {}; const ds = this.dealersOfRm(u.rmId);
    return { u, r, id: u.id, role: 'rm', rmId: u.rmId, name: r.name, username: u.username, email: r.email || '', photo: r.photo || '', empNo: r.empNo || '', designation: r.designation || 'Regional Manager', mobile: r.mobile || '', status: r.status === 'inactive' ? 'inactive' : 'active', login: u.loginEnabled !== false, lastLogin: u.lastLogin, created: r.createdAt || u.createdAt, dealers: ds, vehicles: this.vehiclesOf(ds.map((d) => d.id)) };
  },
  activeAdmins() { return DB.users.filter((u) => u.type === 'admin' && u.status !== 'inactive' && u.loginEnabled !== false); },
  usernameFree(un, exceptUserId = null) { return !DB.users.some((u) => u.id !== exceptUserId && u.username.toLowerCase() === un.toLowerCase()); },
  createAdminUser(p) {
    const e = {};
    if (!p.name || p.name.trim().length < 3) e.name = 'Full name is required.';
    if (p.activation === 'invite' && !p.email) e.email = 'An official email address is needed for an email invitation.';
    if (p.email && !EMAIL_RE.test(p.email)) e.email = 'Enter a valid email address.';
    if (p.email && (DB.users.some((u) => (u.email || '').toLowerCase() === p.email.toLowerCase()) || DB.rms.some((r) => (r.email || '').toLowerCase() === p.email.toLowerCase()))) e.email = 'This email address is already in use.';
    if (!USERNAME_RE.test(p.username || '')) e.username = 'Use 3–30 lowercase letters, numbers, dots, hyphens or underscores.';
    else if (!this.usernameFree(p.username)) e.username = `Username “${p.username}” is already taken.`;
    if (Object.keys(e).length) return { errors: e };
    DB.meta.seq.admin = (DB.meta.seq.admin || 1) + 1; const now = new Date().toISOString();
    const u = { id: `U-ADM-${pad(DB.meta.seq.admin, 3)}`, type: 'admin', username: p.username.toLowerCase(), email: (p.email || '').toLowerCase(), name: p.name.trim().replace(/\s+/g, ' '), empNo: (p.empNo || '').trim().toUpperCase(), designation: (p.designation || '').trim() || 'Administrator', mobile: normMobile(p.mobile) || (p.mobile || '').trim(), photo: p.photo || '', status: p.status === 'inactive' ? 'inactive' : 'active', loginEnabled: p.loginEnabled !== false, activation: p.activation, remarks: (p.remarks || '').trim(), createdAt: now, lastLogin: null };
    DB.users.push(u);
    this.log({ action: 'User account created', next: `${u.name} · Admin · ${u.username}`, remarks: `Activation: ${p.activation === 'invite' ? 'secure email invitation' : 'administrator-assisted password setup'}` });
    this.notify('new_user', [u.id], { rm_name: u.name }); this.save(); return { user: u };
  },
  updateAdminUser(id, p) {
    const u = this.user(id); const e = {};
    if (!p.name || p.name.trim().length < 3) e.name = 'Full name is required.';
    if (p.email && !EMAIL_RE.test(p.email)) e.email = 'Enter a valid email address.';
    if (!USERNAME_RE.test(p.username || '')) e.username = 'Use 3–30 lowercase letters, numbers, dots, hyphens or underscores.';
    else if (!this.usernameFree(p.username, id)) e.username = `Username “${p.username}” is already taken.`;
    const goingOff = (p.status === 'inactive' || p.loginEnabled === false) && u.status !== 'inactive' && u.loginEnabled !== false;
    if (goingOff && this.activeAdmins().length <= 1) e.status = 'This is the last active Admin account and cannot be deactivated.';
    if (Object.keys(e).length) return { errors: e };
    const f = { name: p.name.trim().replace(/\s+/g, ' '), email: (p.email || '').toLowerCase(), empNo: (p.empNo || '').trim().toUpperCase(), designation: (p.designation || '').trim() || 'Administrator', mobile: normMobile(p.mobile) || (p.mobile || '').trim(), username: p.username.toLowerCase(), status: p.status === 'inactive' ? 'inactive' : 'active', loginEnabled: p.loginEnabled !== false, remarks: (p.remarks || '').trim() };
    if (p.photo !== undefined) f.photo = p.photo;
    let n = 0; Object.keys(f).forEach((k) => { if ((u[k] ?? '') !== (f[k] ?? '')) { n += 1; this.log({ action: k === 'status' ? (f.status === 'active' ? 'Account activated' : 'Account deactivated') : k === 'loginEnabled' ? (f.loginEnabled ? 'Login access enabled' : 'Login access disabled') : 'User account updated', prev: k === 'photo' ? 'Photo' : `${k}: ${u[k] ?? '—'}`, next: k === 'photo' ? (f.photo ? 'Photo updated' : 'Photo removed') : `${k}: ${f[k]}`, remarks: `${u.name} (Admin)` }); u[k] = f[k]; } });
    if (n) this.save(); return { user: u, changed: n };
  },
  setAdminFlag(id, field, value) {
    const u = this.user(id); if ((field === 'status' && value === 'inactive') || (field === 'loginEnabled' && value === false)) { if (this.activeAdmins().filter((x) => x.id !== id).length < 1) return { error: 'This is the last active Admin account. Create or activate another Admin first.' }; }
    const prev = u[field]; u[field] = value;
    this.log({ action: field === 'status' ? (value === 'active' ? 'Account activated' : 'Account deactivated') : (value ? 'Login access enabled' : 'Login access disabled'), prev: String(prev ?? ''), next: String(value), remarks: `${u.name} (Admin)` }); this.save(); return {};
  },

  /* ---------- password requests (no passwords or tokens are stored) ---------- */
  requestPasswordReset(identifier, source = 'Login page') {
    const id = String(identifier || '').trim().toLowerCase(); if (!id) return;
    const acct = Auth.accounts().find((a) => a.username === id || (a.email && a.email.toLowerCase() === id));
    if (!acct || Auth.blockReason(acct)) return; // generic response either way
    if (DB.settings.pwRequests.some((r) => r.userId === acct.id && ['Pending', 'Approved'].includes(r.status))) return;
    DB.meta.seq.pw = (DB.meta.seq.pw || 0) + 1; const now = new Date().toISOString();
    const r = { id: `PR-${pad(DB.meta.seq.pw, 4)}`, userId: acct.id, name: acct.name, username: acct.username, role: acct.role, at: now, status: source === 'Admin' ? 'Approved' : 'Pending', source, history: [{ at: now, status: 'Pending', by: source === 'Admin' ? currentActor().name : acct.name, note: source === 'Admin' ? 'Initiated by the Admin' : 'Submitted from the sign-in page' }] };
    if (source === 'Admin') r.history.push({ at: now, status: 'Approved', by: currentActor().name, note: 'Approved by the Admin' });
    DB.settings.pwRequests.unshift(r);
    this.log({ action: source === 'Admin' ? 'Password reset initiated' : 'Password reset requested', rmId: acct.rmId || '', next: `${r.id} · ${acct.name} (${acct.username})`, remarks: source, actor: source === 'Admin' ? null : { id: acct.id, name: acct.name } });
    if (source !== 'Admin') this.notify('pw_request', this.adminRecipients(), { rm_name: acct.name });
    this.save(); return r;
  },
  setPwStatus(id, status, note = '') {
    const r = DB.settings.pwRequests.find((x) => x.id === id); if (!r) return; const prev = r.status; r.status = status;
    r.history.push({ at: new Date().toISOString(), status, by: currentActor().name, note });
    this.log({ action: status === 'Approved' ? 'Password reset approved' : status === 'Rejected' ? 'Password reset rejected' : `Password request ${status.toLowerCase()}`, prev, next: `${r.id} · ${status}`, remarks: [r.name, note].filter(Boolean).join(' · ') }); this.save();
  },

  /* ---------- upgrade older data in place (nothing is overwritten) ---------- */
  normalizeSettings() {
    DB.settings = DB.settings || {}; const S = DB.settings;
    if (!S.reporting || !S.reporting.length) S.reporting = [{ ...REPORTING_DEFAULTS, from: '2000-01-01', savedAt: new Date().toISOString(), by: 'System' }];
    S.extensions = S.extensions || []; S.pwRequests = S.pwRequests || [];
    S.templates = S.templates || [];
    DEFAULT_TEMPLATES.forEach((d) => { if (!S.templates.some((t) => t.key === d.key)) S.templates.push({ ...d, channels: ['inapp'], active: true }); });
    DB.notifs = DB.notifs || [];
    DB.brands = DB.brands && DB.brands.length ? DB.brands : [{ id: 'BR-01', name: 'KAIYI', active: true }];
    DB.variants = DB.variants || [];
    DB.models.forEach((m) => {
      if (m.id === 'KY-E04') Object.assign(m, { brandId: m.brandId || 'BR-01', model: m.model || 'E04', commercial: m.commercial ?? 'E-Vibe', code: m.code || 'E04', category: m.category || 'Hatchback', fuel: m.fuel || 'Electric', status: m.status || 'active', chassisRule: m.chassisRule || 'vin17', useCarImage: m.image ? false : true, remarks: m.remarks || '' });
      if (!m.colours) m.colours = DB.colours.map((c) => c.id);
    });
    const FIN = { 'CLR-01': 'Solid', 'CLR-02': 'Metallic', 'CLR-03': 'Metallic', 'CLR-04': 'Metallic' };
    DB.colours.forEach((c) => { if (!c.finish) c.finish = FIN[c.id] || 'Solid'; if (c.active === undefined) c.active = true; if (!c.models) c.models = DB.models.map((m) => m.id); });
    DB.meta.seq.veh = DB.meta.seq.veh || 0;
    DB.vehicles.slice().sort((a, b) => ((a.registeredAt || '') < (b.registeredAt || '') ? -1 : 1)).forEach((v) => { if (!v.vno) { DB.meta.seq.veh += 1; v.vno = `VEH-${pad(DB.meta.seq.veh, 4)}`; } if (!v.status) v.status = 'active'; });
    DB.users.forEach((u) => { if (u.type === 'admin') { if (!u.status) u.status = 'active'; if (!u.createdAt) u.createdAt = DB.meta.createdAt; if (!u.designation) u.designation = 'Platform Administrator'; } else if (!u.createdAt) u.createdAt = (this.rm(u.rmId) || {}).createdAt || DB.meta.createdAt; });
    const week = Date.now() - 7 * 86400000;
    S.pwRequests.forEach((r) => { if (r.status === 'Pending' && new Date(r.at).getTime() < week) { r.status = 'Expired'; r.history.push({ at: new Date().toISOString(), status: 'Expired', by: 'System', note: 'No action within 7 days' }); } });
  },
});

/* Scheduled in-app reminders (run while the app is open; external channels are not connected) */
function runNotifSchedule() {
  if (!DB || !DB.settings || !state.user) return;
  const t = todayISO(); const r = Data.rules(t); const now = Date.now(); let n = 0;
  DB.rms.filter((rm) => rm.status === 'active').forEach((rm) => {
    const ds = Data.dealersOfRm(rm.id); const pd = ds.filter((d) => Data.leadEligible(d, t) && !Data.lead(d.id, t).submitted).length;
    const pv = Data.vehiclesOf(ds.map((d) => d.id)).filter((v) => Data.verifEligible(v, t) && !Data.verification(v.id, t)).length;
    const to = Data.rmRecipient(rm.id); const vars = { rm_name: rm.name, pending_dealers: pd, pending_vehicles: pv };
    if (now >= tsOfDayTime(t, r.remind1)) {
      if (pd) n += Data.notify('lead_reminder', to, { ...vars, cutoff_time: hm12(r.leadCutoff) }, { dedupe: `lead_reminder|${rm.id}|${t}` }).length;
      if (pv) n += Data.notify('verif_reminder', to, { ...vars, cutoff_time: hm12(r.verCutoff) }, { dedupe: `verif_reminder|${rm.id}|${t}` }).length;
    }
    if (now >= tsOfDayTime(t, r.remind2) && (pd || pv)) n += Data.notify('final_reminder', to, { ...vars, cutoff_time: hm12(r.leadCutoff === r.verCutoff ? r.leadCutoff : r.verCutoff) }, { dedupe: `final_reminder|${rm.id}|${t}` }).length;
    if (now >= tsOfDayTime(t, r.overdue) && (pd || pv)) n += Data.notify('overdue', to, vars, { dedupe: `overdue|${rm.id}|${t}` }).length;
  });
  if (now >= tsOfDayTime(t, r.overdue) && DB.dealers.length) {
    const total = sum(DB.dealers.map((d) => Data.lead(d.id, t).count)); const pd = DB.dealers.filter((d) => Data.leadEligible(d, t) && !Data.lead(d.id, t).submitted).length;
    const pv = DB.vehicles.filter((v) => Data.verifEligible(v, t) && !Data.verification(v.id, t)).length;
    n += Data.notify('daily_summary', Data.adminRecipients(), { total_leads: total, pending_dealers: pd, pending_vehicles: pv }, { dedupe: `daily_summary|${t}` }).length;
  }
  if (n) { Data.save(); updateBell(); }
}

/* =====================================================================
   20. SETTINGS & ADMINISTRATION — page (Admin only)
   ===================================================================== */
const SET_TABS = [
  ['reporting', 'Reporting & Cut-off Times', 'clock', 'Set when daily leads and vehicle checks are due, when reminders go out, and what happens after the cut-off.'],
  ['notifications', 'Notification Templates', 'bell-ring', 'Edit the wording of automatic messages and choose who receives them. In-app messages are delivered in the bell; other channels activate once connected.'],
  ['vehicles', 'Vehicle Master', 'car', 'Every vehicle registered for the campaign. Registering or editing a vehicle here never allocates or moves it — use Vehicle Allocation for that.'],
  ['models', 'Vehicle Model Master', 'layers', 'Brands, models, variants and colours used throughout the app. Colours set here drive every swatch on every page.'],
  ['users', 'User Management', 'users', 'Create and manage Admin and Regional Manager accounts, and assign dealers to Regional Managers.'],
  ['passwords', 'Password Requests', 'key-round', 'Review password reset requests. Passwords are never shown or stored in this app.'],
  ['activity', 'Activity Log', 'rotate-ccw-clock', 'A read-only record of every administrative and operational change.'],
];
const swi = (id, on, label = '', attrs = '') => `<label class="sw" title="${esc(label)}"><input type="checkbox" ${id ? `id="${id}"` : ''} ${on ? 'checked' : ''} ${attrs} aria-label="${esc(label)}" /><span></span></label>`;
const pendingPw = () => ((DB.settings && DB.settings.pwRequests) || []).filter((r) => r.status === 'Pending').length;

function renderAdminSettings(page) {
  const tab = state.setTab || sessionStore.get('bdcc.setTab') || 'reporting';
  const pw = pendingPw();
  page.innerHTML = `${pageHead({ eyebrow: 'ADMINISTRATION', icon: 'settings', title: 'Settings & Administration', sub: 'Manage reporting rules, vehicles, user access and system configurations.' })}
    <div class="st-nav">
      <div class="st-tabs" role="tablist" aria-label="Settings sections">${SET_TABS.map(([k, l, i]) => `<button role="tab" class="st-tab ${k === tab ? 'on' : ''}" aria-selected="${k === tab}" data-st="${k}">${ico(i)}<span>${esc(l)}</span>${k === 'passwords' && pw ? `<b class="nav-badge">${pw}</b>` : ''}</button>`).join('')}</div>
      <label class="st-tabsel"><span class="sr-only">Settings section</span><select class="select" id="stSel">${SET_TABS.map(([k, l]) => `<option value="${k}" ${k === tab ? 'selected' : ''}>${esc(l)}${k === 'passwords' && pw ? ` (${pw})` : ''}</option>`).join('')}</select></label>
    </div>
    <div id="stPanel"></div>`;
  const show = (k) => { state.setTab = k; sessionStore.set('bdcc.setTab', k); $$('.st-tab', page).forEach((b) => { b.classList.toggle('on', b.dataset.st === k); b.setAttribute('aria-selected', b.dataset.st === k); }); $('#stSel', page).value = k; renderSetTab(k); };
  $$('.st-tab', page).forEach((b) => { b.onclick = () => show(b.dataset.st); });
  $('#stSel', page).onchange = (e) => show(e.target.value);
  renderSetTab(tab);
}
function renderSetTab(k) {
  const el = $('#stPanel'); if (!el) return; const t = SET_TABS.find((x) => x[0] === k) || SET_TABS[0];
  el.innerHTML = `<p class="st-desc">${ico(t[2])}<span><b>${esc(t[1])}.</b> ${esc(t[3])}</span></p><div id="stBody"></div>`;
  const body = $('#stBody'); Charts.destroyAll();
  ({ reporting: stReporting, notifications: stNotifications, vehicles: stVehicles, models: stModels, users: stUsers, passwords: stPasswords, activity: stActivity })[t[0]](body);
  icons(el); animateCounters(el);
}
const stRefresh = () => { renderNav(); updateBell(); if (state.route === 'admin-settings') { const pw = pendingPw(); const b = $('.st-tab[data-st="passwords"]'); if (b) { const x = $('.nav-badge', b); if (x) x.remove(); if (pw) b.insertAdjacentHTML('beforeend', `<b class="nav-badge">${pw}</b>`); } renderSetTab(state.setTab || 'reporting'); } };
const fieldErr = (root, map) => { $$('.field-err', root).forEach((x) => { x.textContent = ''; }); $$('.control.has-err', root).forEach((x) => x.classList.remove('has-err')); Object.entries(map).forEach(([k, m]) => { const f = $(`[data-field="${k}"]`, root); if (f) { f.classList.add('has-err'); let fe = $('.field-err', f) || (f.nextElementSibling && f.nextElementSibling.classList.contains('field-err') ? f.nextElementSibling : null); if (!fe) { fe = document.createElement('div'); fe.className = 'field-err'; fe.setAttribute('role', 'alert'); f.after(fe); } fe.textContent = m; } }); const first = $('.control.has-err', root); if (first) first.scrollIntoView({ block: 'center', behavior: 'smooth' }); return Object.keys(map).length; };
const fld = (key, label, input, { req = false, span = false, hint = '' } = {}) => `<div class="control ${span ? 'span-2' : ''}" data-field="${key}"><label>${label}${req ? ' <span class="req" aria-hidden="true">*</span>' : ''}</label>${input}${hint ? `<div class="hint">${hint}</div>` : ''}<div class="field-err" role="alert"></div></div>`;
const optList = (arr, cur, blank = '') => `${blank ? `<option value="">${esc(blank)}</option>` : ''}${arr.map((x) => { const [v, l] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`; }).join('')}`;
function cutoffInfo(kind) {
  const t = todayISO(); const r = Data.rules(t); const c = kind === 'lead' ? r.leadCutoff : r.verCutoff; const pol = kind === 'lead' ? r.leadPolicy : r.verPolicy; const left = tsOfDayTime(t, c) - Date.now();
  if (left > 0) { const h = Math.floor(left / 3600000); const m = Math.floor((left % 3600000) / 60000); return { past: false, text: `Cut-off ${hm12(c)} · ${h ? `${h}h ` : ''}${m}m left`, cls: left < 3600000 ? 'warn' : '' }; }
  return { past: true, text: `Cut-off ${hm12(c)} passed · ${pol === 'strict' ? 'closed (Admin can extend)' : 'late submissions are marked Late'}`, cls: 'late' };
}

/* ---------- 1. Reporting & cut-off times ---------- */
function stReporting(el) {
  const t = todayISO(); const r = Data.rules(t); let draft = { ...r };
  const tIn = (k, label, hint = '') => fld(k, label, `<input class="text-input" type="time" id="rp_${k}" value="${esc(draft[k])}" step="60" />`, { hint });
  const pol = (k, title) => `<div class="control span-2" data-field="${k}"><label>${title}</label><div class="toggle-row"><label class="opt"><input type="radio" name="rp_${k}" value="late" ${draft[k] !== 'strict' ? 'checked' : ''} /><span><b>Allow late submissions</b><small class="muted" style="display:block">RMs can still submit after the cut-off; those reports are marked Late.</small></span></label><label class="opt"><input type="radio" name="rp_${k}" value="strict" ${draft[k] === 'strict' ? 'checked' : ''} /><span><b>Strict cut-off</b><small class="muted" style="display:block">RMs cannot submit or edit today's report after the cut-off unless you grant an extension.</small></span></label></div><div class="field-err" role="alert"></div></div>`;
  const today = (kind) => {
    const isLead = kind === 'lead'; const rows = isLead ? DB.dealers.filter((d) => Data.leadEligible(d, t)).map((d) => Data.timingFor('lead', t, Data.lead(d.id, t).rec)) : DB.vehicles.filter((v) => Data.verifEligible(v, t)).map((v) => Data.timingFor('ver', t, Data.verification(v.id, t)));
    return ['ontime', 'late', 'pending', 'overdue'].map((k) => `<span class="tm-count">${timingBadge(k)}<b class="num">${rows.filter((x) => x === k).length}</b></span>`).join('');
  };
  const ext = DB.settings.extensions.filter((x) => x.day === t).slice().reverse();
  el.innerHTML = `<div class="grid g-21">
    <section class="card"><div class="card-head"><div><h3>Daily reporting configuration</h3><p>Changes apply from today. Earlier reporting dates keep the deadlines that applied then.</p></div></div>
      <div class="card-body"><div class="form-grid st-form" id="rpForm">
        <div class="st-group span-2"><b>${ico('trending-up')}Lead Management</b></div>
        ${tIn('leadStart', 'Daily Lead Reporting Start Time')}${tIn('leadCutoff', 'Daily Lead Reporting Cut-off Time')}
        ${pol('leadPolicy', 'After the lead cut-off')}
        <div class="st-group span-2"><b>${ico('scan-line')}Daily Vehicle Verification</b></div>
        ${tIn('verStart', 'Daily Verification Start Time')}${tIn('verCutoff', 'Daily Verification Cut-off Time')}
        ${pol('verPolicy', 'After the verification cut-off')}
        <div class="st-group span-2"><b>${ico('bell-ring')}Reminders (in-app)</b></div>
        ${tIn('remind1', 'First Reminder Time')}${tIn('remind2', 'Final Reminder Time')}${tIn('overdue', 'Overdue Notification Time', 'Also sends the Daily Management Summary to Admins.')}
        <div class="st-group span-2"><b>${ico('shield-check')}Rules</b></div>
        ${fld('leadEditDays', 'Historical Lead Editing Period', `<div class="input-suffix"><input class="text-input" type="number" id="rp_leadEditDays" min="0" max="365" step="1" value="${esc(draft.leadEditDays)}" /><span>days</span></div>`, { hint: 'How many past days an RM can still enter or correct lead counts.' })}
        ${fld('verEdit', 'Historical Verification Editing', `<input class="text-input" value="Not Allowed — locked at midnight" readonly />`, { hint: 'Fixed rule: past verification records can never be edited.' })}
        ${fld('tz', 'Time Zone', `<input class="text-input" value="Asia/Colombo (UTC+05:30)" readonly />`)}
      </div></div>
      <div class="st-actions"><button class="btn ghost" id="rpRestore">${ico('rotate-ccw')}Restore Default Settings</button><span style="flex:1"></span><button class="btn" id="rpReset" disabled>Reset Unsaved Changes</button><button class="btn primary" id="rpSave" disabled>${ico('check')}Save Changes</button></div>
    </section>
    <div style="display:grid;gap:18px;align-content:start">
      ${card('Reporting status today', `${dmy(t)} · On time / Late are fixed when a report is submitted`, `<div class="card-body st-today"><div><small>Leads · ${esc(cutoffInfo('lead').text)}</small><div class="tm-row">${today('lead')}</div></div><div><small>Vehicle checks · ${esc(cutoffInfo('ver').text)}</small><div class="tm-row">${today('ver')}</div></div></div>`)}
      ${card('Status colours', 'How reports are classified', `<div class="card-body st-legend">${[['ontime', 'Submitted before or at the cut-off'], ['late', 'Submitted after the cut-off'], ['pending', 'Not submitted, deadline not reached'], ['overdue', 'Not submitted, deadline passed'], ['na', 'No reporting obligation']].map(([k, m]) => `<div>${timingBadge(k)}<span>${m}</span></div>`).join('')}</div>`)}
      ${card('Same-day extensions', 'Used with the Strict cut-off policy', `<div class="card-body"><div class="form-grid st-ext"><div class="control"><label for="exRm">Regional Manager</label><select class="select" id="exRm">${optList(DB.rms.filter((x) => x.status === 'active').map((x) => [x.id, x.name]), '', 'Select RM…')}</select></div>
        <div class="control"><label for="exKind">Report</label><select class="select" id="exKind">${optList([['lead', 'Lead reporting'], ['ver', 'Daily verification']], 'lead')}</select></div>
        <div class="control"><label for="exUntil">Until (today)</label><input class="text-input" type="time" id="exUntil" value="20:00" /></div>
        <div class="control"><label for="exWhy">Reason</label><input class="text-input" id="exWhy" placeholder="e.g. network outage in the area" maxlength="160" /></div></div>
        <button class="btn sm" id="exGo" style="margin-top:10px">${ico('clock-plus')}Grant extension</button>
        <div class="st-ext-list">${ext.length ? ext.map((x) => `<div class="st-ext-row ${x.revoked ? 'off' : ''}"><div><b>${esc((Data.rm(x.rmId) || {}).name || x.rmId)}</b> · ${x.kind === 'lead' ? 'Leads' : 'Verification'} until ${hm12(x.until)}<small class="muted" style="display:block">${esc(x.reason)} · by ${esc(x.by)}</small></div>${x.revoked ? badge('b-neutral', 'Revoked') : Date.now() > tsOfDayTime(t, x.until) ? badge('b-neutral', 'Ended') : `<button class="btn sm ghost" data-exrev="${x.id}">Revoke</button>`}</div>`).join('') : '<p class="muted" style="margin-top:10px">No extensions today.</p>'}</div></div>`)}
    </div>
  </div>
  ${card('Settings history', 'Each version applies from its date onward', `<div id="rpHist"></div>`, { cls: 'st-mt' })}
  ${card('Campaign data', 'Workbook import and reset', `<div class="card-body settings-body"><div><p class="hint">All dealers, vehicles and Regional Managers come from the campaign workbook you import.</p><div class="chip" style="margin-top:4px">${DB.dealers.length} dealers · ${DB.vehicles.length} vehicles · ${DB.rms.length} Regional Managers</div>
    <div class="tpl-row" style="margin-top:10px"><button class="btn sm primary" data-dm-import>${ico('upload')}Import campaign workbook</button><button class="btn sm" id="delCamp">${ico('trash')}Clear all data</button></div></div></div>`, { cls: 'st-mt' })}`;
  const keys = Object.keys(REPORTING_DEFAULTS);
  const read = () => { const o = {}; keys.forEach((k) => { if (k.endsWith('Policy')) o[k] = ($(`input[name="rp_${k}"]:checked`, el) || {}).value || 'late'; else if (k === 'leadEditDays') o[k] = $('#rp_leadEditDays', el).value; else o[k] = $(`#rp_${k}`, el).value; }); return o; };
  const dirty = () => keys.some((k) => String(read()[k]) !== String(r[k]));
  const sync = () => { const d = dirty(); $('#rpSave', el).disabled = !d; $('#rpReset', el).disabled = !d; };
  $('#rpForm', el).addEventListener('input', sync); $('#rpForm', el).addEventListener('change', sync);
  const validate = (o) => {
    const e = {}; const tm = (x) => /^\d\d:\d\d$/.test(x);
    keys.filter((k) => !k.endsWith('Policy') && k !== 'leadEditDays').forEach((k) => { if (!tm(o[k])) e[k] = 'Choose a time.'; });
    if (!e.leadCutoff && o.leadStart >= o.leadCutoff) e.leadCutoff = 'The cut-off must be later than the start time.';
    if (!e.verCutoff && o.verStart >= o.verCutoff) e.verCutoff = 'The cut-off must be later than the start time.';
    const lastCut = o.leadCutoff > o.verCutoff ? o.leadCutoff : o.verCutoff;
    if (!e.remind1 && o.remind1 >= lastCut) e.remind1 = 'The first reminder should be before the cut-off.';
    if (!e.remind2 && (o.remind2 <= o.remind1 || o.remind2 > lastCut)) e.remind2 = 'The final reminder should be after the first reminder and not after the cut-off.';
    if (!e.overdue && o.overdue <= lastCut) e.overdue = 'Send the overdue notification after the cut-off.';
    if (!/^\d+$/.test(String(o.leadEditDays)) || +o.leadEditDays > 365) e.leadEditDays = 'Enter a whole number of days (0–365).';
    return e;
  };
  $('#rpSave', el).onclick = () => { const o = read(); if (fieldErr(el, validate(o))) return; const res = Data.saveRules(o); if (res.unchanged) { toast('No changes', 'The settings are already saved.', 'info'); return; } toast('Settings saved', `${res.changes} change${res.changes === 1 ? '' : 's'} · applies from today · dashboards updated`); stRefresh(); };
  $('#rpReset', el).onclick = () => { renderSetTab('reporting'); };
  $('#rpRestore', el).onclick = async () => {
    if (!(await confirmDialog({ title: 'Restore default settings?', message: 'Lead and verification cut-off 6:00 PM, reminders 4:00 PM and 5:30 PM, overdue 6:01 PM, 30-day lead editing, late submissions allowed. Applies from today; earlier dates are unchanged.', confirmText: 'Restore defaults', icon: 'rotate-ccw' }))) return;
    const res = Data.saveRules({ ...REPORTING_DEFAULTS }); toast(res.unchanged ? 'Already using the defaults' : 'Default settings restored', res.unchanged ? '' : 'Applies from today.', res.unchanged ? 'info' : 'success'); stRefresh();
  };
  $('#exGo', el).onclick = () => { const res = Data.grantExtension({ rmId: $('#exRm', el).value, kind: $('#exKind', el).value, until: $('#exUntil', el).value, reason: $('#exWhy', el).value }); if (res.error) { toast('Extension not granted', res.error, 'warning'); return; } toast('Extension granted', `${Data.rm($('#exRm', el).value).name} can submit until ${hm12($('#exUntil', el).value)} today.`); stRefresh(); };
  $$('[data-exrev]', el).forEach((b) => { b.onclick = () => { Data.revokeExtension(b.dataset.exrev); toast('Extension revoked', '', 'info'); stRefresh(); }; });
  $('#delCamp', el).onclick = async () => {
    if (!(await confirmDialog({ title: 'Clear all data?', message: SERVER ? 'All dealers, vehicles, Regional Managers (and their sign-in accounts), submissions and activity will be removed for every user. Admin accounts are kept. The server takes a backup first.' : 'All imported dealers, vehicles, Regional Managers, submissions and activity will be removed. Export first if you need a copy.', confirmText: 'Clear all data', tone: 'danger', icon: 'trash' }))) return;
    Data.reset(); Data.normalizeSettings(); Data.save(); Charts.destroyAll(); document.removeEventListener('click', onDocClick); state.filters = loadFilters(); renderShell(); router(); toast('All data cleared', 'Import the campaign workbook to load data again.', 'info');
  };
  DataTable('rpHist', { columns: [
    { key: 'from', label: 'Applies From', value: (x) => x.from, render: (x) => (x.from === '2000-01-01' ? 'Start of campaign' : dmy(x.from)) },
    { key: 'lead', label: 'Lead window', value: (x) => x.leadCutoff, render: (x) => `${hm12(x.leadStart)} – ${hm12(x.leadCutoff)} · ${x.leadPolicy === 'strict' ? 'Strict' : 'Late allowed'}` },
    { key: 'ver', label: 'Verification window', value: (x) => x.verCutoff, render: (x) => `${hm12(x.verStart)} – ${hm12(x.verCutoff)} · ${x.verPolicy === 'strict' ? 'Strict' : 'Late allowed'}` },
    { key: 'rem', label: 'Reminders', value: (x) => x.remind1, render: (x) => `${hm12(x.remind1)}, ${hm12(x.remind2)} · overdue ${hm12(x.overdue)}` },
    { key: 'days', label: 'Lead editing', value: (x) => +x.leadEditDays, render: (x) => `${x.leadEditDays} days` },
    { key: 'by', label: 'Saved', value: (x) => x.savedAt, render: (x) => `${esc(x.by)}<small class="muted" style="display:block">${x.savedAt ? fullStamp(x.savedAt) : ''}</small>` },
  ], rows: DB.settings.reporting.slice(), pageSize: 6, defaultSort: 'from', defaultDir: -1, search: false, striped: true });
}

/* ---------- 2. Notification templates ---------- */
function stNotifications(el) {
  const T = DB.settings.templates; const recent = (DB.notifs || []).slice(0, 60);
  el.innerHTML = `<div class="st-channels">${Object.entries(CHANNELS).map(([k, c]) => `<div class="st-ch ${c.connected ? 'ok' : ''}">${ico(c.icon)}<div><b>${c.label}</b><small>${c.connected ? 'Connected · delivered in the bell' : 'Not connected · messages are not sent'}</small></div></div>`).join('')}</div>
    <section class="card st-mt"><div class="card-head"><div><h3>Notification templates</h3><p>${T.filter((t) => t.active).length} of ${T.length} active · click a template to edit and preview</p></div></div><div id="ntTable"></div></section>
    <section class="card st-mt"><div class="card-head"><div><h3>Notification history</h3><p>In-app messages delivered by this app (newest first)</p></div></div><div id="ntHist"></div></section>`;
  DataTable('ntTable', { columns: [
    { key: 'name', label: 'Template', value: (t) => t.name, render: (t) => `<div class="cell-main"><b>${esc(t.name)}</b><small>${esc(t.type)}</small></div>` },
    { key: 'to', label: 'Recipient', value: (t) => t.recipient },
    { key: 'tr', label: 'Trigger', value: (t) => t.trigger, render: (t) => `<span class="muted" style="font-size:12.5px">${esc(t.trigger)}</span>` },
    { key: 'ch', label: 'Channels', value: (t) => t.channels.join(','), render: (t) => t.channels.map((c) => `<span class="badge ${CHANNELS[c].connected ? 'b-verified' : 'b-neutral'} plain" title="${CHANNELS[c].connected ? 'Connected' : 'Not connected'}">${CHANNELS[c].label}</span>`).join(' ') || '<span class="muted">None</span>' },
    { key: 'on', label: 'Active', value: (t) => (t.active ? 1 : 0), render: (t) => swi('', t.active, `${t.name} active`, `data-ntsw="${t.key}"`) },
    { key: 'ed', label: '', sortable: false, render: (t) => `<button class="btn sm" data-nted="${t.key}">${ico('pencil')}Edit</button>` },
  ], rows: T, pageSize: 12, search: true, searchPlaceholder: 'Search templates…', striped: true });
  const H = $('#ntHist');
  if (!recent.length) H.innerHTML = `<div class="card-body">${emptyState('bell', 'No notifications yet', 'Reminders, alerts and test messages appear here once delivered in-app.')}</div>`;
  else DataTable('ntHist', { columns: [
    { key: 'at', label: 'Delivered', value: (n) => n.at, render: (n) => `<span class="nowrap">${fullStamp(n.at)}</span>` },
    { key: 't', label: 'Template', value: (n) => n.type, render: (n) => `${esc(n.type)}${n.test ? ' <span class="badge b-neutral plain">Test</span>' : ''}` },
    { key: 'to', label: 'Recipient', value: (n) => (Data.user(n.to) || {}).username || n.to, render: (n) => esc(userNameOf(n.to)) },
    { key: 'ti', label: 'Title', value: (n) => n.title },
    { key: 's', label: 'Status', value: (n) => n.status, render: (n) => `${badge('b-verified', 'In-app')}${n.read ? ' <small class="muted">read</small>' : ''}` },
  ], rows: recent, pageSize: 8, search: false, striped: true });
  el.addEventListener('change', (e) => { const s = e.target.closest('[data-ntsw]'); if (!s) return; Data.setTemplateActive(s.dataset.ntsw, s.checked); toast(s.checked ? 'Notification enabled' : 'Notification disabled', Data.template(s.dataset.ntsw).name, 'info', 2000); });
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-nted]'); if (b) openTemplateEditor(b.dataset.nted); });
}
function userNameOf(uid) { const u = Data.user(uid); if (!u) return uid; return u.type === 'admin' ? u.name : (Data.rm(u.rmId) || {}).name || u.username; }
function openTemplateEditor(key) {
  const t = Data.template(key); let ch = 'inapp';
  const triggers = [...new Set(DEFAULT_TEMPLATES.map((d) => d.trigger).concat(t.trigger))];
  openModal({ title: t.name, desc: `${esc(t.type)} · ${t.active ? 'Active' : 'Inactive'}`, icon: 'bell-ring', tone: 'green', wide: 'xl',
    body: `<div class="nt-ed"><div class="nt-form">
        ${fld('name', 'Template Name', `<input class="text-input" id="ntName" maxlength="80" value="${esc(t.name)}" />`, { req: true })}
        ${fld('type', 'Notification Type', `<input class="text-input" value="${esc(t.type)}" readonly />`)}
        ${fld('title', 'Notification Title', `<input class="text-input" id="ntTitle" maxlength="120" value="${esc(t.title)}" />`, { req: true })}
        ${fld('body', 'Message Body', `<textarea class="text-input mono-soft" id="ntBody" rows="8" maxlength="1500">${esc(t.body)}</textarea>`, { req: true, hint: 'Click a variable to insert it where the cursor is.' })}
        <div class="nt-vars">${NOTIF_VARS.map(([k, d]) => `<button type="button" class="chip" data-var="${k}" title="${esc(d)}">{{${k}}}</button>`).join('')}</div>
        <div class="form-grid">${fld('rec', 'Recipient Type', `<select class="select" id="ntRec">${optList(RECIPIENTS, t.recipient)}</select>`)}${fld('trig', 'Trigger Event', `<select class="select" id="ntTrig">${optList(triggers, t.trigger)}</select>`)}</div>
        ${fld('chan', 'Delivery Channel', `<div class="nt-chans">${Object.entries(CHANNELS).map(([k, c]) => `<label class="opt"><input type="checkbox" value="${k}" ${t.channels.includes(k) ? 'checked' : ''} />${ico(c.icon)}<span>${c.label}</span>${c.connected ? '<small class="ok">Connected</small>' : '<small>Not connected</small>'}</label>`).join('')}</div>`, { hint: 'Email, SMS and WhatsApp are saved as configured channels only. Nothing is sent on them until the service is connected.' })}
        <div class="nt-active"><span>Status</span>${swi('ntActive', t.active, 'Active')}<b id="ntActLbl">${t.active ? 'Active' : 'Inactive'}</b></div>
      </div>
      <div class="nt-prev"><div class="seg" role="tablist" aria-label="Preview channel">${[['inapp', 'In-app'], ['sms', 'SMS'], ['whatsapp', 'WhatsApp'], ['email', 'Email']].map(([k, l]) => `<button class="${k === 'inapp' ? 'on' : ''}" data-pv="${k}" role="tab">${l}</button>`).join('')}</div>
        <div id="ntPrev"></div><p class="hint">${ico('info', 'style="width:13px;height:13px;vertical-align:-2px"')} Preview uses <b>example values</b> (shown highlighted), not real records.</p>
        <div class="nt-hist"><b>Recent deliveries</b>${(DB.notifs || []).filter((n) => n.key === key).slice(0, 5).map((n) => `<div><span>${fullStamp(n.at)}</span><span>${esc(userNameOf(n.to))}${n.test ? ' · test' : ''}</span></div>`).join('') || '<p class="muted">None yet.</p>'}</div></div></div>`,
    foot: `<button class="btn ghost" id="ntRestore">${ico('rotate-ccw')}Restore Default</button><button class="btn" id="ntTest">${ico('bell')}Test In-App Notification</button><button class="btn" id="ntPrevBtn">${ico('eye')}Preview</button><button class="btn primary" id="ntSave">${ico('check')}Save Template</button>`,
    onMount(el, close) {
      const body = $('#ntBody', el);
      const draft = () => ({ name: $('#ntName', el).value, title: $('#ntTitle', el).value, body: body.value, recipient: $('#ntRec', el).value, trigger: $('#ntTrig', el).value, channels: $$('.nt-chans input:checked', el).map((x) => x.value) });
      const hi = (s) => esc(s).replace(/\{\{\s*([a-z_]+)\s*\}\}/g, (m, k) => (NOTIF_EXAMPLE[k] !== undefined ? `<mark title="Example value for {{${k}}}">${esc(NOTIF_EXAMPLE[k])}</mark>` : m)).replace(/\n/g, '<br/>');
      const plain = (s) => fillVars(s, NOTIF_EXAMPLE);
      const render = () => {
        const d = draft(); const P = $('#ntPrev', el);
        if (ch === 'inapp') P.innerHTML = `<div class="pv-inapp"><div class="ico">${ico('bell-ring')}</div><div><b>${hi(d.title)}</b><p>${hi(d.body)}</p><small>Just now</small></div></div>`;
        if (ch === 'sms') { const txt = `${plain(d.title)}: ${plain(d.body)}`; P.innerHTML = `<div class="pv-phone"><div class="pv-sms">${hi(`${d.title}: ${d.body}`)}</div><small>${txt.length} characters · ${Math.max(1, Math.ceil(txt.length / 153))} SMS part${txt.length > 160 ? 's' : ''}</small></div>`; }
        if (ch === 'whatsapp') P.innerHTML = `<div class="pv-phone wa"><div class="pv-wa"><b>${hi(d.title)}</b><br/>${hi(d.body)}<small>${new Date().toLocaleTimeString('en-GB', { timeZone: APP.tz, hour: '2-digit', minute: '2-digit' })} ✓✓</small></div></div>`;
        if (ch === 'email') P.innerHTML = `<div class="pv-email"><div><small>Subject</small><b>${hi(d.title)}</b></div><div class="pv-email-body">${hi(d.body)}</div></div>`;
        icons(P);
      };
      render();
      $$('[data-pv]', el).forEach((b) => { b.onclick = () => { ch = b.dataset.pv; $$('[data-pv]', el).forEach((x) => x.classList.toggle('on', x === b)); render(); }; });
      el.addEventListener('input', render); el.addEventListener('change', render);
      $$('[data-var]', el).forEach((b) => { b.onclick = () => { const s = body.selectionStart ?? body.value.length; const e2 = body.selectionEnd ?? s; const ins = `{{${b.dataset.var}}}`; body.value = body.value.slice(0, s) + ins + body.value.slice(e2); body.focus(); body.setSelectionRange(s + ins.length, s + ins.length); render(); }; });
      $('#ntActive', el).onchange = (e) => { Data.setTemplateActive(key, e.target.checked); $('#ntActLbl', el).textContent = e.target.checked ? 'Active' : 'Inactive'; toast(e.target.checked ? 'Notification enabled' : 'Notification disabled', t.name, 'info', 1800); };
      $('#ntPrevBtn', el).onclick = () => { render(); $('#ntPrev', el).scrollIntoView({ behavior: 'smooth', block: 'center' }); };
      $('#ntTest', el).onclick = () => { const d = draft(); Data.notify(key, [state.user.id], NOTIF_EXAMPLE, { test: true, override: { title: d.title, body: d.body } }); Data.save(); updateBell(); toast('Test delivered', 'Open the bell to see it (example values).', 'success'); };
      $('#ntRestore', el).onclick = async () => { if (!(await confirmDialog({ title: 'Restore default wording?', message: `The default title, message, recipient and trigger for ${esc(t.name)} will be restored.`, confirmText: 'Restore', icon: 'rotate-ccw' }))) return; Data.restoreTemplate(key); toast('Default restored', t.name, 'info'); stRefresh(); };
      $('#ntSave', el).onclick = () => {
        const d = draft(); const e = {}; if (!d.name.trim()) e.name = 'Enter a template name.'; if (!d.title.trim()) e.title = 'Enter a title.'; if (!d.body.trim()) e.body = 'Enter a message.';
        const bad = (d.body + d.title).match(/\{\{\s*([a-z_]+)\s*\}\}/g)?.filter((m) => !NOTIF_VARS.some(([k]) => m.includes(k))); if (bad && bad.length) e.body = `Unknown variable: ${bad[0]}`;
        if (fieldErr(el, e)) return; const res = Data.saveTemplate(key, d); close(); toast(res.unchanged ? 'No changes' : 'Template saved', t.name, res.unchanged ? 'info' : 'success'); stRefresh();
      };
    } });
}

/* ---------- 3. Vehicle master ---------- */
const vmUI = { f: { brand: 'all', model: 'all', colour: 'all', alloc: 'all', status: 'all' } };
function vmRows() {
  const f = vmUI.f;
  return DB.vehicles.map((v) => ({ v, m: Data.model(v.modelId) || {}, b: Data.brandOf(v.modelId) || {}, d: v.dealerId ? Data.dealer(v.dealerId) : null }))
    .filter((r) => (f.brand === 'all' || r.b.id === f.brand) && (f.model === 'all' || r.v.modelId === f.model) && (f.colour === 'all' || r.v.colourId === f.colour) && (f.alloc === 'all' || Data.allocStatus(r.v) === f.alloc) && (f.status === 'all' || Data.vehicleStatus(r.v) === f.status));
}
const allocBadge = (v) => ({ allocated: badge('b-verified', 'Allocated'), available: badge('b-transferred', 'Available'), removed: badge('b-neutral', 'Removed') })[Data.allocStatus(v)];
function stVehicles(el) {
  const t = todayISO(); const V = DB.vehicles;
  const k = { total: V.length, alloc: V.filter((v) => v.dealerId).length, avail: V.filter((v) => !v.dealerId && !v.removedOn && Data.vehicleStatus(v) === 'active').length, unav: V.filter((v) => v.dealerId && (Data.verification(v.id, t) || {}).available === false).length, inact: V.filter((v) => Data.vehicleStatus(v) === 'inactive').length, models: Data.activeModels().length };
  const f = vmUI.f; const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  el.innerHTML = `<div class="kpi-grid k6">
      ${kpi({ label: 'Total Registered Vehicles', value: k.total, icon: 'car', color: '#14B8A6', grad: 'var(--grad-northern)' })}
      ${kpi({ label: 'Currently Allocated', value: k.alloc, icon: 'store', color: '#10B981', desc: 'At a dealer now' })}
      ${kpi({ label: 'Available for Allocation', value: k.avail, icon: 'package-check', color: '#3B82F6', desc: 'Active, not at a dealer' })}
      ${kpi({ label: 'Temporarily Unavailable', value: k.unav, icon: 'circle-x', color: '#EF4444', desc: 'Marked NO today' })}
      ${kpi({ label: 'Inactive Vehicles', value: k.inact, icon: 'ban', color: '#94A3B8' })}
      ${kpi({ label: 'Vehicle Models', value: k.models, icon: 'layers', color: '#F0440A', grad: 'var(--grad-sunset)', desc: 'Active models' })}
    </div>
    <section class="card"><div class="card-head"><div><h3>Vehicle register</h3><p id="vmCount"></p></div><div class="tpl-row"><button class="btn sm" id="vmImp">${ico('upload')}Import</button><button class="btn sm" id="vmExp">${ico('file-down')}Export</button><button class="btn sm primary" id="vmAdd">${ico('plus')}Register Vehicle</button></div></div>
      <div class="lm-filters">
        <div class="control"><label for="vmfB">Brand</label><select class="select" id="vmfB">${opt('all', 'All brands', f.brand)}${DB.brands.map((b) => opt(b.id, b.name, f.brand)).join('')}</select></div>
        <div class="control"><label for="vmfM">Model</label><select class="select" id="vmfM">${opt('all', 'All models', f.model)}${DB.models.map((m) => opt(m.id, m.name, f.model)).join('')}</select></div>
        <div class="control"><label>Colour</label>${colourSelectHTML('vmfC', f.colour, { all: true })}</div>
        <div class="control"><label for="vmfA">Allocation</label><select class="select" id="vmfA">${opt('all', 'All', f.alloc)}${opt('allocated', 'Allocated', f.alloc)}${opt('available', 'Available', f.alloc)}${opt('removed', 'Removed', f.alloc)}</select></div>
        <div class="control"><label for="vmfS">Vehicle status</label><select class="select" id="vmfS">${opt('all', 'All', f.status)}${opt('active', 'Active', f.status)}${opt('inactive', 'Inactive', f.status)}</select></div>
      </div><div id="vmTable"></div></section>`;
  const draw = () => {
    const rows = vmRows(); $('#vmCount', el).textContent = `${rows.length} of ${V.length} vehicles`;
    DataTable('vmTable', { columns: [
      { key: 'no', label: 'Vehicle ID', value: (r) => r.v.vno || '', render: (r) => `<span class="mono">${esc(r.v.vno || '—')}</span>` },
      { key: 'b', label: 'Brand', value: (r) => r.b.name || '' },
      { key: 'm', label: 'Vehicle Model', value: (r) => r.m.name || '', render: (r) => `${esc(r.m.short || r.m.name || '—')}${r.v.variantId ? `<small class="muted" style="display:block">${esc((DB.variants.find((x) => x.id === r.v.variantId) || {}).name || '')}</small>` : ''}` },
      { key: 'c', label: 'Vehicle Colour', value: (r) => colourInfo(r.v.colourId).name, render: (r) => colourChip(r.v.colourId) },
      { key: 'ch', label: 'Chassis Number', value: (r) => r.v.chassis, render: (r) => `<span class="chassis">${esc(r.v.chassis)}</span>` },
      { key: 'reg', label: 'Registration No.', value: (r) => r.v.regNo || '', render: (r) => esc(r.v.regNo || '—') },
      { key: 'loc', label: 'Current Dealer / Location', value: (r) => (r.d ? r.d.name : r.v.removedOn ? 'Removed' : r.v.location || ''), render: (r) => (r.d ? `<div class="cell-main"><b>${esc(r.d.name)}</b><small>${esc(r.d.town)}</small></div>` : `<span class="muted">${esc(r.v.removedOn ? `Removed ${dmy(r.v.removedOn)}` : r.v.location || 'Campaign stock')}</span>`) },
      { key: 'rm', label: 'Assigned RM', value: (r) => (r.d ? (Data.rm(r.d.rmId) || {}).name : '') || '', render: (r) => esc(r.d ? (Data.rm(r.d.rmId) || {}).name || '—' : '—') },
      { key: 'age', label: 'Campaign Ageing', value: (r) => Data.shipmentAgeing(r.v) ?? (r.v.campaignDate ? diffDays(r.v.campaignDate, todayISO()) : -1), render: (r) => ageCell(Data.shipmentAgeing(r.v) ?? (r.v.campaignDate ? Math.max(0, diffDays(r.v.campaignDate, Data.endDay(r.v))) : null)) },
      { key: 'as', label: 'Allocation Status', value: (r) => Data.allocStatus(r.v), render: (r) => allocBadge(r.v) },
      { key: 'vs', label: 'Vehicle Status', value: (r) => Data.vehicleStatus(r.v), render: (r) => (Data.vehicleStatus(r.v) === 'active' ? badge('b-verified', 'Active', true) : badge('b-neutral', 'Inactive', true)) },
      { key: 'act', label: 'Actions', sortable: false, render: (r) => `<button class="icon-btn sm" data-vmm="${esc(r.v.id)}" aria-label="Actions for ${esc(r.v.chassis)}">${ico('ellipsis')}</button>` },
    ], rows, pageSize: 10, defaultSort: 'no', searchPlaceholder: 'Search chassis, ID, dealer, registration…', columnsKey: 'bdcc.vmCols.v1', striped: true, onRowClick: (r) => openVehicleView(r.v.id) });
  };
  draw(); bindColourSelects(el, () => { vmUI.f.colour = $('#vmfC', el).dataset.value; draw(); });
  [['vmfB', 'brand'], ['vmfM', 'model'], ['vmfA', 'alloc'], ['vmfS', 'status']].forEach(([id, k]) => { $(`#${id}`, el).onchange = (e) => { vmUI.f[k] = e.target.value; draw(); }; });
  $('#vmAdd', el).onclick = () => openVehicleMaster();
  $('#vmExp', el).onclick = () => exportVehicleMaster(vmRows());
  $('#vmImp', el).onclick = () => openVehicleMasterImport();
  el.addEventListener('click', (e) => {
    const b = e.target.closest('[data-vmm]'); if (!b) return; e.stopPropagation(); const v = Data.vehicle(b.dataset.vmm); const act = Data.vehicleStatus(v) === 'active';
    openMenu(b, [{ html: `${ico('eye')}View vehicle`, run: () => openVehicleView(v.id) }, { html: `${ico('pencil')}Edit vehicle`, run: () => openVehicleMaster(v.id) },
      ...(v.dealerId ? [{ html: `${ico('store')}Dealer profile`, run: () => openDealerProfile(v.dealerId) }] : []),
      { sep: true }, { html: `${ico(act ? 'ban' : 'circle-check')}${act ? 'Deactivate' : 'Activate'}`, danger: act, run: async () => { if (act && !(await confirmDialog({ title: 'Deactivate vehicle?', message: `${esc(v.vno)} · ${esc(v.chassis)} will not be offered for new allocations. Its history is kept.`, confirmText: 'Deactivate', tone: 'danger', icon: 'ban' }))) return; const res = Data.setVehicleActive(v.id, !act); if (res.error) { toast('Not changed', res.error, 'warning'); return; } toast(act ? 'Vehicle deactivated' : 'Vehicle activated', `${v.vno} · ${v.chassis}`); stRefresh(); } }]);
  });
}
function openVehicleMaster(id = null) {
  const v = id ? Data.vehicle(id) : null; const hist = v ? Data.hasHistory(v) : false;
  const bId = v ? (Data.brandOf(v.modelId) || {}).id : (DB.brands.find((b) => b.active) || {}).id;
  const brands = DB.brands.filter((b) => b.active || b.id === bId);
  const modelsOf = (b) => DB.models.filter((m) => m.brandId === b && (m.status !== 'inactive' || (v && m.id === v.modelId)));
  const firstModel = v ? v.modelId : (modelsOf(bId)[0] || {}).id;
  openDrawer({ title: v ? `Edit ${v.vno}` : 'Register New Vehicle', sub: v ? `${esc(v.chassis)}` : 'Adds the vehicle to the master register · does not allocate it', icon: 'car',
    body: `<div class="form-grid">
      ${fld('vno', 'Vehicle ID', `<input class="text-input mono" value="${esc(v ? v.vno : Data.nextVehicleNo())}" readonly />`, { hint: 'Generated automatically' })}
      ${fld('brand', 'Brand', `<select class="select" id="vmBrand">${optList(brands.map((b) => [b.id, b.name]), bId)}</select>`, { req: true })}
      ${fld('model', 'Vehicle Model', `<select class="select" id="vmModel"></select>`, { req: true })}
      ${fld('variant', 'Variant', `<select class="select" id="vmVariant"></select>`)}
      ${fld('chassis', 'Chassis Number', `<input class="text-input mono" id="vmChassis" maxlength="25" autocomplete="off" spellcheck="false" value="${esc(v ? v.chassis : '')}" ${hist ? 'readonly' : ''} />`, { req: true, span: true, hint: hist ? 'Locked — this vehicle has allocation or verification history. Corrections need the controlled administrative process.' : 'Upper case, spaces removed automatically.' })}
      ${fld('colour', 'Vehicle Colour', colourSelectHTML('vmColour', v ? v.colourId : ''), { req: true })}
      ${fld('reg', 'Registration Number', `<input class="text-input mono" id="vmReg" maxlength="15" value="${esc(v ? v.regNo || '' : '')}" placeholder="Optional" />`)}
      ${fld('stock', 'Stock Received Date', `<input class="text-input" type="date" id="vmStock" max="${todayISO()}" value="${esc(v ? v.stockDate || '' : '')}" />`)}
      ${fld('campaign', 'Campaign Entry Date', `<input class="text-input" type="date" id="vmCamp" max="${todayISO()}" value="${esc(v ? v.campaignDate || '' : '')}" />`)}
      ${fld('location', 'Current Location', v && v.dealerId ? `<input class="text-input" value="${esc(Data.dealer(v.dealerId).name)} (allocated)" readonly />` : `<select class="select" id="vmLoc">${optList(VEH_LOCATIONS, v ? v.location || 'Campaign stock' : 'Campaign stock')}</select>`)}
      ${fld('status', 'Vehicle Status', `<div class="toggle-row"><label class="opt"><input type="radio" name="vmSt" value="active" ${!v || Data.vehicleStatus(v) === 'active' ? 'checked' : ''} /> Active</label><label class="opt"><input type="radio" name="vmSt" value="inactive" ${v && Data.vehicleStatus(v) === 'inactive' ? 'checked' : ''} /> Inactive</label></div>`)}
      ${fld('remarks', 'Remarks', `<textarea class="text-input" id="vmRem" rows="2" maxlength="300">${esc(v ? v.remarks || '' : '')}</textarea>`, { span: true })}
    </div>`,
    foot: `<button class="btn" data-dclose>Cancel</button><button class="btn primary" id="vmSave">${ico('check')}${v ? 'Save changes' : 'Register vehicle'}</button>`,
    onMount(el, close) {
      const fillModels = () => { const b = $('#vmBrand', el).value; const ms = modelsOf(b); $('#vmModel', el).innerHTML = optList(ms.map((m) => [m.id, m.name]), $('#vmModel', el).value || firstModel, ms.length ? '' : 'No models for this brand'); fillVariants(); };
      const fillVariants = () => { const m = $('#vmModel', el).value; const vs = DB.variants.filter((x) => x.modelId === m && (x.active || (v && x.id === v.variantId))); $('#vmVariant', el).innerHTML = optList(vs.map((x) => [x.id, x.name]), v ? v.variantId : '', vs.length ? 'No variant' : 'No variants defined'); };
      $('#vmBrand', el).onchange = () => { $('#vmModel', el).value = ''; fillModels(); }; $('#vmModel', el).onchange = fillVariants; fillModels();
      bindColourSelects(el, () => {});
      const ci = $('#vmChassis', el); ci.addEventListener('input', () => { const p = ci.selectionStart; ci.value = ci.value.toUpperCase().replace(/\s+/g, ''); ci.setSelectionRange(p, p); });
      $('#vmSave', el).onclick = () => {
        const p = { brandId: $('#vmBrand', el).value, modelId: $('#vmModel', el).value, variantId: $('#vmVariant', el).value, chassis: ci.value, colourId: $('#vmColour', el).dataset.value, regNo: $('#vmReg', el).value, stockDate: $('#vmStock', el).value, campaignDate: $('#vmCamp', el).value, location: $('#vmLoc', el) ? $('#vmLoc', el).value : '', status: $('input[name="vmSt"]:checked', el).value, remarks: $('#vmRem', el).value };
        const res = v ? Data.editMasterVehicle(v.id, p) : Data.registerVehicle(p);
        if (res.errors) { fieldErr(el, res.errors); return; }
        close(true); toast(v ? (res.changed ? 'Vehicle updated' : 'No changes') : 'Vehicle registered', `${res.vehicle.vno} · ${res.vehicle.chassis}${v ? '' : ' · ready to allocate in Vehicle Allocation'}`); stRefresh();
      };
    } });
}
function openVehicleView(id) {
  const v = Data.vehicle(id); const m = Data.model(v.modelId) || {}; const allocs = DB.allocations.filter((a) => a.vehicleId === v.id).sort(by('from')).reverse();
  const vdays = Object.keys(DB.verifications).filter((d) => DB.verifications[d] && DB.verifications[d][v.id]).sort().reverse().slice(0, 14);
  const mv = DB.movements.filter((x) => x.vehicleId === v.id).slice().reverse();
  openModal({ title: `${v.vno} · ${m.short || ''}`, desc: `<span class="mono">${esc(v.chassis)}</span>`, icon: 'car', tone: 'green', wide: true,
    body: `<div style="display:flex;gap:8px;flex-wrap:wrap">${allocBadge(v)}${Data.vehicleStatus(v) === 'active' ? badge('b-verified', 'Active', true) : badge('b-neutral', 'Inactive', true)}${colourChip(v.colourId)}</div>
      <dl class="kv lm-kv"><dt>Brand</dt><dd>${esc((Data.brandOf(v.modelId) || {}).name || '—')}</dd><dt>Model</dt><dd>${esc(m.name || '—')}${v.variantId ? ` · ${esc((DB.variants.find((x) => x.id === v.variantId) || {}).name || '')}` : ''}</dd><dt>Registration</dt><dd>${esc(v.regNo || '—')}</dd>
        <dt>Stock received</dt><dd>${v.stockDate ? dmy(v.stockDate) : '—'}</dd><dt>Campaign entry</dt><dd>${v.campaignDate ? dmy(v.campaignDate) : '—'}</dd><dt>Shipment</dt><dd>${v.shipmentDate ? dmy(v.shipmentDate) : '—'}</dd><dt>Location</dt><dd>${v.dealerId ? `${esc(Data.dealer(v.dealerId).name)} (${esc(Data.dealer(v.dealerId).town)})` : esc(v.removedOn ? `Removed ${dmy(v.removedOn)}` : v.location || 'Campaign stock')}</dd><dt>Remarks</dt><dd>${esc(v.remarks || '—')}</dd></dl>
      <h4 class="st-h4">Allocations</h4>${allocs.length ? `<div class="table-scroll"><table class="dt compact"><thead><tr><th>ID</th><th>Dealer</th><th>From</th><th>To</th><th>Status</th></tr></thead><tbody>${allocs.map((a) => `<tr><td class="mono">${a.id}</td><td>${esc((Data.dealer(a.dealerId) || {}).name || a.dealerId)}</td><td>${dmy(a.from)}</td><td>${a.to ? dmy(a.to) : '—'}</td><td>${esc(a.status)}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Not allocated yet.</p>'}
      <h4 class="st-h4">Verification history (latest 14)</h4>${vdays.length ? `<div class="vv-strip">${vdays.map((d) => { const r = DB.verifications[d][v.id]; return `<span class="vv ${r.available ? 'ok' : 'no'}" title="${dmy(d)} · ${r.available ? 'Available' : 'Not Available'}${r.note ? ` · ${esc(r.note)}` : ''}">${ico(r.available ? 'circle-check' : 'circle-x')}<small>${fmtDate(d)}</small></span>`; }).join('')}</div>` : '<p class="muted">No verifications yet.</p>'}
      <h4 class="st-h4">Movement history</h4>${mv.length ? mv.map((x) => `<div class="mv-row"><b>${esc(x.type)}</b> · ${esc(x.from)} → ${esc(x.to)} <small class="muted">${dmy(x.date)} · ${esc(x.by || '')}</small></div>`).join('') : '<p class="muted">No movements.</p>'}`,
    foot: `<button class="btn" data-close>Close</button><button class="btn primary" id="vvEdit">${ico('pencil')}Edit vehicle</button>`,
    onMount(el, close) { $('#vvEdit', el).onclick = () => { close(); openVehicleMaster(v.id); }; } });
}
const VM_HEAD = ['Vehicle ID', 'Brand', 'Vehicle Model', 'Variant', 'Vehicle Colour', 'Chassis Number', 'Registration Number', 'Stock Received Date', 'Campaign Entry Date', 'Current Dealer / Location', 'Assigned RM', 'Campaign Ageing (Days)', 'Allocation Status', 'Vehicle Status', 'Remarks'];
function exportVehicleMaster(rows) {
  const data = rows.map((r) => [r.v.vno, r.b.name || '', r.m.name || '', (DB.variants.find((x) => x.id === r.v.variantId) || {}).name || '', colourInfo(r.v.colourId).name, r.v.chassis, r.v.regNo || '', r.v.stockDate || '', r.v.campaignDate || '', r.d ? r.d.name : r.v.location || '', r.d ? (Data.rm(r.d.rmId) || {}).name || '' : '', Data.shipmentAgeing(r.v) ?? '', ({ allocated: 'Allocated', available: 'Available', removed: 'Removed' })[Data.allocStatus(r.v)], Data.vehicleStatus(r.v) === 'active' ? 'Active' : 'Inactive', r.v.remarks || '']);
  const name = `vehicle-master-${todayISO()}`; let p;
  if (hasXLSX()) { const X = window.XLSX; const ws = X.utils.aoa_to_sheet([VM_HEAD, ...data]); ws['!cols'] = VM_HEAD.map((h) => ({ wch: Math.max(12, h.length + 2) })); const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, ws, 'Vehicle Master'); p = saveFile(`${name}.xlsx`, X.write(wb, { bookType: 'xlsx', type: 'array' }), `${data.length} vehicles exported to Excel.`); }
  else p = saveFile(`${name}.csv`, csvText(VM_HEAD, data, ''), `${data.length} vehicles exported (CSV).`);
  p.then((ok) => { if (ok) { Data.log({ action: 'Vehicle master exported', next: `${data.length} vehicle(s)` }); Data.save(); } });
}
function openVehicleMasterImport() {
  const IMP = ['Brand', 'Vehicle Model', 'Variant', 'Chassis Number', 'Vehicle Colour', 'Registration Number', 'Stock Received Date', 'Campaign Entry Date', 'Current Location', 'Vehicle Status', 'Remarks'];
  openModal({ title: 'Import vehicles', desc: 'Adds new vehicles to the master register. Existing chassis numbers are skipped, never overwritten.', icon: 'upload', tone: 'green',
    body: `<label class="drop" for="vmFile">${ico('file-spreadsheet')}<b>Choose an Excel or CSV file</b><span>Columns: ${IMP.join(', ')}</span></label><input type="file" id="vmFile" accept=".xlsx,.xls,.csv" hidden /><div id="vmImpRes"></div>`,
    foot: `<button class="btn" id="vmTpl">${ico('file-down')}Download template</button><button class="btn" data-close>Close</button>`,
    onMount(el) {
      $('#vmTpl', el).onclick = () => { if (hasXLSX()) { const X = window.XLSX; const wb = X.utils.book_new(); X.utils.book_append_sheet(wb, X.utils.aoa_to_sheet([IMP]), 'Vehicles'); saveFile('vehicle-import-template.xlsx', X.write(wb, { bookType: 'xlsx', type: 'array' }), 'Template saved.'); } else saveFile('vehicle-import-template.csv', csvText(IMP, [], ''), 'Template saved.'); };
      $('#vmFile', el).onchange = async (e) => {
        const file = e.target.files[0]; if (!file) return; let rows;
        try { const wb = await readWorkbook(file); const ws = wb.Sheets[wb.SheetNames[0]]; rows = window.XLSX.utils.sheet_to_json(ws, { defval: '', raw: false }); } catch (err) { toast('Could not read the file', err.message, 'error'); return; }
        const get = (r, name) => { const k = Object.keys(r).find((x) => normKey(x) === normKey(name)); return k ? String(r[k]).trim() : ''; };
        const toISO = (s) => { if (!s) return ''; const d = new Date(s); return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : Number.isNaN(d.getTime()) ? 'x' : d.toISOString().slice(0, 10); };
        let ok = 0; const bad = [];
        rows.forEach((r, i) => {
          const b = DB.brands.find((x) => normKey(x.name) === normKey(get(r, 'Brand'))); const mm = get(r, 'Vehicle Model');
          const m = DB.models.find((x) => (!b || x.brandId === b.id) && [x.name, x.short, x.model, x.code, x.commercial].some((y) => y && normKey(y) === normKey(mm)));
          const c = Data.colourByName(get(r, 'Vehicle Colour')); const varName = get(r, 'Variant'); const vr = varName && m ? DB.variants.find((x) => x.modelId === m.id && normKey(x.name) === normKey(varName)) : null;
          const p = { brandId: b ? b.id : (m ? m.brandId : ''), modelId: m ? m.id : '', variantId: vr ? vr.id : '', chassis: get(r, 'Chassis Number'), colourId: c ? c.id : '', regNo: get(r, 'Registration Number'), stockDate: toISO(get(r, 'Stock Received Date')), campaignDate: toISO(get(r, 'Campaign Entry Date')), location: VEH_LOCATIONS.includes(get(r, 'Current Location')) ? get(r, 'Current Location') : 'Campaign stock', status: /inactive/i.test(get(r, 'Vehicle Status')) ? 'inactive' : 'active', remarks: get(r, 'Remarks') };
          if (p.stockDate === 'x' || p.campaignDate === 'x') { bad.push(`Row ${i + 2}: a date could not be read.`); return; }
          const res = Data.registerVehicle(p); if (res.errors) bad.push(`Row ${i + 2} (${normChassis(p.chassis) || 'no chassis'}): ${Object.values(res.errors)[0]}`); else ok += 1;
        });
        if (ok) Data.log({ action: 'Vehicle master imported', next: `${ok} vehicle(s) added`, remarks: `${bad.length} row(s) skipped · ${file.name}` });
        Data.save();
        $('#vmImpRes', el).innerHTML = `<div class="imp-sum" style="margin-top:12px"><span class="badge b-verified plain">${ok} added</span><span class="badge ${bad.length ? 'b-pending' : 'b-neutral'} plain">${bad.length} skipped</span></div>${bad.length ? `<ul class="err-list">${bad.slice(0, 30).map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}`;
        if (ok) { toast('Vehicles imported', `${ok} added to the master register.`); stRefresh(); }
      };
    } });
}

/* ---------- 4. Brands / models / variants / colours ---------- */
function stModels(el) {
  const usedM = (id) => DB.vehicles.filter((v) => v.modelId === id).length; const usedC = (id) => DB.vehicles.filter((v) => v.colourId === id).length;
  const modelImg = (m) => (m.image ? `<img src="${esc(m.image)}" alt="" />` : m.useCarImage && LOGO.car ? `<img src="${LOGO.car}" alt="" />` : ico('car'));
  el.innerHTML = `<div class="grid g-12">
    ${card('Brands', 'Top level of the hierarchy: Brand → Model → Variant → Colours', `<div class="card-body"><div class="st-brands">${DB.brands.map((b) => `<div class="st-brand ${b.active ? '' : 'off'}"><b>${esc(b.name)}</b><small>${DB.models.filter((m) => m.brandId === b.id).length} model(s)</small>${swi('', b.active, `${b.name} active`, `data-brsw="${b.id}"`)}</div>`).join('')}</div>
      <div class="colour-add br-add" style="margin-top:12px"><input class="text-input" id="brName" placeholder="New brand, e.g. BYD" maxlength="40" /><button class="btn sm primary" id="brAdd">${ico('plus')}Add Brand</button></div></div>`)}
    <section class="card"><div class="card-head"><div><h3>Vehicle models</h3><p>${DB.models.length} model(s) · the model image is used as its reference picture</p></div><button class="btn sm primary" id="mdAdd">${ico('plus')}Add Vehicle Model</button></div>
      <div class="st-models">${DB.models.map((m) => `<div class="st-model ${m.status === 'inactive' ? 'off' : ''}"><div class="st-mimg">${modelImg(m)}</div><div class="st-minfo"><b>${esc(m.name)}</b><small>${esc((Data.brand(m.brandId) || {}).name || '—')} · code ${esc(m.code || '—')} · ${esc(m.category || '—')} · ${esc(m.fuel || '—')}</small>
        <div class="st-mcols">${(m.colours || []).map((c) => colourChip(c)).join('')}</div><small class="muted">${DB.variants.filter((x) => x.modelId === m.id).length} variant(s) · ${usedM(m.id)} vehicle(s)</small></div>
        <div class="st-mact">${m.status === 'inactive' ? badge('b-neutral', 'Inactive', true) : badge('b-verified', 'Active', true)}<button class="btn sm" data-mded="${m.id}">${ico('pencil')}Edit</button><button class="btn sm" data-mdvar="${m.id}">${ico('list-tree')}Variants</button></div></div>`).join('')}</div></section>
  </div>
  <section class="card st-mt"><div class="card-head"><div><h3>Vehicle colour master</h3><p>HEX values are visual representations, not official paint codes · every swatch in the app uses these</p></div><button class="btn sm primary" id="clAdd">${ico('plus')}Add Colour</button></div>
    <div class="st-colours">${DB.colours.map((c) => `<div class="st-colour ${c.active === false ? 'off' : ''}"><span class="st-dot ${isLightHex(c.hex) ? 'is-light' : ''}" style="background:linear-gradient(135deg, ${c.from}, ${c.to})"></span><div><b>${esc(c.name)}</b><small class="mono">${esc(c.hex)}</small><small>${esc(c.finish || 'Solid')} · ${usedC(c.id)} vehicle(s) · ${(c.models || []).length} model(s)</small></div>
      <div class="st-cact">${c.active === false ? badge('b-neutral', 'Inactive', true) : ''}<button class="btn sm ghost" data-cled="${c.id}" aria-label="Edit ${esc(c.name)}">${ico('pencil')}</button></div></div>`).join('')}</div></section>`;
  $('#brAdd', el).onclick = () => { const res = Data.addBrand($('#brName', el).value); if (res.error) { toast('Brand not added', res.error, 'warning'); return; } toast('Brand added', res.brand.name); stRefresh(); };
  $$('[data-brsw]', el).forEach((s) => { s.onchange = () => { Data.setBrandActive(s.dataset.brsw, s.checked); toast(s.checked ? 'Brand activated' : 'Brand deactivated', Data.brand(s.dataset.brsw).name, 'info', 1800); stRefresh(); }; });
  $('#mdAdd', el).onclick = () => openModelForm();
  $$('[data-mded]', el).forEach((b) => { b.onclick = () => openModelForm(b.dataset.mded); });
  $$('[data-mdvar]', el).forEach((b) => { b.onclick = () => openVariants(b.dataset.mdvar); });
  $('#clAdd', el).onclick = () => openColourForm();
  $$('[data-cled]', el).forEach((b) => { b.onclick = () => openColourForm(b.dataset.cled); });
}
function readImage(file, max = 640) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.type)) { reject(new Error('Please choose a PNG, JPEG or WebP image.')); return; }
    if (file.size > 8 * 1024 * 1024) { reject(new Error('Image is larger than 8 MB.')); return; }
    const fr = new FileReader(); fr.onerror = () => reject(new Error('Could not read this file.'));
    fr.onload = () => { const img = new Image(); img.onerror = () => reject(new Error('Not a valid image.')); img.onload = () => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); resolve(c.toDataURL('image/webp', 0.85)); }; img.src = fr.result; };
    fr.readAsDataURL(file);
  });
}
function openModelForm(id = null) {
  const m = id ? Data.model(id) : null; let image = m ? m.image || '' : ''; let useCar = m ? !!m.useCarImage : false;
  const sel = new Set(m ? m.colours || [] : DB.colours.filter((c) => c.active !== false).map((c) => c.id));
  openDrawer({ title: m ? `Edit ${m.name}` : 'Add Vehicle Model', sub: m ? `${(Data.brand(m.brandId) || {}).name || ''} · ${usedModelText(m.id)}` : 'Brand → Model → Variant → Colours', icon: 'layers',
    body: `<div class="form-grid">
      ${fld('brand', 'Brand', `<select class="select" id="mfBrand">${optList(DB.brands.filter((b) => b.active || (m && b.id === m.brandId)).map((b) => [b.id, b.name]), m ? m.brandId : '', m ? '' : 'Select brand…')}</select>`, { req: true })}
      ${fld('model', 'Model Name', `<input class="text-input" id="mfModel" maxlength="40" value="${esc(m ? m.model || '' : '')}" placeholder="e.g. E04" />`, { req: true })}
      ${fld('commercial', 'Commercial Name', `<input class="text-input" id="mfComm" maxlength="40" value="${esc(m ? m.commercial || '' : '')}" placeholder="e.g. E-Vibe" />`)}
      ${fld('code', 'Model Code', `<input class="text-input mono" id="mfCode" maxlength="20" value="${esc(m ? m.code || '' : '')}" />`, { req: true, hint: 'Unique within the brand' })}
      ${fld('category', 'Vehicle Category', `<select class="select" id="mfCat">${optList(VEH_CATEGORIES, m ? m.category : 'Passenger Vehicle')}</select>`)}
      ${fld('fuel', 'Fuel Type', `<select class="select" id="mfFuel">${optList(FUEL_TYPES, m ? m.fuel : 'Electric')}</select>`)}
      ${fld('rule', 'Chassis Number Format', `<select class="select" id="mfRule">${optList(Object.entries(CHASSIS_RULES).map(([k, r]) => [k, r.label]), m ? m.chassisRule || 'vin17' : 'vin17')}</select>`, { span: true })}
      ${fld('image', 'Vehicle Image', `<div class="mf-img"><div class="mf-prev" id="mfPrev"></div><div class="tpl-row"><label class="btn sm" for="mfFile">${ico('upload')}Upload image</label><input type="file" id="mfFile" accept="image/png,image/jpeg,image/webp" hidden /><button type="button" class="btn sm ghost" id="mfClr">Remove</button></div></div>`, { span: true })}
      ${fld('colours', 'Available Colours', `<div class="mf-cols">${DB.colours.map((c) => `<label class="mf-col ${c.active === false ? 'off' : ''}"><input type="checkbox" value="${c.id}" ${sel.has(c.id) ? 'checked' : ''} />${colourChip(c, { title: false })}</label>`).join('')}</div>`, { span: true })}
      ${fld('status', 'Status', `<div class="toggle-row"><label class="opt"><input type="radio" name="mfSt" value="active" ${!m || m.status !== 'inactive' ? 'checked' : ''} /> Active</label><label class="opt"><input type="radio" name="mfSt" value="inactive" ${m && m.status === 'inactive' ? 'checked' : ''} /> Inactive</label></div>`, { span: true, hint: m && Data.modelInUse(m.id) ? 'Linked to vehicles — it can be deactivated for new registrations but not deleted.' : '' })}
      ${fld('remarks', 'Remarks', `<textarea class="text-input" id="mfRem" rows="2" maxlength="300">${esc(m ? m.remarks || '' : '')}</textarea>`, { span: true })}
    </div>`,
    foot: `<button class="btn" data-dclose>Cancel</button><button class="btn primary" id="mfSave">${ico('check')}${m ? 'Save changes' : 'Add model'}</button>`,
    onMount(el, close) {
      const prev = () => { $('#mfPrev', el).innerHTML = image ? `<img src="${esc(image)}" alt="Model image" />` : useCar && LOGO.car ? `<img src="${LOGO.car}" alt="Model image" />` : `<span class="muted">${ico('image')}No image</span>`; icons($('#mfPrev', el)); };
      prev();
      $('#mfFile', el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { image = await readImage(f); useCar = false; prev(); } catch (err) { toast('Image not added', err.message, 'warning'); } };
      $('#mfClr', el).onclick = () => { image = ''; useCar = false; prev(); };
      $('#mfSave', el).onclick = () => {
        const p = { brandId: $('#mfBrand', el).value, model: $('#mfModel', el).value, commercial: $('#mfComm', el).value, code: $('#mfCode', el).value, category: $('#mfCat', el).value, fuel: $('#mfFuel', el).value, chassisRule: $('#mfRule', el).value, image, colours: $$('.mf-cols input:checked', el).map((x) => x.value), status: $('input[name="mfSt"]:checked', el).value, remarks: $('#mfRem', el).value };
        const res = Data.saveModel(p, m ? m.id : null); if (res.errors) { fieldErr(el, res.errors); return; }
        if (m) { m.useCarImage = useCar; Data.save(); }
        close(true); toast(m ? (res.changed ? 'Model updated' : 'No changes') : 'Model added', res.model.name); stRefresh();
      };
    } });
}
const usedModelText = (id) => { const n = DB.vehicles.filter((v) => v.modelId === id).length; return `${n} vehicle${n === 1 ? '' : 's'}`; };
function openVariants(modelId) {
  const m = Data.model(modelId);
  const list = () => DB.variants.filter((x) => x.modelId === modelId);
  openModal({ title: `Variants · ${m.name}`, desc: 'Optional trim levels for this model', icon: 'list-tree', tone: 'green',
    body: `<div id="vrList"></div><div class="colour-add" style="margin-top:12px"><input class="text-input" id="vrName" placeholder="New variant, e.g. Standard Range" maxlength="40" /><button class="btn sm primary" id="vrAdd">${ico('plus')}Add Variant</button></div>`,
    foot: '<button class="btn" data-close>Close</button>',
    onMount(el) {
      const draw = () => { const L = list(); $('#vrList', el).innerHTML = L.length ? L.map((x) => `<div class="st-ext-row ${x.active ? '' : 'off'}"><div><b>${esc(x.name)}</b><small class="muted" style="display:block">${x.id} · ${DB.vehicles.filter((v) => v.variantId === x.id).length} vehicle(s)</small></div>${swi('', x.active, `${x.name} active`, `data-vrsw="${x.id}"`)}</div>`).join('') : '<p class="muted">No variants yet.</p>'; $$('[data-vrsw]', el).forEach((s) => { s.onchange = () => { Data.setVariantActive(s.dataset.vrsw, s.checked); draw(); }; }); };
      draw(); $('#vrAdd', el).onclick = () => { const res = Data.addVariant(modelId, $('#vrName', el).value); if (res.error) { toast('Variant not added', res.error, 'warning'); return; } $('#vrName', el).value = ''; toast('Variant added', res.variant.name); draw(); stRefresh(); };
    } });
}
function openColourForm(id = null) {
  const c = id ? Data.colour(id) : null; const sel = new Set(c ? c.models || [] : DB.models.map((m) => m.id));
  openDrawer({ title: c ? `Edit ${c.name}` : 'Add Colour', sub: c ? `${DB.vehicles.filter((v) => v.colourId === c.id).length} vehicle(s) use this colour` : 'Used for swatches throughout the app', icon: 'palette',
    body: `<div class="form-grid">
      ${fld('name', 'Colour Name', `<input class="text-input" id="cfName" maxlength="40" value="${esc(c ? c.name : '')}" placeholder="e.g. Midnight Blue" />`, { req: true, span: true })}
      ${fld('hex', 'HEX Colour Code', `<div class="cf-hex"><span class="st-dot big" id="cfDot"></span><input type="color" id="cfPick" value="${esc(c ? c.hex : '#3B5BA9')}" aria-label="Colour picker" /><input class="text-input mono" id="cfHex" maxlength="7" value="${esc(c ? c.hex : '#3B5BA9')}" /></div>`, { req: true, span: true, hint: 'A visual representation — not an official paint code.' })}
      ${fld('finish', 'Finish Type', `<select class="select" id="cfFin">${optList(FINISHES, c ? c.finish || 'Solid' : 'Solid')}</select>`)}
      ${fld('status', 'Status', `<div class="toggle-row"><label class="opt"><input type="radio" name="cfSt" value="1" ${!c || c.active !== false ? 'checked' : ''} /> Active</label><label class="opt"><input type="radio" name="cfSt" value="0" ${c && c.active === false ? 'checked' : ''} /> Inactive</label></div>`)}
      ${fld('models', 'Applicable Vehicle Models', `<div class="mf-cols">${DB.models.map((m) => `<label class="mf-col"><input type="checkbox" value="${m.id}" ${sel.has(m.id) ? 'checked' : ''} /><span>${esc(m.name)}</span></label>`).join('')}</div>`, { span: true })}
    </div>${c && DB.vehicles.some((v) => v.colourId === c.id) ? `<div class="alert-box info" style="margin-top:12px">${ico('info')}<div>This colour is linked to vehicles, so it can be edited or deactivated but not deleted. Changes update every swatch immediately.</div></div>` : ''}`,
    foot: `<button class="btn" data-dclose>Cancel</button><button class="btn primary" id="cfSave">${ico('check')}${c ? 'Save colour' : 'Add colour'}</button>`,
    onMount(el, close) {
      const dot = () => { const h = $('#cfHex', el).value; if (/^#[0-9a-f]{6}$/i.test(h)) { $('#cfDot', el).style.background = `linear-gradient(135deg, ${shade(h.toUpperCase(), 0.35)}, ${shade(h.toUpperCase(), -0.18)})`; $('#cfDot', el).classList.toggle('is-light', isLightHex(h)); } };
      $('#cfPick', el).oninput = (e) => { $('#cfHex', el).value = e.target.value.toUpperCase(); dot(); };
      $('#cfHex', el).oninput = (e) => { if (/^#[0-9a-f]{6}$/i.test(e.target.value)) $('#cfPick', el).value = e.target.value; dot(); }; dot();
      $('#cfSave', el).onclick = () => { const res = Data.saveColour({ name: $('#cfName', el).value, hex: $('#cfHex', el).value, finish: $('#cfFin', el).value, active: $('input[name="cfSt"]:checked', el).value === '1', models: $$('.mf-cols input:checked', el).map((x) => x.value) }, c ? c.id : null); if (res.error) { fieldErr(el, { [/HEX/.test(res.error) ? 'hex' : 'name']: res.error }); return; } close(true); toast(c ? 'Colour saved' : 'Colour added', `${res.colour.name} · swatches updated everywhere`); stRefresh(); };
    } });
}

/* ---------- 5. User management ---------- */
function stUsers(el) {
  if (SERVER) Sync.loadCreds().then((changed) => { if (changed && state.route === 'admin-settings' && $('#usTable')) stRefresh(); });
  const views = DB.users.map((u) => Data.userView(u));
  const k = { total: views.length, active: views.filter((x) => x.status === 'active').length, admin: views.filter((x) => x.role === 'admin').length, rm: views.filter((x) => x.role === 'rm').length };
  el.innerHTML = `<div class="kpi-grid k6">
      ${kpi({ label: 'Total Users', value: k.total, icon: 'users', color: '#14B8A6', grad: 'var(--grad-northern)' })}
      ${kpi({ label: 'Active Users', value: k.active, icon: 'user-check', color: '#10B981' })}
      ${kpi({ label: 'Inactive Users', value: k.total - k.active, icon: 'user-x', color: '#94A3B8' })}
      ${kpi({ label: 'Admin Users', value: k.admin, icon: 'shield-check', color: '#F0440A', grad: 'var(--grad-sunset)' })}
      ${kpi({ label: 'Regional Managers', value: k.rm, icon: 'user-round', color: '#6366F1' })}
      ${kpi({ label: 'Pending Password Requests', value: pendingPw(), icon: 'key-round', color: '#F59E0B', glow: pendingPw() > 0 })}
    </div>
    <section class="card"><div class="card-head"><div><h3>Users</h3><p>Exactly two roles: Admin and Regional Manager. RM accounts are linked to their RM Management profiles.</p></div><button class="btn primary" id="usNew">${ico('user-plus')}Create New User</button></div><div id="usTable"></div></section>`;
  DataTable('usTable', { columns: [
    { key: 'av', label: '', sortable: false, render: (x) => avatarHTML({ name: x.name, role: x.role, rmId: x.rmId, photo: x.photo }, 'sm') },
    { key: 'id', label: 'User ID', value: (x) => x.id, render: (x) => `<span class="mono">${esc(x.id)}</span>` },
    { key: 'n', label: 'Full Name', value: (x) => x.name || '', render: (x) => `<b>${esc(x.name || '—')}</b>` },
    { key: 'un', label: 'Username', value: (x) => x.username, render: (x) => `<span class="mono">${esc(x.username)}</span>` },
    { key: 'em', label: 'Email Address', value: (x) => x.email, render: (x) => (x.email ? esc(x.email) : '<span class="muted">Not set</span>') },
    { key: 'r', label: 'User Role', value: (x) => x.role, render: (x) => `<span class="role-badge ${x.role}">${x.role === 'admin' ? 'ADMIN' : 'REGIONAL MANAGER'}</span>` },
    { key: 'd', label: 'Assigned Dealers', value: (x) => (x.role === 'rm' ? x.dealers.length : -1), render: (x) => (x.role === 'rm' ? `<b class="num">${x.dealers.length}</b>` : '<span class="muted">All</span>') },
    { key: 'v', label: 'Allocated Vehicles', value: (x) => (x.role === 'rm' ? x.vehicles.length : -1), render: (x) => (x.role === 'rm' ? `<b class="num">${x.vehicles.length}</b>` : '<span class="muted">All</span>') },
    { key: 's', label: 'Account Status', value: (x) => x.status, render: (x) => (x.status === 'active' ? badge('b-verified', 'Active') : badge('b-mismatch', 'Inactive')) },
    { key: 'l', label: 'Login Access', value: (x) => (x.login ? 1 : 0), render: (x) => (x.login ? badge('b-transferred', 'Enabled', true) : badge('b-neutral', 'Disabled', true)) },
    ...(SERVER ? [{ key: 'pw', label: 'Password', value: (x) => { const c = (Sync.creds() || new Map()).get(x.id); return !c ? 0 : c.locked ? 1 : c.mustChange ? 2 : 3; }, render: (x) => pwStatusCell(x.id) }] : []),
    { key: 'll', label: 'Last Login', value: (x) => x.lastLogin || '', render: (x) => (x.lastLogin ? `<span class="nowrap">${fullStamp(x.lastLogin)}</span>` : '<span class="muted">Never</span>') },
    { key: 'cr', label: 'Account Created', value: (x) => x.created || '', render: (x) => (x.created ? dmy(isoOfTs(x.created)) : '—') },
    { key: 'a', label: 'Actions', sortable: false, render: (x) => `<button class="icon-btn sm" data-usm="${esc(x.id)}" aria-label="Actions for ${esc(x.name)}">${ico('ellipsis')}</button>` },
  ], rows: views, pageSize: 10, defaultSort: 'id', searchPlaceholder: 'Search name, username, email…', columnsKey: 'bdcc.usCols.v1', striped: true, onRowClick: (x) => openUserView(x.id) });
  $('#usNew', el).onclick = () => openCreateUser();
  el.addEventListener('click', (e) => { const b = e.target.closest('[data-usm]'); if (!b) return; e.stopPropagation(); userMenu(b, b.dataset.usm); });
}
function userMenu(anchor, uid) {
  const x = Data.userView(Data.user(uid)); const rm = x.role === 'rm';
  openMenu(anchor, [
    { html: `${ico('eye')}View user`, run: () => openUserView(uid) },
    { html: `${ico('pencil')}Edit user`, run: () => (rm ? openRmForm(x.rmId) : openAdminUserForm(uid)) },
    ...(rm ? [{ html: `${ico('store')}Manage assigned dealers`, run: () => openManageDealers(x.rmId) }, { html: `${ico('monitor')}Preview RM dashboard`, run: () => enterPreview(x.rmId) }] : []),
    ...(SERVER ? serverPwMenuItems(uid) : [{ html: `${ico('key-round')}Reset password`, run: () => adminResetPassword(uid) }]),
    { sep: true },
    { html: `${ico(x.login ? 'lock' : 'lock-open')}${x.login ? 'Disable login' : 'Enable login'}`, run: async () => {
      const r = await confirmRemarks({ title: x.login ? 'Disable login access?' : 'Enable login access?', message: `${esc(x.name)} (${esc(x.username)}) ${x.login ? 'will not be able to sign in. Records are kept.' : 'will be able to sign in again.'}`, confirmText: x.login ? 'Disable login' : 'Enable login', tone: x.login ? 'danger' : 'primary', icon: 'lock' }); if (r === null) return;
      if (rm) Data.setLogin(x.rmId, !x.login, r); else { const res = Data.setAdminFlag(uid, 'loginEnabled', !x.login); if (res.error) { toast('Not changed', res.error, 'warning'); return; } }
      toast(x.login ? 'Login disabled' : 'Login enabled', x.name); stRefresh(); } },
    { html: `${ico(x.status === 'active' ? 'user-x' : 'user-check')}${x.status === 'active' ? 'Deactivate account' : 'Activate account'}`, danger: x.status === 'active', run: async () => {
      const off = x.status === 'active'; const r = await confirmRemarks({ title: off ? 'Deactivate account?' : 'Activate account?', message: `${esc(x.name)} ${off ? 'will be blocked from signing in. All history is kept.' : 'will be active again.'}`, warn: off && rm && x.dealers.length ? `${x.dealers.length} dealer(s) stay assigned and will be flagged for reassignment.` : '', confirmText: off ? 'Deactivate' : 'Activate', tone: off ? 'danger' : 'primary', icon: 'user-x' }); if (r === null) return;
      if (rm) Data.setStatus(x.rmId, off ? 'inactive' : 'active', r); else { const res = Data.setAdminFlag(uid, 'status', off ? 'inactive' : 'active'); if (res.error) { toast('Not changed', res.error, 'warning'); return; } }
      toast(off ? 'Account deactivated' : 'Account activated', x.name); stRefresh(); } },
  ]);
}
function openUserView(uid) {
  const x = Data.userView(Data.user(uid)); if (x.role === 'rm') { openRmProfile(x.rmId); return; }
  const acts = DB.activity.filter((a) => a.byId === uid || a.by === x.name).slice(0, 12);
  openModal({ title: x.name, desc: `${esc(x.id)} · Admin`, icon: 'shield-check', tone: 'orange', wide: true,
    body: `<div class="tabs" role="tablist"><button class="on" data-uv="p">Personal Information</button><button data-uv="a">Account Information</button><button data-uv="h">Account Activity</button></div>
      <div data-uvp="p"><dl class="kv lm-kv"><dt>Full name</dt><dd>${esc(x.name)}</dd><dt>Employee / EPF</dt><dd>${esc(x.empNo || '—')}</dd><dt>Designation</dt><dd>${esc(x.designation)}</dd><dt>Mobile</dt><dd>${esc(x.mobile || '—')}</dd><dt>Email</dt><dd>${esc(x.email || 'Not set')}</dd></dl></div>
      <div data-uvp="a" hidden><dl class="kv lm-kv"><dt>User ID</dt><dd class="mono">${esc(x.id)}</dd><dt>Username</dt><dd class="mono">${esc(x.username)}</dd><dt>Role</dt><dd>Admin — full access to all dealers and vehicles</dd><dt>Status</dt><dd>${x.status === 'active' ? 'Active' : 'Inactive'}</dd><dt>Login access</dt><dd>${x.login ? 'Enabled' : 'Disabled'}</dd><dt>Last login</dt><dd>${x.lastLogin ? fullStamp(x.lastLogin) : 'Never'}</dd><dt>Created</dt><dd>${x.created ? fullStamp(x.created) : '—'}</dd></dl></div>
      <div data-uvp="h" hidden>${acts.length ? acts.map((a) => `<div class="mv-row"><b>${esc(a.action)}</b> · ${esc(a.next || '')} <small class="muted">${fullStamp(a.ts)}</small></div>`).join('') : '<p class="muted">No recorded activity.</p>'}</div>`,
    foot: `<button class="btn" data-close>Close</button><button class="btn primary" id="uvEdit">${ico('pencil')}Edit user</button>`,
    onMount(el, close) { $$('[data-uv]', el).forEach((b) => { b.onclick = () => { $$('[data-uv]', el).forEach((y) => y.classList.toggle('on', y === b)); $$('[data-uvp]', el).forEach((p) => { p.hidden = p.dataset.uvp !== b.dataset.uv; }); }; }); $('#uvEdit', el).onclick = () => { close(); openAdminUserForm(uid); }; } });
}
function openAdminUserForm(uid) {
  const u = Data.user(uid); let photo = u.photo || '';
  openDrawer({ title: `Edit ${u.name}`, sub: `${u.id} · Admin`, icon: 'shield-check',
    body: `<div class="form-grid">
      ${fld('name', 'Full Name', `<input class="text-input" id="afName" value="${esc(u.name)}" />`, { req: true, span: true })}
      ${fld('empNo', 'Employee Number / EPF', `<input class="text-input" id="afEmp" value="${esc(u.empNo || '')}" />`)}${fld('designation', 'Designation', `<input class="text-input" id="afDes" value="${esc(u.designation || '')}" />`)}
      ${fld('mobile', 'Mobile Number', `<input class="text-input" id="afMob" value="${esc(u.mobile || '')}" />`)}${fld('email', 'Official Email Address', `<input class="text-input" type="email" id="afEmail" value="${esc(u.email || '')}" />`)}
      ${fld('username', 'Username', `<input class="text-input mono" id="afUser" value="${esc(u.username)}" />`, { req: true })}
      ${fld('status', 'Account Status', `<select class="select" id="afSt">${optList([['active', 'Active'], ['inactive', 'Inactive']], u.status || 'active')}</select>`)}
      ${fld('login', 'Login Access', `<select class="select" id="afLog">${optList([['1', 'Enabled'], ['0', 'Disabled']], u.loginEnabled === false ? '0' : '1')}</select>`)}
      ${fld('remarks', 'Remarks', `<textarea class="text-input" id="afRem" rows="2">${esc(u.remarks || '')}</textarea>`, { span: true })}
    </div>`,
    foot: `<button class="btn" data-dclose>Cancel</button><button class="btn primary" id="afSave">${ico('check')}Save changes</button>`,
    onMount(el, close) { $('#afSave', el).onclick = () => { const res = Data.updateAdminUser(uid, { name: $('#afName', el).value, empNo: $('#afEmp', el).value, designation: $('#afDes', el).value, mobile: $('#afMob', el).value, email: $('#afEmail', el).value.trim(), username: $('#afUser', el).value.trim(), status: $('#afSt', el).value, loginEnabled: $('#afLog', el).value === '1', remarks: $('#afRem', el).value, photo }); if (res.errors) { fieldErr(el, res.errors); return; } close(true); toast(res.changed ? 'User updated' : 'No changes', res.user.name); if (state.user.id === uid) { state.user = { ...state.user, name: res.user.name, username: res.user.username }; renderShell(); router(); } else stRefresh(); }; } });
}
async function adminResetPassword(uid) {
  const x = Data.userView(Data.user(uid));
  if (!(await confirmDialog({ title: 'Reset User Password', message: `This action will initiate a secure password reset for <b>${esc(x.name)}</b> (${esc(x.username)}). The user's existing password will not be displayed.`, confirmText: 'Initiate Password Reset', icon: 'key-round' }))) return;
  const r = Data.requestPasswordReset(x.username, 'Admin');
  if (!r) { toast('Reset already in progress', 'This user already has an open password request.', 'info'); return; }
  toast('Password reset initiated', `${r.id} · the secure reset link is issued by the sign-in service once it is connected.`, 'info', 4200); stRefresh();
}

/* Dealer picker used by Create User and Manage Assigned Dealers */
function dealerPicker(root, { selected, forRmId = null, onChange }) {
  const st = { q: '', prov: 'all', dist: 'all', city: 'all', rm: 'all', unassigned: false };
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  const all = DB.dealers.filter((d) => d.active).sort((a, b) => a.name.localeCompare(b.name));
  const isUnassigned = (d) => !d.rmId || (Data.rm(d.rmId) || {}).status !== 'active';
  root.innerHTML = `<div class="dp-filters"><label class="lm-find sm">${ico('search')}<input type="search" data-dpq placeholder="Search dealers…" /></label>
      <select class="select" data-dpf="prov">${opt('all', 'All provinces', 'all')}${[...new Set(all.map((d) => d.province))].filter(Boolean).sort().map((p) => opt(p, p, '')).join('')}</select>
      <select class="select" data-dpf="dist">${opt('all', 'All districts', 'all')}${[...new Set(all.map((d) => d.district))].filter(Boolean).sort().map((p) => opt(p, p, '')).join('')}</select>
      <select class="select" data-dpf="city">${opt('all', 'All cities', 'all')}${[...new Set(all.map((d) => d.town))].filter(Boolean).sort().map((p) => opt(p, p, '')).join('')}</select>
      <select class="select" data-dpf="rm">${opt('all', 'Any current RM', 'all')}${DB.rms.map((r) => opt(r.id, r.name, '')).join('')}</select>
      <label class="check"><input type="checkbox" data-dpun /> Unassigned only</label></div>
    <div class="dp-bar"><label class="check"><input type="checkbox" data-dpall /> Select all filtered</label><span class="dp-sum"></span></div>
    <div class="table-scroll dp-scroll"><table class="dt compact"><thead><tr><th></th><th>Dealer Name</th><th>City</th><th>District</th><th>Current RM</th><th>Allocated Vehicles</th></tr></thead><tbody></tbody></table></div>`;
  const filtered = () => all.filter((d) => (!st.q || `${d.name} ${d.town} ${d.district} ${d.id}`.toLowerCase().includes(st.q)) && (st.prov === 'all' || d.province === st.prov) && (st.dist === 'all' || d.district === st.dist) && (st.city === 'all' || d.town === st.city) && (st.rm === 'all' || d.rmId === st.rm) && (!st.unassigned || isUnassigned(d)));
  const draw = () => {
    const rows = filtered();
    $('tbody', root).innerHTML = rows.length ? rows.map((d) => { const rm = Data.rm(d.rmId); const other = rm && rm.id !== forRmId && rm.status === 'active'; return `<tr class="${selected.has(d.id) ? 'sel' : ''}"><td><input type="checkbox" value="${esc(d.id)}" ${selected.has(d.id) ? 'checked' : ''} aria-label="Select ${esc(d.name)}" /></td><td><div class="cell-main"><b>${esc(d.name)}</b><small>${esc(d.id)}</small></div></td><td>${esc(d.town)}</td><td>${esc(d.district)}</td><td>${rm ? `${esc(rm.name)}${rm.status !== 'active' ? ' <span class="badge b-neutral plain">inactive</span>' : ''}${other && selected.has(d.id) ? ' <span class="badge b-pending plain">reassign</span>' : ''}` : '<span class="muted">Unassigned</span>'}</td><td class="num">${Data.vehiclesOf([d.id]).length}</td></tr>`; }).join('') : `<tr><td colspan="6">${emptyState('search-x', 'No dealers match', 'Try another filter.')}</td></tr>`;
    const sel = DB.dealers.filter((d) => selected.has(d.id));
    $('.dp-sum', root).innerHTML = `<b>Selected Dealers: ${sel.length}</b> · Allocated Vehicles: ${Data.vehiclesOf(sel.map((d) => d.id)).length} · Districts Covered: ${new Set(sel.map((d) => d.district)).size}`;
    $('[data-dpall]', root).checked = rows.length && rows.every((d) => selected.has(d.id));
    icons(root); if (onChange) onChange();
  };
  root.addEventListener('input', (e) => { if (e.target.matches('[data-dpq]')) { st.q = e.target.value.trim().toLowerCase(); draw(); } });
  root.addEventListener('change', (e) => {
    const t = e.target;
    if (t.matches('[data-dpf]')) { st[t.dataset.dpf] = t.value; draw(); return; }
    if (t.matches('[data-dpun]')) { st.unassigned = t.checked; draw(); return; }
    if (t.matches('[data-dpall]')) { filtered().forEach((d) => (t.checked ? selected.add(d.id) : selected.delete(d.id))); draw(); return; }
    if (t.matches('tbody input[type=checkbox]')) { if (t.checked) selected.add(t.value); else selected.delete(t.value); draw(); }
  });
  draw();
  return { conflicts: () => DB.dealers.filter((d) => selected.has(d.id)).filter((d) => { const rm = Data.rm(d.rmId); return rm && rm.id !== forRmId && rm.status === 'active'; }) };
}
function openCreateUser() {
  const S = { step: 1, role: 'rm', rmMode: 'new', existingRm: '', photo: '', sel: new Set(), eff: todayISO(), reason: '', confirmReassign: false, confirmAdmin: false, activation: 'invite' };
  const steps = ['Personal Information', 'Account Information', 'Assign Dealers', 'Review Details'];
  const noAccountRms = DB.rms.filter((r) => !Data.userOfRm(r.id));
  let picker = null;
  openDrawer({ title: 'Create New User', sub: 'Admin or Regional Manager', icon: 'user-plus',
    body: `<ol class="wz-steps">${steps.map((s, i) => `<li data-wz="${i + 1}"><span>${i + 1}</span>${esc(s)}</li>`).join('')}</ol>
      <div data-wzp="1"><div class="form-grid">
        ${fld('uid', 'User ID', `<input class="text-input mono" id="cuUid" readonly />`, { hint: 'Generated automatically' })}
        ${fld('name', 'Full Name', `<input class="text-input" id="cuName" maxlength="80" autocomplete="off" />`, { req: true })}
        ${fld('empNo', 'Employee Number / EPF', `<input class="text-input" id="cuEmp" maxlength="20" placeholder="Optional" />`)}
        ${fld('designation', 'Designation', `<input class="text-input" id="cuDes" maxlength="60" placeholder="Optional" />`)}
        ${fld('mobile', 'Mobile Number', `<input class="text-input" id="cuMob" inputmode="tel" placeholder="Optional · e.g. 077 123 4567" />`)}
        ${fld('email', 'Official Email Address', `<input class="text-input" type="email" id="cuEmail" placeholder="name@company.lk" />`, { hint: 'Required for email-based access (secure invitation).' })}
        ${fld('photo', 'Profile Photograph', `<div class="tpl-row"><span id="cuAv" class="avatar sm">?</span><label class="btn sm" for="cuPhoto">${ico('upload')}Upload photo</label><input type="file" id="cuPhoto" accept="image/png,image/jpeg,image/webp" hidden /></div>`, { span: true })}
      </div></div>
      <div data-wzp="2" hidden><div class="form-grid">
        ${fld('role', 'User Role', `<div class="toggle-row"><label class="opt"><input type="radio" name="cuRole" value="rm" checked /><span><b>Regional Manager</b><small class="muted" style="display:block">Sees only assigned dealers</small></span></label><label class="opt"><input type="radio" name="cuRole" value="admin" /><span><b>Admin</b><small class="muted" style="display:block">Full access to everything</small></span></label></div>`, { span: true })}
        <div class="span-2" id="cuRmMode">${noAccountRms.length ? `<div class="control"><label>Regional Manager profile</label><div class="toggle-row"><label class="opt"><input type="radio" name="cuRmMode" value="new" checked /> New RM profile</label><label class="opt"><input type="radio" name="cuRmMode" value="existing" /> Existing RM profile</label></div><select class="select" id="cuExRm" style="margin-top:8px" hidden>${optList(noAccountRms.map((r) => [r.id, `${r.name} (${r.id})`]), '')}</select></div>` : `<p class="hint">${ico('info', 'style="width:13px;height:13px;vertical-align:-2px"')} A new RM profile will be created and linked to this account in RM Management. (Every existing RM profile already has an account.)</p>`}</div>
        ${fld('username', 'Username', `<input class="text-input mono" id="cuUser" maxlength="30" autocomplete="off" />`, { req: true, hint: '3–30 lowercase letters, numbers, dots, hyphens or underscores' })}
        ${fld('status', 'Account Status', `<select class="select" id="cuSt">${optList([['active', 'Active'], ['inactive', 'Inactive']], 'active')}</select>`)}
        ${fld('login', 'Login Access', `<select class="select" id="cuLog">${optList([['1', 'Enabled'], ['0', 'Disabled']], '1')}</select>`)}
        ${fld('activation', 'Account Activation Method', `<select class="select" id="cuAct">${optList([['invite', 'Secure email invitation'], ['setup', 'Administrator-assisted password setup']], 'invite')}</select>`, { hint: 'The invitation or password setup is issued by the secure sign-in service when it is connected. No password is created or stored here.' })}
        ${fld('remarks', 'Remarks', `<textarea class="text-input" id="cuRem" rows="2" maxlength="300" placeholder="Optional"></textarea>`, { span: true })}
      </div></div>
      <div data-wzp="3" hidden></div>
      <div data-wzp="4" hidden></div>`,
    foot: `<button class="btn" data-dclose>Cancel</button><span style="flex:1"></span><button class="btn" id="cuBack" hidden>${ico('chevron-left')}Back</button><button class="btn primary" id="cuNext">Next${ico('chevron-right')}</button>`,
    onMount(el, close) {
      const v = (id) => ($(`#${id}`, el) || {}).value || '';
      const nextUid = () => (S.role === 'admin' ? `U-ADM-${pad((DB.meta.seq.admin || 1) + 1, 3)}` : S.rmMode === 'existing' && S.existingRm ? `U-${S.existingRm}` : `U-${rmIdOf(DB.meta.seq.rm + 1)}`);
      const sugg = () => { const n = v('cuName').trim().toLowerCase().split(/\s+/)[0] || ''; if (!n || v('cuUser')) return; let base = `${S.role === 'admin' ? 'admin' : 'rm'}.${n.replace(/[^a-z0-9]/g, '')}`; let un = base; let i = 2; while (!Data.usernameFree(un)) un = `${base}${i++}`; $('#cuUser', el).value = un; };
      $('#cuUid', el).value = nextUid();
      $('#cuName', el).addEventListener('blur', sugg);
      $('#cuName', el).addEventListener('input', () => { $('#cuAv', el).textContent = initials(v('cuName') || '?'); });
      $('#cuPhoto', el).onchange = async (e) => { const f = e.target.files[0]; if (!f) return; try { S.photo = await readPhoto(f); $('#cuAv', el).innerHTML = `<img src="${S.photo}" alt="" />`; } catch (err) { toast('Photo not added', err.message, 'warning'); } };
      $$('input[name="cuRole"]', el).forEach((r) => { r.onchange = () => { S.role = r.value; $('#cuRmMode', el).hidden = S.role !== 'rm'; $('#cuUid', el).value = nextUid(); }; });
      $$('input[name="cuRmMode"]', el).forEach((r) => { r.onchange = () => { S.rmMode = r.value; $('#cuExRm', el).hidden = r.value !== 'existing'; S.existingRm = r.value === 'existing' ? $('#cuExRm', el).value : ''; $('#cuUid', el).value = nextUid(); }; });
      if ($('#cuExRm', el)) $('#cuExRm', el).onchange = (e) => { S.existingRm = e.target.value; $('#cuUid', el).value = nextUid(); };
      const p1 = () => { const e = {}; if (v('cuName').trim().length < 3) e.name = 'Full name is required (at least 3 characters).'; if (v('cuEmail') && !EMAIL_RE.test(v('cuEmail').trim())) e.email = 'Enter a valid email address.'; if (v('cuMob') && !normMobile(v('cuMob'))) e.mobile = 'Enter a valid Sri Lankan mobile number or leave blank.'; const em = v('cuEmail').trim().toLowerCase(); if (em && (DB.users.some((u) => (u.email || '').toLowerCase() === em) || DB.rms.some((r) => (r.email || '').toLowerCase() === em && r.id !== S.existingRm))) e.email = 'This email address is already in use.'; if (v('cuEmp') && DB.rms.some((r) => (r.empNo || '').toLowerCase() === v('cuEmp').trim().toLowerCase() && r.id !== S.existingRm)) e.empNo = 'This employee number is already registered.'; return e; };
      const p2 = () => { const e = {}; S.activation = v('cuAct'); const un = v('cuUser').trim().toLowerCase(); if (!USERNAME_RE.test(un)) e.username = 'Use 3–30 lowercase letters, numbers, dots, hyphens or underscores.'; else if (!Data.usernameFree(un)) e.username = `Username “${un}” is already taken.`; if (S.activation === 'invite' && !v('cuEmail').trim()) e.activation = 'A secure email invitation needs an official email address (step 1).'; if (S.role === 'rm' && S.rmMode === 'existing' && !S.existingRm) e.role = 'Choose the existing RM profile.'; return e; };
      const conflictsHTML = () => { const cs = picker ? picker.conflicts() : []; return cs.length ? `<div class="alert-box warn dp-conf">${ico('triangle-exclamation-point')}<div><b>Dealer Already Assigned</b><ul>${cs.map((d) => `<li>${esc(d.name)} is currently assigned to <b>${esc(Data.rm(d.rmId).name)}</b>.</li>`).join('')}</ul><p>Would you like to reassign ${cs.length === 1 ? 'this dealer' : 'these dealers'} to the new Regional Manager? History, leads, verifications and vehicles stay as they are.</p>
        <div class="form-grid"><div class="control" data-field="eff"><label>Effective reassignment date</label><input class="text-input" type="date" id="cuEff" value="${esc(S.eff)}" max="${todayISO()}" /><div class="field-err"></div></div><div class="control" data-field="reason"><label>Reason for reassignment</label><input class="text-input" id="cuWhy" value="${esc(S.reason)}" maxlength="160" placeholder="e.g. territory realignment" /><div class="field-err"></div></div></div>
        <label class="check" data-field="confirm"><input type="checkbox" id="cuConf" ${S.confirmReassign ? 'checked' : ''} /> I confirm the reassignment of ${cs.length} dealer${cs.length === 1 ? '' : 's'}.</label></div></div>` : ''; };
      const p3 = () => {
        const P = $('[data-wzp="3"]', el);
        if (S.role === 'admin') { P.innerHTML = `<div class="alert-box warn big">${ico('shield-exclamation-point')}<div><b>Full administrative access</b><p>This user will be able to see and change all dealers, vehicles, Regional Managers, settings and user accounts. Dealer assignment does not apply to Admins.</p><label class="check" data-field="adminconf"><input type="checkbox" id="cuAdm" ${S.confirmAdmin ? 'checked' : ''} /> I confirm this person should receive full Admin access.</label><div class="field-err"></div></div></div>`; icons(P); $('#cuAdm', P).onchange = (e) => { S.confirmAdmin = e.target.checked; }; return; }
        P.innerHTML = `<h4 class="st-h4" style="margin-top:0">Assign Dealers to This Regional Manager</h4><div id="cuPick"></div><div id="cuConfBox"></div><div id="cuEmpty"></div>`;
        picker = dealerPicker($('#cuPick', P), { selected: S.sel, forRmId: S.existingRm || null, onChange: () => { $('#cuConfBox', P).innerHTML = conflictsHTML(); $('#cuEmpty', P).innerHTML = S.sel.size ? '' : `<div class="alert-box info">${ico('info')}<div>You can create this RM without dealers. Their dashboard will be empty until dealers are assigned.</div></div>`; icons(P); const e = $('#cuEff', P); if (e) { e.onchange = () => { S.eff = e.value; }; $('#cuWhy', P).oninput = (x) => { S.reason = x.target.value; }; $('#cuConf', P).onchange = (x) => { S.confirmReassign = x.target.checked; }; } } });
      };
      const v3 = () => { const e = {}; if (S.role === 'admin') { if (!S.confirmAdmin) e.adminconf = 'Please confirm full Admin access.'; return e; } const cs = picker ? picker.conflicts() : []; if (cs.length) { if (!S.eff) e.eff = 'Choose the effective date.'; else if (S.eff > todayISO()) e.eff = 'The date cannot be in the future.'; if ((S.reason || '').trim().length < 3) e.reason = 'Enter a reason.'; if (!S.confirmReassign) e.confirm = 'Please confirm the reassignment.'; } return e; };
      const p4 = () => {
        const sel = DB.dealers.filter((d) => S.sel.has(d.id)); const cs = picker ? picker.conflicts() : [];
        $('[data-wzp="4"]', el).innerHTML = `<div class="wz-review"><h4>New User Summary</h4><dl class="kv"><dt>Name</dt><dd>${esc(v('cuName'))}</dd><dt>Role</dt><dd>${S.role === 'admin' ? 'Admin' : 'Regional Manager'}${S.role === 'rm' && S.rmMode === 'existing' ? ` · existing profile ${esc(S.existingRm)}` : ''}</dd><dt>User ID</dt><dd class="mono">${esc(nextUid())}</dd><dt>Username</dt><dd class="mono">${esc(v('cuUser'))}</dd><dt>Email</dt><dd>${esc(v('cuEmail') || 'Not set')}</dd>
          ${S.role === 'rm' ? `<dt>Assigned Dealers</dt><dd>${sel.length}${sel.length ? ` — ${sel.map((d) => esc(d.name)).join(', ')}` : ' (empty dashboard until assigned)'}</dd><dt>Allocated Vehicles</dt><dd>${Data.vehiclesOf(sel.map((d) => d.id)).length}</dd>${cs.length ? `<dt>Reassignments</dt><dd>${cs.length} dealer(s) from ${[...new Set(cs.map((d) => Data.rm(d.rmId).name))].map(esc).join(', ')} · effective ${dmy(S.eff)}</dd>` : ''}` : '<dt>Access</dt><dd>All dealers, vehicles and settings</dd>'}
          <dt>Account Status</dt><dd>${v('cuSt') === 'active' ? 'Active' : 'Inactive'} · login ${v('cuLog') === '1' ? 'enabled' : 'disabled'}</dd><dt>Activation</dt><dd>${S.activation === 'invite' ? 'Secure email invitation' : 'Administrator-assisted password setup'}</dd></dl></div>`;
      };
      const show = () => {
        $$('[data-wzp]', el).forEach((p) => { p.hidden = +p.dataset.wzp !== S.step; });
        $$('[data-wz]', el).forEach((li) => { const n = +li.dataset.wz; li.className = n < S.step ? 'done' : n === S.step ? 'now' : ''; if (n === 3) li.lastChild.textContent = S.role === 'admin' ? 'Admin Access' : 'Assign Dealers'; });
        $('#cuBack', el).hidden = S.step === 1; $('#cuNext', el).innerHTML = S.step === 4 ? `${ico('check')}Create User` : `Next${ico('chevron-right')}`; icons(el);
        $('.drawer-body', el).scrollTop = 0;
      };
      $('#cuBack', el).onclick = () => { S.step -= 1; show(); };
      $('#cuNext', el).onclick = () => {
        if (S.step === 1) { if (fieldErr(el, p1())) return; S.step = 2; return show(); }
        if (S.step === 2) { if (fieldErr(el, p2())) return; S.step = 3; p3(); return show(); }
        if (S.step === 3) { if (fieldErr(el, v3())) return; S.step = 4; p4(); return show(); }
        // create
        const base = { name: v('cuName'), empNo: v('cuEmp'), designation: v('cuDes'), mobile: v('cuMob'), email: v('cuEmail').trim(), username: v('cuUser').trim().toLowerCase(), status: v('cuSt'), loginEnabled: v('cuLog') === '1', remarks: v('cuRem'), photo: S.photo, activation: S.activation };
        let msg = ''; let newUid = null;
        if (S.role === 'admin') { const res = Data.createAdminUser(base); if (res.user) newUid = res.user.id; if (res.errors) { S.step = Object.keys(res.errors).some((k) => ['name', 'email'].includes(k)) ? 1 : 2; show(); fieldErr(el, res.errors); return; } msg = `${res.user.name} · Admin · ${res.user.id}`; }
        else {
          let rmId;
          if (S.rmMode === 'existing' && S.existingRm) {
            rmId = S.existingRm; const r = Data.rm(rmId); DB.users.push({ id: `U-${rmId}`, type: 'rm', rmId, username: base.username, loginEnabled: base.loginEnabled, lastLogin: null, createdAt: new Date().toISOString(), activation: S.activation });
            if (base.email && !r.email) r.email = base.email.toLowerCase(); if (base.photo && !r.photo) r.photo = base.photo; if (base.status === 'inactive') Data.setStatus(rmId, 'inactive', 'Set when the account was created', true);
            Data.log({ action: 'User account created', rmId, next: `${r.name} · Regional Manager · ${base.username}`, remarks: 'Linked to existing RM profile' });
          } else {
            const res = Data.createRM({ ...base, designation: base.designation || 'Regional Manager' }, { remarks: base.remarks, relaxed: true });
            if (res.errors) { S.step = Object.keys(res.errors).some((k) => ['name', 'email', 'empNo', 'mobile'].includes(k)) ? 1 : 2; show(); fieldErr(el, res.errors); return; }
            rmId = res.rm.id; const u = Data.userOfRm(rmId); u.createdAt = new Date().toISOString(); u.activation = S.activation;
            Data.log({ action: 'User account created', rmId, next: `${res.rm.name} · Regional Manager · ${base.username}`, remarks: `Activation: ${S.activation === 'invite' ? 'secure email invitation' : 'administrator-assisted password setup'}` });
          }
          const ids = [...S.sel]; const cs = picker ? picker.conflicts().map((d) => d.id) : [];
          const eff = cs.length ? S.eff : todayISO();
          const n = ids.length ? Data.reassignDealers(ids, rmId, eff, cs.length ? S.reason.trim() : 'Assigned when the user account was created', true) : 0;
          Data.notify('new_user', Data.rmRecipient(rmId), { rm_name: Data.rm(rmId).name }); newUid = (Data.userOfRm(rmId) || {}).id;
          Data.save(); msg = `${Data.rm(rmId).name} · ${rmId}${n ? ` · ${n} dealer${n === 1 ? '' : 's'} assigned` : ' · no dealers yet'}`;
        }
        close(true); toast('User created', msg); stRefresh();
        if (SERVER && newUid) { Sync.flush().then(() => afterUserCreated(newUid)); }
      };
      show();
    } });
}
function openManageDealers(rmId) {
  const rm = Data.rm(rmId); const cur = new Set(Data.dealersOfRm(rmId).map((d) => d.id)); const sel = new Set(cur); let picker;
  openModal({ title: `Assigned dealers · ${rm.name}`, desc: `${rm.id} · changes are effective-dated and keep all history`, icon: 'store', tone: 'green', wide: true,
    body: `<div id="mdPick"></div><div id="mdPlan"></div>`,
    foot: `<button class="btn" data-close>Cancel</button><button class="btn primary" id="mdApply">${ico('check')}Apply changes</button>`,
    onMount(el, close) {
      const plan = () => {
        const add = [...sel].filter((x) => !cur.has(x)); const rem = [...cur].filter((x) => !sel.has(x)); const cs = picker ? picker.conflicts() : [];
        $('#mdPlan', el).innerHTML = add.length || rem.length ? `<div class="alert-box ${cs.length || rem.length ? 'warn' : 'info'}">${ico('info')}<div><b>${add.length} to add · ${rem.length} to remove</b>${cs.length ? `<p>${cs.map((d) => `${esc(d.name)} is currently assigned to <b>${esc(Data.rm(d.rmId).name)}</b>`).join('; ')}. They will be reassigned to ${esc(rm.name)}.</p>` : ''}
          ${rem.length ? `<div class="control" data-field="to"><label>Move removed dealers to</label><select class="select" id="mdTo">${optList(DB.rms.filter((r) => r.status === 'active' && r.id !== rmId).map((r) => [r.id, r.name]), '', 'Choose a Regional Manager…')}</select><div class="field-err"></div></div>` : ''}
          <div class="form-grid"><div class="control" data-field="eff"><label>Effective date</label><input class="text-input" type="date" id="mdEff" value="${todayISO()}" max="${todayISO()}" /><div class="field-err"></div></div><div class="control" data-field="reason"><label>Reason</label><input class="text-input" id="mdWhy" maxlength="160" /><div class="field-err"></div></div></div>
          <label class="check" data-field="conf"><input type="checkbox" id="mdConf" /> I confirm these assignment changes.</label><div class="field-err"></div></div></div>` : '<p class="muted" style="margin-top:10px">No changes yet.</p>';
        icons($('#mdPlan', el));
      };
      picker = dealerPicker($('#mdPick', el), { selected: sel, forRmId: rmId, onChange: plan });
      $('#mdApply', el).onclick = () => {
        const add = [...sel].filter((x) => !cur.has(x)); const rem = [...cur].filter((x) => !sel.has(x)); if (!add.length && !rem.length) { close(); return; }
        const e = {}; const eff = ($('#mdEff', el) || {}).value; const why = (($('#mdWhy', el) || {}).value || '').trim(); const to = ($('#mdTo', el) || {}).value;
        if (!eff || eff > todayISO()) e.eff = 'Choose a date that is not in the future.'; if (why.length < 3) e.reason = 'Enter a reason.'; if (rem.length && !to) e.to = 'Choose who takes over the removed dealers.'; if (!$('#mdConf', el).checked) e.conf = 'Please confirm.';
        if (fieldErr(el, e)) return;
        const a = Data.reassignDealers(add, rmId, eff, why, true); const r = rem.length ? Data.reassignDealers(rem, to, eff, why, true) : 0; Data.save();
        close(); toast('Dealer assignments updated', `${a} added · ${r} moved${r ? ` to ${Data.rm(to).name}` : ''}`); stRefresh();
      };
    } });
}

/* ---------- 6. Password requests ---------- */
const PW_ST = { Pending: 'b-pending', Approved: 'b-transferred', 'Reset Link Sent': 'b-transferred', Completed: 'b-verified', Rejected: 'b-mismatch', Expired: 'b-neutral' };
function stPasswords(el) {
  const R = DB.settings.pwRequests; const n = (s) => R.filter((r) => r.status === s).length;
  el.innerHTML = `<div class="kpi-grid k4">
      ${kpi({ label: 'Pending Requests', value: n('Pending'), icon: 'hourglass', color: '#F59E0B', glow: n('Pending') > 0 })}
      ${kpi({ label: 'Approved Requests', value: n('Approved') + n('Reset Link Sent'), icon: 'circle-check', color: '#3B82F6' })}
      ${kpi({ label: 'Completed Resets', value: n('Completed'), icon: 'shield-check', color: '#10B981' })}
      ${kpi({ label: 'Rejected Requests', value: n('Rejected'), icon: 'circle-x', color: '#EF4444' })}
    </div>
    <div class="alert-box info" style="margin-bottom:16px">${ico('shield-check')}<div><b>How resets work.</b> After you approve a request, the secure sign-in service emails the user a time-limited reset link and the user chooses a new password. <b>The sign-in service is not connected yet, so reset links cannot be sent from here</b> and approved requests wait in <i>Approved</i>. Passwords and reset tokens are never shown or stored.</div></div>
    <section class="card"><div class="card-head"><div><h3>Password requests</h3><p>Newest first · requests with no action for 7 days expire</p></div></div><div id="pwTable"></div></section>`;
  if (!R.length) { $('#pwTable', el).innerHTML = `<div class="card-body">${emptyState('key-round', 'No password requests', 'Requests from “Forgot password?” on the sign-in page appear here.')}</div>`; return; }
  DataTable('pwTable', { columns: [
    { key: 'id', label: 'Request ID', value: (r) => r.id, render: (r) => `<span class="mono">${r.id}</span>` },
    { key: 'u', label: 'User', value: (r) => r.name, render: (r) => `<b>${esc(r.name)}</b>` },
    { key: 'un', label: 'Username', value: (r) => r.username, render: (r) => `<span class="mono">${esc(r.username)}</span>` },
    { key: 'r', label: 'Role', value: (r) => r.role, render: (r) => (r.role === 'admin' ? 'Admin' : 'Regional Manager') },
    { key: 'at', label: 'Requested Date & Time', value: (r) => r.at, render: (r) => `<span class="nowrap">${fullStamp(r.at)}</span><small class="muted" style="display:block">${esc(r.source)}</small>` },
    { key: 's', label: 'Status', value: (r) => r.status, render: (r) => badge(PW_ST[r.status] || 'b-neutral', r.status) },
    { key: 'a', label: 'Action', sortable: false, render: (r) => `<div class="tpl-row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm" data-pwrev="${r.id}">${ico('eye')}Review</button>${r.status === 'Pending' ? `<button class="btn sm primary" data-pwok="${r.id}">Approve</button><button class="btn sm ghost" data-pwno="${r.id}">Reject</button>` : ''}${['Approved'].includes(r.status) ? `<button class="btn sm" disabled title="Needs the secure sign-in service, which is not connected yet">${ico('send')}Send Secure Reset Link</button>` : ''}</div>` },
  ], rows: R, pageSize: 10, defaultSort: 'at', defaultDir: -1, search: true, searchPlaceholder: 'Search requests…', striped: true });
  el.addEventListener('click', async (e) => {
    const a = e.target.closest('[data-pwok]'); const no = e.target.closest('[data-pwno]'); const rv = e.target.closest('[data-pwrev]');
    if (a) { Data.setPwStatus(a.dataset.pwok, 'Approved', 'Account validated'); toast('Request approved', 'The reset link is sent by the sign-in service once it is connected.', 'info', 3800); stRefresh(); }
    if (no) { const r = await confirmRemarks({ title: 'Reject request?', message: 'The user will need to submit a new request.', confirmText: 'Reject', tone: 'danger', icon: 'circle-x' }); if (r === null) return; Data.setPwStatus(no.dataset.pwno, 'Rejected', r); toast('Request rejected', '', 'info'); stRefresh(); }
    if (rv) openPwReview(rv.dataset.pwrev);
  });
}
function openPwReview(id) {
  const r = DB.settings.pwRequests.find((x) => x.id === id); const u = Data.user(r.userId); const x = u ? Data.userView(u) : null;
  openModal({ title: `Password request ${r.id}`, desc: `${esc(r.name)} · ${esc(r.status)}`, icon: 'key-round', tone: 'orange',
    body: `<dl class="kv lm-kv"><dt>User</dt><dd>${esc(r.name)} (${r.role === 'admin' ? 'Admin' : 'Regional Manager'})</dd><dt>Username</dt><dd class="mono">${esc(r.username)}</dd><dt>Account</dt><dd>${x ? `${x.status === 'active' ? 'Active' : 'Inactive'} · login ${x.login ? 'enabled' : 'disabled'}` : 'Not found'}</dd><dt>Email on file</dt><dd>${esc((x && x.email) || 'Not set')}</dd><dt>Requested</dt><dd>${fullStamp(r.at)} · ${esc(r.source)}</dd></dl>
      <h4 class="st-h4">Request history</h4><div class="pw-tl">${r.history.map((h) => `<div><span class="badge ${PW_ST[h.status] || 'b-neutral'} plain">${esc(h.status)}</span><span>${fullStamp(h.at)} · ${esc(h.by)}${h.note ? ` · ${esc(h.note)}` : ''}</span></div>`).join('')}</div>
      ${x && !x.email ? `<div class="alert-box warn">${ico('mail-x')}<div>No email address is on file, so a reset link could not be delivered. Add one in the user's profile first.</div></div>` : ''}`,
    foot: `<button class="btn" data-close>Close</button>${r.status === 'Pending' ? `<button class="btn ghost" id="prNo">Reject</button><button class="btn primary" id="prOk">${ico('check')}Approve Reset</button>` : ''}<button class="btn" disabled title="Needs the secure sign-in service, which is not connected yet">${ico('send')}Send Secure Reset Link</button>`,
    onMount(el, close) {
      const ok = $('#prOk', el); if (ok) ok.onclick = () => { Data.setPwStatus(id, 'Approved', 'Account validated'); close(); toast('Request approved', 'The reset link is sent by the sign-in service once it is connected.', 'info', 3800); stRefresh(); };
      const no = $('#prNo', el); if (no) no.onclick = async () => { close(); const why = await confirmRemarks({ title: 'Reject request?', message: 'The user will need to submit a new request.', confirmText: 'Reject', tone: 'danger', icon: 'circle-x' }); if (why === null) return; Data.setPwStatus(id, 'Rejected', why); stRefresh(); };
    } });
}

/* ---------- 7. Activity log (read-only) ---------- */
function actCategory(a) {
  const s = (a.action || '').toLowerCase();
  if (/cut-off|reporting policy|extension/.test(s)) return 'Reporting Settings';
  if (/reminder/.test(s)) return 'Notifications';
  if (/notification/.test(s)) return 'Notifications';
  if (/password change/.test(s)) return 'Users & Access';
  if (/password/.test(s)) return 'Password Requests';
  if (/brand|model|variant|colour/.test(s)) return 'Vehicle Models & Colours';
  if (/vehicle registered|vehicle master|vehicle activated|vehicle deactivated|vehicle information|removed from system/.test(s)) return 'Vehicle Master';
  if (/allocat/.test(s)) return 'Vehicle Allocation';
  if (/reassign/.test(s)) return 'Dealer Assignments';
  if (/user account|account activated|account deactivated|login access|rm created|rm activated|rm deactivated|rm information|signed in/.test(s)) return 'Users & Access';
  if (/lead/.test(s)) return 'Leads';
  if (/verification|vehicle confirmed|remarks/.test(s)) return 'Daily Verification';
  if (/export|import/.test(s)) return 'Imports & Exports';
  if (/dealer/.test(s)) return 'Dealers';
  return 'Other';
}
const alUI = { f: { from: '', to: '', by: 'all', cat: 'all', act: 'all', rm: 'all', dealer: 'all', ch: 'all' } };
function stActivity(el) {
  const A = DB.activity; const f = alUI.f; const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort();
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(l)}</option>`;
  el.innerHTML = `<section class="card"><div class="card-head"><div><h3>Activity log</h3><p id="alCount"></p></div><button class="btn sm" id="alExp">${ico('file-down')}Export to Excel</button></div>
    <div class="lm-filters">
      <div class="control"><label for="alFrom">From</label><input class="text-input" type="date" id="alFrom" value="${esc(f.from)}" max="${todayISO()}" /></div>
      <div class="control"><label for="alTo">To</label><input class="text-input" type="date" id="alTo" value="${esc(f.to)}" max="${todayISO()}" /></div>
      <div class="control"><label for="alBy">User</label><select class="select" id="alBy">${opt('all', 'All users', f.by)}${uniq(A.map((a) => a.by)).map((x) => opt(x, x, f.by)).join('')}</select></div>
      <div class="control"><label for="alCat">Category</label><select class="select" id="alCat">${opt('all', 'All categories', f.cat)}${uniq(A.map(actCategory)).map((x) => opt(x, x, f.cat)).join('')}</select></div>
      <div class="control"><label for="alAct">Action type</label><select class="select" id="alAct">${opt('all', 'All actions', f.act)}${uniq(A.map((a) => a.action)).map((x) => opt(x, x, f.act)).join('')}</select></div>
      <div class="control"><label for="alRm">Affected user</label><select class="select" id="alRm">${opt('all', 'Anyone', f.rm)}${DB.rms.map((r) => opt(r.id, r.name, f.rm)).join('')}</select></div>
      <div class="control"><label for="alD">Dealer</label><select class="select" id="alD">${opt('all', 'All dealers', f.dealer)}${DB.dealers.map((d) => opt(d.id, d.name, f.dealer)).join('')}</select></div>
      <div class="control"><label for="alCh">Vehicle</label><select class="select" id="alCh">${opt('all', 'All vehicles', f.ch)}${uniq(A.map((a) => a.chassis)).map((x) => opt(x, x, f.ch)).join('')}</select></div>
      <div class="control lm-reset"><label>&nbsp;</label><button class="btn" id="alReset">${ico('rotate-ccw')}Reset Filters</button></div>
    </div><div id="alTable"></div></section>`;
  const rows = () => A.filter((a) => { const d = isoOfTs(a.ts); return (!f.from || d >= f.from) && (!f.to || d <= f.to) && (f.by === 'all' || a.by === f.by) && (f.cat === 'all' || actCategory(a) === f.cat) && (f.act === 'all' || a.action === f.act) && (f.rm === 'all' || a.rmId === f.rm) && (f.dealer === 'all' || a.dealerId === f.dealer) && (f.ch === 'all' || a.chassis === f.ch); });
  const draw = () => {
    const R = rows(); $('#alCount', el).textContent = `${R.length} of ${A.length} records · read-only · Asia/Colombo time`;
    DataTable('alTable', { columns: [
      { key: 'ts', label: 'Date & Time', value: (a) => a.ts, render: (a) => `<span class="nowrap">${fullStamp(a.ts)}</span>` },
      { key: 'by', label: 'User', value: (a) => a.by },
      { key: 'c', label: 'Category', value: (a) => actCategory(a), render: (a) => `<span class="badge b-neutral plain">${esc(actCategory(a))}</span>` },
      { key: 'a', label: 'Action', value: (a) => a.action, render: (a) => `<b>${esc(a.action)}</b>` },
      { key: 'p', label: 'Previous Value', value: (a) => a.prev, render: (a) => (a.prev ? esc(a.prev) : '<span class="muted">—</span>') },
      { key: 'n', label: 'New Value', value: (a) => a.next, render: (a) => (a.next ? esc(a.next) : '<span class="muted">—</span>') },
      { key: 'r', label: 'Remarks', value: (a) => a.remarks || '', render: (a) => `${esc(a.remarks || '')}${a.dealerId || a.chassis ? `<small class="muted" style="display:block">${esc([(Data.dealer(a.dealerId) || {}).name, a.chassis].filter(Boolean).join(' · '))}</small>` : ''}` },
    ], rows: R, pageSize: 15, defaultSort: 'ts', defaultDir: -1, searchPlaceholder: 'Search the activity log…', striped: true });
  };
  draw();
  [['alFrom', 'from'], ['alTo', 'to'], ['alBy', 'by'], ['alCat', 'cat'], ['alAct', 'act'], ['alRm', 'rm'], ['alD', 'dealer'], ['alCh', 'ch']].forEach(([id, k]) => { $(`#${id}`, el).onchange = (e) => { f[k] = e.target.value; draw(); }; });
  $('#alReset', el).onclick = () => { alUI.f = { from: '', to: '', by: 'all', cat: 'all', act: 'all', rm: 'all', dealer: 'all', ch: 'all' }; renderSetTab('activity'); };
  $('#alExp', el).onclick = () => {
    const R = rows(); const head = ['Date & Time', 'User', 'Category', 'Action', 'Previous Value', 'New Value', 'Remarks', 'Dealer', 'Vehicle (Chassis)', 'Regional Manager'];
    const data = R.map((a) => [fullStamp(a.ts), a.by, actCategory(a), a.action, a.prev, a.next, a.remarks || '', (Data.dealer(a.dealerId) || {}).name || '', a.chassis || '', (Data.rm(a.rmId) || {}).name || '']);
    const name = `activity-log-${todayISO()}`;
    const p = hasXLSX() ? (() => { const X = window.XLSX; const wb = X.utils.book_new(); const ws = X.utils.aoa_to_sheet([head, ...data]); ws['!cols'] = head.map((h) => ({ wch: Math.max(14, h.length + 2) })); X.utils.book_append_sheet(wb, ws, 'Activity'); return saveFile(`${name}.xlsx`, X.write(wb, { bookType: 'xlsx', type: 'array' }), `${data.length} records exported.`); })() : saveFile(`${name}.csv`, csvText(head, data, ''), `${data.length} records exported (CSV).`);
    p.then((ok) => { if (ok) { Data.log({ action: 'Activity log exported', next: `${data.length} record(s)` }); Data.save(); } });
  };
}

/* ---------- personal password change (My Profile) ---------- */
function pwStrength(p) { let s = 0; if (p.length >= 12) s += 1; if (p.length >= 16) s += 1; if (/[a-z]/.test(p) && /[A-Z]/.test(p)) s += 1; if (/\d/.test(p)) s += 1; if (/[^A-Za-z0-9]/.test(p)) s += 1; if (/\s/.test(p) && p.length >= 20) s += 1; return Math.min(4, Math.max(p ? 1 : 0, s - 1)); }
const PW_LBL = ['', 'Weak', 'Fair', 'Good', 'Strong'];
function changePasswordCard() {
  const pi = (id, label) => `<div class="control" data-field="${id}"><label for="${id}">${label}</label><div class="input-wrap pw-wrap"><input class="text-input" type="password" id="${id}" autocomplete="${id === 'cpCur' ? 'current-password' : 'new-password'}" maxlength="256" /><button type="button" class="pw-eye" data-eye="${id}" aria-label="Show password" aria-pressed="false">${ico('eye')}</button></div><div class="field-err" role="alert"></div></div>`;
  return card('Change Password', 'Long passwords and passphrases are welcome', `<div class="card-body"><form id="cpForm" class="cp-form" novalidate autocomplete="on">${pi('cpCur', 'Current Password')}${pi('cpNew', 'New Password')}
    <div class="pw-meter"><i id="cpBar"></i></div><small class="muted" id="cpLbl">Use at least 12 characters. A short sentence works well.</small>${pi('cpCon', 'Confirm New Password')}<small id="cpMatch" class="muted"></small>
    <button class="btn primary" id="cpGo" type="submit" style="margin-top:10px">${ico('key-round')}Update password</button></form></div>`);
}
function bindChangePassword(root) {
  const f = $('#cpForm', root); if (!f) return;
  $$('[data-eye]', f).forEach((b) => { b.onclick = () => { const i = $(`#${b.dataset.eye}`, f); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', show); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); b.innerHTML = ico(show ? 'eye-off' : 'eye'); icons(b); }; });
  const sync = () => { const p = $('#cpNew', f).value; const s = pwStrength(p); $('#cpBar', f).style.width = `${s * 25}%`; $('#cpBar', f).className = `s${s}`; $('#cpLbl', f).textContent = p ? `${PW_LBL[s]}${p.length < 12 ? ' · at least 12 characters' : ''}` : 'Use at least 12 characters. A short sentence works well.'; const c = $('#cpCon', f).value; $('#cpMatch', f).textContent = c ? (c === p ? '✓ Passwords match' : 'Passwords do not match') : ''; $('#cpMatch', f).className = c ? (c === p ? 'ok-txt' : 'err-txt') : 'muted'; };
  f.addEventListener('input', sync);
  f.onsubmit = (e) => {
    e.preventDefault(); const cur = $('#cpCur', f).value; const p = $('#cpNew', f).value; const c = $('#cpCon', f).value; const er = {};
    if (!cur) er.cpCur = 'Enter your current password.'; else if (cur !== DEMO_PASSWORD) er.cpCur = 'The current password is not correct.';
    if (p.length < 12) er.cpNew = 'Use at least 12 characters.'; else if (pwStrength(p) < 2) er.cpNew = 'Choose a stronger password or a longer passphrase.'; else if (p === cur) er.cpNew = 'Choose a password different from the current one.';
    if (c !== p) er.cpCon = 'The passwords do not match.';
    if (fieldErr(f, er)) return;
    Data.log({ action: 'Password change requested', rmId: state.user.rmId || '', next: `${state.user.name} (${state.user.username})`, remarks: 'Password not stored' }); Data.save();
    f.reset(); sync();
    openModal({ title: 'Password change received', desc: '', icon: 'shield-check', tone: 'green', body: `<p>Your request is recorded. The new password takes effect when the secure sign-in service is connected — until then, keep signing in with your current password.</p><p class="muted">For security, the new password is not stored anywhere in this app.</p>`, foot: '<button class="btn primary" data-close>OK</button>' });
  };
}

/* ---------- forgot password (sign-in page) ---------- */
function openForgotPassword() {
  openModal({ title: 'Forgot password?', desc: 'Request a password reset', icon: 'key-round', tone: 'green',
    body: `<div class="control"><label for="fpId">Username or registered email address</label><input class="text-input" id="fpId" autocomplete="username" /></div><div id="fpMsg"></div>`,
    foot: `<button class="btn" data-close>Close</button><button class="btn primary" id="fpGo">${ico('send')}Submit request</button>`,
    onMount(el) {
      const go = () => { const v = $('#fpId', el).value.trim(); if (!v) { $('#fpId', el).focus(); return; } Data.requestPasswordReset(v); $('#fpMsg', el).innerHTML = `<div class="alert-box info" style="margin-top:12px">${ico('mail-check')}<div>If an active account matches the information provided, your password reset request will be processed.</div></div>`; icons($('#fpMsg', el)); $('#fpGo', el).disabled = true; $('#fpId', el).disabled = true; };
      $('#fpGo', el).onclick = go; $('#fpId', el).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
    } });
}

/* ===================== 10c. REPORTS & HISTORY — data engine =====================
   Every row is computed on the fly from the central records (dealers, RM assignment history,
   vehicle allocation history, lead records, verification records and the effective-dated
   reporting settings). Nothing is copied or stored, so corrections show up immediately. */
const RP_RANGES = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7', 'Last 7 Days'], ['14', 'Last 14 Days'], ['30', 'Last 30 Days'], ['month', 'This Month'], ['prev', 'Previous Month'], ['all', 'All Time'], ['custom', 'Custom Date Range']];
const RP_DEFAULT = () => ({ range: '30', date: '', from: '', to: '', dealers: [], rms: [], cities: [], q: '' });
const RP_TABS = [
  { k: 'leads', label: 'Daily Leads Report', short: 'Daily Leads', icon: 'trending-up' },
  { k: 'verif', label: 'Daily Verification Report', short: 'Daily Verification', icon: 'scan-line' },
  { k: 'avail', label: 'Vehicle Availability', short: 'Vehicle Availability', icon: 'car', admin: true },
  { k: 'ontime', label: 'On-Time Reporting Performance', short: 'On-Time Reporting', icon: 'timer', admin: true },
];
/* x = Excel colour key */
const RP_LEAD = { submitted: { label: 'Submitted', cls: 'b-verified', x: 'green' }, zero: { label: 'Zero Confirmed', cls: 'b-transferred', x: 'blue' }, pending: { label: 'Pending', cls: 'b-pending', x: 'amber' }, notreported: { label: 'Not Reported', cls: 'b-neutral', x: 'grey' }, na: { label: 'Not Applicable', cls: 'b-neutral', x: 'grey' } };
const RP_VER = { available: { label: 'Available', cls: 'b-verified', x: 'green' }, unavailable: { label: 'Not Available', cls: 'b-mismatch', x: 'red' }, pending: { label: 'Pending Verification', cls: 'b-pending', x: 'amber' }, notverified: { label: 'Not Verified', cls: 'b-neutral', x: 'grey' }, na: { label: 'Not Applicable', cls: 'b-neutral', x: 'grey' } };
const RP_TIME = { ontime: { label: 'On Time', cls: 'b-verified', x: 'green' }, late: { label: 'Late', cls: 'b-late', x: 'orange' }, pending: { label: 'Pending', cls: 'b-pending', x: 'amber' }, overdue: { label: 'Overdue', cls: 'b-mismatch', x: 'red' }, na: { label: 'Not Applicable', cls: 'b-neutral', x: 'grey' } };
const RP_OVERALL = { full: { label: 'Fully On Time', cls: 'b-verified', x: 'green' }, late: { label: 'Late', cls: 'b-late', x: 'orange' }, incomplete: { label: 'Incomplete', cls: 'b-mismatch', x: 'red' }, pending: { label: 'Pending', cls: 'b-pending', x: 'amber' } };
const rpBadge = (map, k) => (k && map[k] ? `<span class="badge ${map[k].cls} rp-badge">${esc(map[k].label)}</span>` : '<span class="muted">—</span>');

/* Campaign commencement: the first vehicle delivery (the same rule Lead Management and Daily Verification use) */
function rpCampaignStart() {
  const xs = [DB.meta.firstLeadDay, DB.meta.firstVerifDay, ...DB.allocations.map((a) => a.from)].filter(Boolean).sort();
  return xs[0] || todayISO();
}
function rpPeriod(f) {
  const t = todayISO(); let from = addDays(t, -29); let to = t; let label = 'Last 30 Days';
  if (f.range === 'date' && f.date) { from = f.date; to = f.date; label = 'Single date'; }
  else {
    label = (RP_RANGES.find((r) => r[0] === f.range) || [0, 'Last 30 Days'])[1];
    if (f.range === 'today') from = t;
    else if (f.range === 'yesterday') { from = addDays(t, -1); to = from; }
    else if (f.range === '7') from = addDays(t, -6);
    else if (f.range === '14') from = addDays(t, -13);
    else if (f.range === 'month') from = `${t.slice(0, 8)}01`;
    else if (f.range === 'prev') { to = addDays(`${t.slice(0, 8)}01`, -1); from = `${to.slice(0, 8)}01`; }
    else if (f.range === 'all') from = rpCampaignStart();
    else if (f.range === 'custom') { from = f.from || addDays(t, -29); to = f.to || t; }
  }
  if (from > to) [from, to] = [to, from];
  if (to > t) to = t; if (from > t) from = t;
  return { from, to, label, text: from === to ? dmy(from) : `${dmy(from)} – ${dmy(to)}` };
}
/* Role scope. An RM only ever sees the dealers currently assigned to them. */
function rpScope() {
  const u = state.user; const dealers = Data.dealersFor(u).slice().sort((a, b) => a.name.localeCompare(b.name));
  return { dealers, ids: new Set(dealers.map((d) => d.id)), rmLocked: u.role === 'admin' ? null : u.rmId, admin: u.role === 'admin' && !u.preview };
}
/* Lead obligations: from the dealer's first vehicle delivery; a deactivated dealer keeps the dates before it was deactivated */
function rpLeadEligible(d, day) {
  const s = Data.leadStart(d); if (!s || day < s || day > todayISO()) return false;
  if (d.active === false) return !!d.inactiveFrom && day < d.inactiveFrom;
  return true;
}
const rpAllocsOn = (dealerId, day) => DB.allocations.filter((a) => a.dealerId === dealerId && a.from && a.from <= day && (!a.to || day < a.to));
const rpVerRec = (v, a, day) => { const r = v ? Data.verification(v.id, day) : null; return r && (!r.dealerId || r.dealerId === a.dealerId) ? r : null; };
const rpRmName = (id) => (Data.rm(id) || {}).name || '—';
const rpTimeOf = (ts) => (ts ? clock12s(ts) : '');
function rpSysNote(rec, day) {
  if (!rec) return '';
  const n = []; const first = isoOfTs(rec.at);
  if (first > day) n.push(`Entered later, on ${dmy(first)}`);
  if (rec.mat && rec.mat !== rec.at) n.push(`Corrected ${dmy(isoOfTs(rec.mat))} ${clock12s(rec.mat)} by ${userLabel(rec.mby, rec.mbyName)} (first submission time kept)`);
  return n.join(' · ');
}

/* REPORT 01 — one row per dealer per eligible reporting date */
function rpLeadRows(P, scope) {
  const t = todayISO(); const out = []; const end = P.to < t ? P.to : t;
  scope.dealers.forEach((d) => {
    const s = Data.leadStart(d); const recs = DB.leads[d.id] || {};
    const recDays = Object.keys(recs).sort(); if (!s && !recDays.length) return;
    const start = [s, recDays[0]].filter(Boolean).sort()[0];
    let cum = 0; /* campaign cumulative: always from the dealer's first day, whatever the filters */
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const rec = recs[day]; if (rec) cum += +rec.c || 0;
      if (day < P.from) continue;
      const elig = rpLeadEligible(d, day); if (!elig && !rec) continue;
      const status = rec ? (+rec.c > 0 ? 'submitted' : 'zero') : day === t ? 'pending' : 'notreported';
      const rmId = Data.leadRmOn(d.id, day); const rmName = rpRmName(rmId);
      const chs = rpAllocsOn(d.id, day).map((a) => a.chassis || (Data.vehicle(a.vehicleId) || {}).chassis || '');
      out.push({ key: `${d.id}|${day}`, day, d, dealer: d.name, city: d.town || '', rmId, rmName, leads: rec ? +rec.c : null, cum, status, rec,
        subAt: rec ? rec.at : null, remarks: [rec && rec.note, rpSysNote(rec, day)].filter(Boolean).join(' · '),
        qs: [d.name, d.town, rmName, d.id, ...chs].join(' ').toLowerCase() });
    }
  });
  return out;
}

/* REPORT 02 — one row per vehicle allocation per reporting date, from the vehicle's arrival at that dealer */
function rpVerifRows(P, scope) {
  const t = todayISO(); const out = []; const end0 = P.to < t ? P.to : t;
  DB.allocations.forEach((a) => {
    if (!a.from || !scope.ids.has(a.dealerId)) return;
    const v = Data.vehicle(a.vehicleId); const d = Data.dealer(a.dealerId); if (!v || !d) return;
    const start = a.from > P.from ? a.from : P.from; let end = end0;
    if (a.to) { const last = addDays(a.to, -1); if (last < end) end = last; }
    const m = Data.model(v.modelId) || {}; const col = colourInfo(v.colourId);
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const rec = rpVerRec(v, a, day);
      const status = rec ? (rec.available ? 'available' : 'unavailable') : day === t ? 'pending' : 'notverified';
      const rmId = (rec && rec.rm) || Data.rmOfDealerOn(d.id, day) || d.rmId; const rmName = rpRmName(rmId);
      const chassis = (rec && rec.chassis) || a.chassis || v.chassis;
      out.push({ key: `${a.id}|${day}`, day, d, a, v, dealer: d.name, city: d.town || '', rmId, rmName, model: m.short || m.name || '—', colourId: v.colourId, colour: col.name, chassis, arrival: a.from, status, rec,
        verAt: rec ? rec.at : null, by: rec ? userLabel(rec.by, rec.byName) : '', remarks: rec ? rec.note || '' : '',
        qs: [d.name, d.town, rmName, d.id, chassis, col.name, m.name].join(' ').toLowerCase() });
    }
  });
  return out;
}

/* REPORT — Vehicle Availability (Admin only): one row per vehicle per date while it is at a dealer, with its
   status that day, ageing from shipment and from delivery to the dealer as at that date, and the last
   verification on or before that date. */
function rpAvailRows(P, scope) {
  const t = todayISO(); const out = []; const end0 = P.to < t ? P.to : t;
  const hist = {}; Object.keys(DB.verifications).sort().forEach((day) => Object.entries(DB.verifications[day] || {}).forEach(([vid, r]) => { if (r) (hist[vid] = hist[vid] || []).push(r); }));
  DB.allocations.forEach((a) => {
    if (!a.from || !scope.ids.has(a.dealerId)) return;
    const v = Data.vehicle(a.vehicleId); const d = Data.dealer(a.dealerId); if (!v || !d) return;
    const start = a.from > P.from ? a.from : P.from; let end = end0;
    if (a.to) { const last = addDays(a.to, -1); if (last < end) end = last; }
    const m = Data.model(v.modelId) || {}; const col = colourInfo(v.colourId); const hs = hist[v.id] || [];
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const rec = rpVerRec(v, a, day);
      const status = rec ? (rec.available ? 'available' : 'unavailable') : day === t ? 'pending' : 'notverified';
      const rmId = (rec && rec.rm) || Data.rmOfDealerOn(d.id, day) || d.rmId; const rmName = rpRmName(rmId);
      let lastRec = null; for (let i = hs.length - 1; i >= 0; i -= 1) if (hs[i].day <= day) { lastRec = hs[i]; break; }
      const chassis = (rec && rec.chassis) || a.chassis || v.chassis;
      out.push({ key: `${a.id}|${day}`, day, d, a, v, dealer: d.name, city: d.town || '', rmId, rmName, chassis, model: m.short || m.name || '—', colourId: v.colourId, colour: col.name,
        ship: v.shipmentDate || '', deliv: a.from, ageShip: v.shipmentDate ? Math.max(0, diffDays(v.shipmentDate, day)) : null, ageDeliv: Math.max(0, diffDays(a.from, day)),
        status, lastAt: lastRec ? lastRec.at : null, lastStatus: lastRec ? (lastRec.available ? 'available' : 'unavailable') : null,
        qs: [d.name, d.town, rmName, d.id, chassis, col.name, m.name, v.vno || ''].join(' ').toLowerCase() });
    }
  });
  return out;
}

/* REPORT 03 — one row per dealer per reporting date, lead + verification punctuality against the
   cut-off that applied on that date (stored with each record when it was first submitted). */
function rpOverall(list) {
  const s = list.filter((x) => x && x !== 'na'); if (!s.length) return null;
  if (s.includes('overdue')) return 'incomplete';
  if (s.includes('pending')) return 'pending';
  if (s.includes('late')) return 'late';
  return 'full';
}
function rpOnTimeRows(P, scope) {
  const t = todayISO(); const out = []; const end = P.to < t ? P.to : t;
  const exts = (DB.settings && DB.settings.extensions) || [];
  scope.dealers.forEach((d) => {
    const allocs = DB.allocations.filter((a) => a.dealerId === d.id && a.from); const recs = DB.leads[d.id] || {};
    const firsts = [Data.leadStart(d), ...allocs.map((a) => a.from), Object.keys(recs).sort()[0]].filter(Boolean).sort(); if (!firsts.length) return;
    const from = firsts[0] > P.from ? firsts[0] : P.from;
    for (let day = from; day <= end; day = addDays(day, 1)) {
      const lrec = recs[day]; const lEl = rpLeadEligible(d, day);
      const lt = lrec ? (lrec.timing || Data.timingFor('lead', day, lrec)) : lEl ? Data.timingFor('lead', day, null, true) : 'na';
      const lCut = (lrec && lrec.cutoff) || Data.cutoffOf('lead', day);
      const vs = allocs.filter((a) => a.from <= day && (!a.to || day < a.to)).map((a) => {
        const v = Data.vehicle(a.vehicleId); const rec = rpVerRec(v, a, day);
        return { a, v, rec, tm: rec ? rec.timing || Data.timingFor('ver', day, rec) : Data.timingFor('ver', day, null, true), cut: (rec && rec.cutoff) || Data.cutoffOf('ver', day) };
      }).filter((x) => x.v);
      const done = vs.filter((x) => x.rec);
      const vLast = done.length ? done.map((x) => x.rec.at).sort().pop() : null;
      let vt = 'na';
      if (vs.length) vt = done.length === vs.length ? (done.some((x) => x.tm === 'late') ? 'late' : 'ontime') : Data.timingFor('ver', day, null, true);
      const vCut = done.length ? done.find((x) => x.rec.at === vLast).cut : Data.cutoffOf('ver', day);
      if (lt === 'na' && vt === 'na') continue;
      const rmId = Data.leadRmOn(d.id, day); const rmName = rpRmName(rmId);
      const notes = [];
      exts.filter((x) => x.day === day && x.rmId === rmId && !x.revoked).forEach((x) => notes.push(`Extension: ${x.kind === 'lead' ? 'leads' : 'verification'} until ${hm12(x.until)} (${x.reason})`));
      const ln = rpSysNote(lrec, day); if (ln) notes.push(`Leads: ${ln}`);
      if (done.some((x) => isoOfTs(x.rec.at) > day)) notes.push('Verification entered on a later date');
      out.push({ key: `${d.id}|${day}`, day, d, dealer: d.name, city: d.town || '', rmId, rmName,
        leads: lrec ? +lrec.c : null, lt, lCut, lAt: lrec ? lrec.at : null,
        vs, vDone: done.length, vN: vs.length, vt, vCut, vLast, overall: rpOverall([lt, vt]), remarks: notes.join(' · '),
        qs: [d.name, d.town, rmName, d.id, ...vs.map((x) => (x.rec && x.rec.chassis) || x.a.chassis || x.v.chassis)].join(' ').toLowerCase() });
    }
  });
  return out;
}
const rpPassed = (day, cut) => Date.now() > tsOfDayTime(day, cut);
/* Compliance uses only obligations whose deadline has passed. Late and overdue count in the denominator;
   zero leads and "Not Available" vehicles are completed submissions; Not Applicable is excluded. */
function rpCompliance(rows) {
  const L = { ob: 0, on: 0, late: 0, miss: 0 }; const V = { ob: 0, on: 0, late: 0, miss: 0 };
  rows.forEach((r) => {
    if (r.lt !== 'na' && rpPassed(r.day, r.lCut)) { L.ob += 1; if (r.lt === 'ontime') L.on += 1; }
    if (r.lt === 'late') L.late += 1; if (r.lt === 'overdue') L.miss += 1;
    r.vs.forEach((x) => { if (rpPassed(r.day, x.cut)) { V.ob += 1; if (x.tm === 'ontime') V.on += 1; } if (x.tm === 'late') V.late += 1; if (x.tm === 'overdue') V.miss += 1; });
  });
  const p = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
  return { L, V, lead: p(L.on, L.ob), ver: p(V.on, V.ob), overall: p(L.on + V.on, L.ob + V.ob) };
}
function rpRmSummary(rows) {
  const by = new Map(); rows.forEach((r) => { if (!by.has(r.rmId)) by.set(r.rmId, []); by.get(r.rmId).push(r); });
  return [...by.entries()].map(([rmId, rs]) => { const c = rpCompliance(rs); return { rmId, name: rpRmName(rmId), color: (Data.rm(rmId) || {}).color || '#94A3B8', ...c, late: c.L.late + c.V.late, miss: c.L.miss + c.V.miss, dealers: new Set(rs.map((r) => r.d.id)).size }; })
    .sort((a, b) => a.name.localeCompare(b.name));
}
function rpApplyFilters(rows, f) {
  const words = (f.q || '').toLowerCase().split(/\s+/).filter(Boolean);
  return rows.filter((r) => (!f.dealers.length || f.dealers.includes(r.d.id)) && (!f.rms.length || f.rms.includes(r.rmId)) && (!f.cities.length || f.cities.includes(r.city)) && words.every((w) => r.qs.includes(w)));
}
function rpCompute(tab, f) {
  const scope = rpScope(); const P = rpPeriod(f);
  const all = tab === 'leads' ? rpLeadRows(P, scope) : tab === 'verif' ? rpVerifRows(P, scope) : tab === 'avail' ? rpAvailRows(P, scope) : rpOnTimeRows(P, scope);
  return { scope, P, rows: rpApplyFilters(all, f), total: all.length };
}
function rpKpis(tab, rows) {
  if (tab === 'leads') {
    const sub = rows.filter((r) => r.rec); const total = sum(sub.map((r) => r.leads)); const days = new Set(rows.map((r) => r.day)).size;
    return { total, avg: days ? total / days : null, days, reported: new Set(sub.map((r) => r.d.id)).size, dealers: new Set(rows.map((r) => r.d.id)).size, zero: rows.filter((r) => r.status === 'zero').length, pendingToday: rows.filter((r) => r.status === 'pending').length, notReported: rows.filter((r) => r.status === 'notreported').length };
  }
  if (tab === 'avail') {
    const n = (s) => rows.filter((r) => r.status === s).length; const latest = new Map();
    rows.forEach((r) => { const x = latest.get(r.v.id); if (!x || r.day > x.day) latest.set(r.v.id, r); });
    const ages = [...latest.values()].map((r) => r.ageShip).filter((x) => x != null); const dl = [...latest.values()].map((r) => r.ageDeliv);
    return { veh: latest.size, rows: rows.length, av: n('available'), un: n('unavailable'), nv: n('notverified'), pend: n('pending'), avgShip: ages.length ? sum(ages) / ages.length : null, avgDeliv: dl.length ? sum(dl) / dl.length : null };
  }
  if (tab === 'verif') {
    const n = (s) => rows.filter((r) => r.status === s).length; const ob = rows.length; const av = n('available'); const un = n('unavailable');
    return { ob, av, un, nv: n('notverified'), pend: n('pending'), pct: ob ? Math.round(((av + un) / ob) * 1000) / 10 : null };
  }
  return rpCompliance(rows);
}

/* ===================== 10d. REPORTS & HISTORY — page ===================== */
const rpState = () => {
  const u = state.user; const uid = `${u.id}${u.preview ? `:${u.rmId}` : ''}`;
  if (!state.rp || state.rp.uid !== uid) {
    const saved = sessionStore.get(`bdcc.rp.${uid}`) || {};
    state.rp = { uid, tab: saved.tab || 'leads', f: { ...RP_DEFAULT(), ...(saved.f || {}) }, sort: saved.sort || {}, size: saved.size || 25, page: 1, open: new Set(), full: false, draft: null, data: null, at: null };
  }
  return state.rp;
};
const rpSave = () => { const S = state.rp; if (S) sessionStore.set(`bdcc.rp.${S.uid}`, { tab: S.tab, f: S.f, sort: S.sort, size: S.size }); };
const rpHidden = (tab) => new Set(store.get(`bdcc.rp.cols.${tab}`, []) || []);
/* Keep filters inside the user's scope (an RM can never select another RM's dealers) */
function rpSanitize(f, sc) {
  const cities = new Set(sc.dealers.map((d) => d.town || ''));
  const g = { ...RP_DEFAULT(), ...f };
  g.dealers = (g.dealers || []).filter((id) => sc.ids.has(id));
  g.cities = (g.cities || []).filter((c) => cities.has(c));
  g.rms = sc.rmLocked ? [] : (g.rms || []).filter((id) => Data.rm(id));
  if (!RP_RANGES.some((r) => r[0] === g.range) && g.range !== 'date') g.range = '30';
  if (g.range === 'date' && !g.date) g.range = '30';
  return g;
}
const rpSame = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const rpDateCell = (day) => `<b>${dmy(day)}</b><small>${fmtDate(day, { weekday: 'short' })}${day === todayISO() ? ' · Today' : ''}</small>`;
const rpRmCell = (r) => `<span class="rm-dot"><i style="background:${(Data.rm(r.rmId) || {}).color || '#94A3B8'}"></i>${esc(r.rmName)}</span>`;
const rpDash = '<span class="muted">—</span>';
const rpTimeCell = (ts, day) => (ts ? `${clock12s(ts)}${isoOfTs(ts) !== day ? `<small class="rp-later">on ${dmy(isoOfTs(ts))}</small>` : ''}` : rpDash);

/* Column definitions: html for the screen, csv text, xl = Excel cell */
function rpColumns(tab) {
  const D = (iso) => (iso ? { t: 'd', v: iso } : null);
  const base = [
    { k: 'day', label: 'Reporting Date', sticky: 1, req: true, w: 14, sort: (r) => r.day, html: (r) => rpDateCell(r.day), csv: (r) => r.day, xl: (r) => D(r.day) },
    { k: 'dealer', label: 'Dealer Business Name', sticky: 2, req: true, w: 30, sort: (r) => r.dealer.toLowerCase(), html: (r) => `<div class="cell-main"><b>${esc(r.dealer)}</b><small>${esc(r.d.id)}</small></div>`, csv: (r) => r.dealer, xl: (r) => ({ t: 's', v: r.dealer }) },
    { k: 'city', label: 'City', w: 16, sort: (r) => r.city.toLowerCase(), html: (r) => esc(r.city || '—'), csv: (r) => r.city, xl: (r) => ({ t: 's', v: r.city }) },
    { k: 'rm', label: 'Regional Manager', w: 20, sort: (r) => r.rmName.toLowerCase(), html: rpRmCell, csv: (r) => r.rmName, xl: (r) => ({ t: 's', v: r.rmName }) },
  ];
  if (tab === 'leads') return [...base,
    { k: 'leads', label: 'No. of Leads', num: true, w: 12, sort: (r) => (r.leads == null ? -1 : r.leads), html: (r) => (r.leads == null ? rpDash : `<b>${r.leads}</b>`), csv: (r) => (r.leads == null ? '' : r.leads), xl: (r) => (r.leads == null ? null : { t: 'n', v: r.leads }) },
    { k: 'cum', label: 'Campaign Cumulative Leads', num: true, w: 16, sort: (r) => r.cum, html: (r) => `<span class="rp-cum">${r.cum}</span>`, csv: (r) => r.cum, xl: (r) => ({ t: 'n', v: r.cum }) },
    { k: 'status', label: 'Reporting Status', w: 17, sort: (r) => RP_LEAD[r.status].label, html: (r) => rpBadge(RP_LEAD, r.status), csv: (r) => RP_LEAD[r.status].label, xl: (r) => ({ t: 's', v: RP_LEAD[r.status].label, st: 'status' }) },
    { k: 'subDate', label: 'Submitted Date', w: 14, sort: (r) => r.subAt || '', html: (r) => (r.subAt ? dmy(isoOfTs(r.subAt)) : rpDash), csv: (r) => (r.subAt ? isoOfTs(r.subAt) : ''), xl: (r) => (r.subAt ? D(isoOfTs(r.subAt)) : null) },
    { k: 'subTime', label: 'Submitted Time', w: 13, sort: (r) => (r.subAt ? colomboParts(new Date(r.subAt)).hour + colomboParts(new Date(r.subAt)).minute : ''), html: (r) => (r.subAt ? clock12s(r.subAt) : rpDash), csv: (r) => rpTimeOf(r.subAt), xl: (r) => (r.subAt ? { t: 'tm', v: r.subAt } : null) },
    { k: 'remarks', label: 'Remarks', w: 44, wrap: true, sort: (r) => r.remarks, html: (r) => (r.remarks ? `<span class="rp-note">${esc(r.remarks)}</span>` : rpDash), csv: (r) => r.remarks, xl: (r) => ({ t: 's', v: r.remarks || '' }) },
  ];
  if (tab === 'verif') return [...base,
    { k: 'model', label: 'Vehicle Model', w: 14, sort: (r) => r.model, html: (r) => esc(r.model), csv: (r) => r.model, xl: (r) => ({ t: 's', v: r.model }) },
    { k: 'colour', label: 'Vehicle Colour', w: 15, sort: (r) => r.colour, html: (r) => colourChip(r.colourId), csv: (r) => r.colour, xl: (r) => ({ t: 's', v: r.colour }) },
    { k: 'chassis', label: 'Chassis Number', w: 22, sort: (r) => r.chassis, html: (r) => `<span class="rp-chs"><span class="chassis">${esc(r.chassis)}</span>${copyBtn(r.chassis)}</span>`, csv: (r) => r.chassis, xl: (r) => ({ t: 's', v: r.chassis, st: 'mono' }) },
    { k: 'arrival', label: 'Vehicle Arrival Date', w: 15, sort: (r) => r.arrival, html: (r) => dmy(r.arrival), csv: (r) => r.arrival, xl: (r) => D(r.arrival) },
    { k: 'status', label: 'Availability', w: 19, sort: (r) => RP_VER[r.status].label, html: (r) => rpBadge(RP_VER, r.status), csv: (r) => RP_VER[r.status].label, xl: (r) => ({ t: 's', v: RP_VER[r.status].label, st: 'status' }) },
    { k: 'verDate', label: 'Verification Date', w: 14, sort: (r) => r.verAt || '', html: (r) => (r.verAt ? dmy(isoOfTs(r.verAt)) : rpDash), csv: (r) => (r.verAt ? isoOfTs(r.verAt) : ''), xl: (r) => (r.verAt ? D(isoOfTs(r.verAt)) : null) },
    { k: 'verTime', label: 'Verification Time', w: 13, sort: (r) => r.verAt || '', html: (r) => (r.verAt ? clock12s(r.verAt) : rpDash), csv: (r) => rpTimeOf(r.verAt), xl: (r) => (r.verAt ? { t: 'tm', v: r.verAt } : null) },
    { k: 'by', label: 'Verified By', w: 18, sort: (r) => r.by, html: (r) => (r.by ? esc(r.by) : rpDash), csv: (r) => r.by, xl: (r) => ({ t: 's', v: r.by }) },
    { k: 'remarks', label: 'RM Remarks', w: 40, wrap: true, sort: (r) => r.remarks, html: (r) => (r.remarks ? `<span class="rp-note">${esc(r.remarks)}</span>` : rpDash), csv: (r) => r.remarks, xl: (r) => ({ t: 's', v: r.remarks || '' }) },
  ];
  if (tab === 'avail') {
    const age = (k) => (r) => (r[k] == null ? rpDash : `<span class="rp-age"><b>${r[k]}</b> d ${ageBadge(r[k])}</span>`);
    return [
      base[0],
      { k: 'chassis', label: 'Chassis Number', sticky: 2, req: true, w: 22, sort: (r) => r.chassis, html: (r) => `<span class="rp-chs"><span class="chassis">${esc(r.chassis)}</span>${copyBtn(r.chassis)}</span>`, csv: (r) => r.chassis, xl: (r) => ({ t: 's', v: r.chassis, st: 'mono' }) },
      { k: 'model', label: 'Model', w: 14, sort: (r) => r.model, html: (r) => esc(r.model), csv: (r) => r.model, xl: (r) => ({ t: 's', v: r.model }) },
      { k: 'colour', label: 'Colour', w: 15, sort: (r) => r.colour, html: (r) => colourChip(r.colourId), csv: (r) => r.colour, xl: (r) => ({ t: 's', v: r.colour }) },
      { k: 'ship', label: 'Shipment Date', date: true, w: 14, sort: (r) => r.ship, html: (r) => (r.ship ? dmy(r.ship) : rpDash), csv: (r) => r.ship, xl: (r) => D(r.ship) },
      { k: 'deliv', label: 'Delivered Date to Dealer', date: true, w: 15, sort: (r) => r.deliv, html: (r) => dmy(r.deliv), csv: (r) => r.deliv, xl: (r) => D(r.deliv) },
      { k: 'dealer', label: 'Dealer Name', w: 30, sort: (r) => r.dealer.toLowerCase(), html: (r) => `<div class="cell-main"><b>${esc(r.dealer)}</b><small>${esc(r.city || r.d.id)}</small></div>`, csv: (r) => r.dealer, xl: (r) => ({ t: 's', v: r.dealer }) },
      { k: 'rm', label: 'RM Name', w: 18, sort: (r) => r.rmName.toLowerCase(), html: rpRmCell, csv: (r) => r.rmName, xl: (r) => ({ t: 's', v: r.rmName }) },
      { k: 'status', label: 'Current Status', w: 19, sort: (r) => RP_VER[r.status].label, html: (r) => rpBadge(RP_VER, r.status), csv: (r) => RP_VER[r.status].label, xl: (r) => ({ t: 's', v: RP_VER[r.status].label, st: 'status' }) },
      { k: 'ageShip', label: 'Ageing from Shipment (days)', num: true, w: 15, sort: (r) => (r.ageShip == null ? -1 : r.ageShip), html: age('ageShip'), csv: (r) => (r.ageShip == null ? '' : r.ageShip), xl: (r) => (r.ageShip == null ? null : { t: 'n', v: r.ageShip }) },
      { k: 'ageDeliv', label: 'Ageing from Delivery (days)', num: true, w: 15, sort: (r) => r.ageDeliv, html: age('ageDeliv'), csv: (r) => r.ageDeliv, xl: (r) => ({ t: 'n', v: r.ageDeliv }) },
      { k: 'lastDate', label: 'Last Verified Date', date: true, w: 15, sort: (r) => r.lastAt || '', html: (r) => (r.lastAt ? `${dmy(isoOfTs(r.lastAt))}<small>${esc(RP_VER[r.lastStatus].label)}</small>` : '<span class="muted">Never verified</span>'), csv: (r) => (r.lastAt ? isoOfTs(r.lastAt) : ''), xl: (r) => (r.lastAt ? D(isoOfTs(r.lastAt)) : null) },
      { k: 'lastTime', label: 'Last Verified Time', w: 13, sort: (r) => r.lastAt || '', html: (r) => (r.lastAt ? clock12s(r.lastAt) : rpDash), csv: (r) => rpTimeOf(r.lastAt), xl: (r) => (r.lastAt ? { t: 'tm', v: r.lastAt } : null) },
    ];
  }
  const T = (k) => (k ? RP_TIME[k].label : '');
  return [...base,
    { k: 'leads', group: 'lead', label: 'No. of Leads', num: true, w: 11, sort: (r) => (r.leads == null ? -1 : r.leads), html: (r) => (r.leads == null ? rpDash : `<b>${r.leads}</b>`), csv: (r) => (r.leads == null ? '' : r.leads), xl: (r) => (r.leads == null ? null : { t: 'n', v: r.leads }) },
    { k: 'lCut', group: 'lead', label: 'Lead Reporting Cut-off', w: 13, sort: (r) => r.lCut, html: (r) => (r.lt === 'na' ? rpDash : hm12(r.lCut)), csv: (r) => (r.lt === 'na' ? '' : hm12(r.lCut)), xl: (r) => (r.lt === 'na' ? null : { t: 'hm', v: r.lCut }) },
    { k: 'lAt', group: 'lead', label: 'Actual Lead Submission Time', w: 15, sort: (r) => r.lAt || '', html: (r) => rpTimeCell(r.lAt, r.day), csv: (r) => (r.lAt ? `${rpTimeOf(r.lAt)}${isoOfTs(r.lAt) !== r.day ? ` (${isoOfTs(r.lAt)})` : ''}` : ''), xl: (r) => (r.lAt ? { t: 'dt', v: r.lAt } : null) },
    { k: 'lt', group: 'lead', label: 'Lead Reporting Status', w: 15, sort: (r) => T(r.lt), html: (r) => rpBadge(RP_TIME, r.lt), csv: (r) => T(r.lt), xl: (r) => ({ t: 's', v: T(r.lt), st: 'status' }) },
    { k: 'vCut', group: 'ver', label: 'Verification Cut-off', w: 13, sort: (r) => r.vCut, html: (r) => (r.vt === 'na' ? rpDash : hm12(r.vCut)), csv: (r) => (r.vt === 'na' ? '' : hm12(r.vCut)), xl: (r) => (r.vt === 'na' ? null : { t: 'hm', v: r.vCut }) },
    { k: 'vLast', group: 'ver', label: 'Actual Verification Time', w: 17, sort: (r) => r.vLast || '', html: (r) => rpVerTimeCell(r), csv: (r) => (r.vN ? `${r.vLast ? `${rpTimeOf(r.vLast)}${isoOfTs(r.vLast) !== r.day ? ` (${isoOfTs(r.vLast)})` : ''}` : ''}${r.vN > 1 ? ` [${r.vDone}/${r.vN} vehicles]` : ''}`.trim() : ''), xl: (r) => (r.vLast ? { t: 'dt', v: r.vLast } : null) },
    { k: 'vDone', group: 'ver', label: 'Vehicles Verified', num: true, w: 10, sort: (r) => (r.vN ? r.vDone / r.vN : -1), html: (r) => (r.vN ? `${r.vDone}/${r.vN}` : rpDash), csv: (r) => (r.vN ? `${r.vDone}/${r.vN}` : ''), xl: (r) => (r.vN ? { t: 's', v: `${r.vDone}/${r.vN}`, st: 'center' } : null) },
    { k: 'vt', group: 'ver', label: 'Verification Reporting Status', w: 16, sort: (r) => T(r.vt), html: (r) => rpBadge(RP_TIME, r.vt), csv: (r) => T(r.vt), xl: (r) => ({ t: 's', v: T(r.vt), st: 'status' }) },
    { k: 'overall', label: 'Overall Reporting Status', w: 17, sort: (r) => (r.overall ? RP_OVERALL[r.overall].label : ''), html: (r) => rpBadge(RP_OVERALL, r.overall), csv: (r) => (r.overall ? RP_OVERALL[r.overall].label : ''), xl: (r) => ({ t: 's', v: r.overall ? RP_OVERALL[r.overall].label : '', st: 'status' }) },
    { k: 'remarks', label: 'Remarks', w: 44, wrap: true, sort: (r) => r.remarks, html: (r) => (r.remarks ? `<span class="rp-note">${esc(r.remarks)}</span>` : rpDash), csv: (r) => r.remarks, xl: (r) => ({ t: 's', v: r.remarks || '' }) },
  ];
}
function rpVerTimeCell(r) {
  if (!r.vN) return rpDash;
  const open = rpState().open.has(r.key);
  const txt = r.vLast ? `${clock12s(r.vLast)}${isoOfTs(r.vLast) !== r.day ? `<small class="rp-later">on ${dmy(isoOfTs(r.vLast))}</small>` : ''}` : '<span class="muted">Not yet</span>';
  return `<div class="rp-vt">${txt}<button type="button" class="rp-x" data-rpx="${esc(r.key)}" aria-expanded="${open}" aria-label="${open ? 'Hide' : 'Show'} vehicle verification times for ${esc(r.dealer)}, ${dmy(r.day)}">${ico(open ? 'chevron-up' : 'chevron-down')}${r.vN > 1 ? `${r.vDone}/${r.vN} vehicles` : 'Vehicle'}</button></div>`;
}
function rpSorted(rows, tab) {
  const S = rpState(); const cols = rpColumns(tab); const s = S.sort[tab] || { k: 'day', dir: -1 };
  const col = cols.find((c) => c.k === s.k) || cols[0];
  const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
  return rows.slice().sort((x, y) => {
    const a = col.sort(x); const b = col.sort(y);
    const p = (typeof a === 'number' && typeof b === 'number' ? a - b : cmp(String(a ?? ''), String(b ?? ''))) * s.dir;
    return p || (s.k !== 'day' ? cmp(y.day, x.day) : 0) || cmp(x.dealer.toLowerCase(), y.dealer.toLowerCase()) || cmp(x.key, y.key);
  });
}

function renderReports(page) {
  const S = rpState(); const sc = rpScope();
  if (!sc.admin && (RP_TABS.find((t) => t.k === S.tab) || { admin: true }).admin) S.tab = 'leads';
  S.f = rpSanitize(S.f, sc); S.draft = { ...S.f }; S.page = 1; S.full = false; document.body.classList.remove('rp-noscroll');
  const tabs = RP_TABS.filter((t) => !t.admin || sc.admin);
  page.innerHTML = `${pageHead({ eyebrow: 'Reports', icon: 'archive', title: 'Reports &amp; History', sub: 'View, filter and download historical dealer performance and vehicle verification records.',
    actions: `<div class="rp-meta" id="rpMeta" aria-live="polite"></div><div class="rp-acts"><button class="btn sm rp-hbtn" data-rp="xlsx">${ico('file-spreadsheet')}Export Excel</button><button class="btn sm rp-hbtn" data-rp="csv">${ico('file-text')}Export CSV</button><button class="btn sm rp-hbtn" data-rp="print">${ico('printer')}Print Report</button></div>` })}
    <div class="st-tabs rp-tabs" role="tablist" aria-label="Reports">${tabs.map((t) => `<button class="st-tab ${S.tab === t.k ? 'on' : ''}" role="tab" aria-selected="${S.tab === t.k}" data-rptab="${t.k}">${ico(t.icon)}${esc(t.label)}${t.admin ? '<span class="rp-admin">Admin only</span>' : ''}</button>`).join('')}</div>
    <section class="card rp-filters" id="rpFilters" aria-label="Report filters"></section>
    <div id="rpKpis"></div><div id="rpRmSum"></div>
    <section class="card rp-card" id="rpCard"></section>`;
  icons(page);
  rpRenderFilters(); rpRun();
  page.addEventListener('click', rpOnClick); page.addEventListener('change', rpOnChange); page.addEventListener('keydown', rpOnKey);
  page.addEventListener('input', (e) => { if (e.target.id === 'rpQ') { rpState().draft.q = e.target.value; rpDirty(); } });
}
function rpMselOpts(kind) {
  const sc = rpScope();
  if (kind === 'dealers') return sc.dealers.map((d) => ({ v: d.id, l: d.name, sub: `${d.town || '—'} · ${d.id}${d.active === false ? ' · inactive' : ''}` }));
  if (kind === 'cities') return [...new Set(sc.dealers.map((d) => d.town || ''))].filter(Boolean).sort().map((c) => ({ v: c, l: c }));
  return DB.rms.slice().sort((a, b) => a.name.localeCompare(b.name)).map((r) => ({ v: r.id, l: r.name, sub: `${r.id}${r.status !== 'active' ? ' · inactive' : ''}` }));
}
function rpMselLabel(kind, sel) {
  const all = { dealers: 'All dealers', rms: 'All Regional Managers', cities: 'All cities' }[kind];
  if (!sel.length) return all;
  const o = rpMselOpts(kind).find((x) => x.v === sel[0]);
  return sel.length === 1 ? (o ? o.l : sel[0]) : `${sel.length} ${kind === 'dealers' ? 'dealers' : kind === 'cities' ? 'cities' : 'RMs'} selected`;
}
const rpMselBtn = (kind, sel, label) => `<button type="button" class="select rp-msel ${sel.length ? 'has' : ''}" data-msel="${kind}" aria-haspopup="listbox" aria-expanded="false" aria-label="${esc(label)}: ${esc(rpMselLabel(kind, sel))}"><span>${esc(rpMselLabel(kind, sel))}</span></button>`;
function rpRenderFilters() {
  const S = rpState(); const D = S.draft; const sc = rpScope(); const el = $('#rpFilters'); if (!el) return;
  const t = todayISO(); const min = rpCampaignStart();
  const rmName = sc.rmLocked ? rpRmName(sc.rmLocked) : '';
  el.innerHTML = `<div class="rp-frow">
      <div class="control"><label for="rpDate">Date</label><input class="text-input" type="date" id="rpDate" min="${min}" max="${t}" value="${D.range === 'date' ? esc(D.date) : ''}" /></div>
      <div class="control"><label for="rpRange">Date Range</label><select class="select" id="rpRange">${RP_RANGES.map(([v, l]) => `<option value="${v}" ${D.range === v ? 'selected' : ''}>${l}</option>`).join('')}${D.range === 'date' ? `<option value="date" selected>Single date · ${dmy(D.date)}</option>` : ''}</select></div>
      ${D.range === 'custom' ? `<div class="control"><label for="rpFrom">From</label><input class="text-input" type="date" id="rpFrom" min="${min}" max="${t}" value="${esc(D.from || addDays(t, -29))}" /></div><div class="control"><label for="rpTo">To</label><input class="text-input" type="date" id="rpTo" min="${min}" max="${t}" value="${esc(D.to || t)}" /></div>` : ''}
      <div class="control"><label>Dealer</label>${rpMselBtn('dealers', D.dealers, 'Dealer')}</div>
      <div class="control"><label>Regional Manager</label>${sc.rmLocked ? `<div class="text-input rp-ro" aria-readonly="true" title="Reports show only your assigned dealers">${ico('lock')}<span>${esc(rmName)}</span></div>` : rpMselBtn('rms', D.rms, 'Regional Manager')}</div>
      <div class="control"><label>City</label>${rpMselBtn('cities', D.cities, 'City')}</div>
    </div>
    <div class="rp-frow2">
      <label class="rp-search">${ico('search')}<span class="sr-only">Search</span><input id="rpQ" type="search" autocomplete="off" placeholder="Search dealer name, city, Regional Manager or chassis number…" value="${esc(D.q || '')}" /></label>
      <button class="btn primary" data-rp="apply">${ico('funnel')}Apply Filters</button>
      <button class="btn" data-rp="reset">${ico('rotate-ccw')}Reset Filters</button>
      <span class="rp-dirty hidden" id="rpDirty">${ico('info')}Press Apply Filters to update the report</span>
    </div>
    <div class="rp-chips" id="rpChips"></div>`;
  icons(el); rpRenderChips(); rpDirty();
}
function rpDirty() { const S = rpState(); const d = $('#rpDirty'); if (d) d.classList.toggle('hidden', rpSame(S.draft, S.f)); const b = $('[data-rp="apply"]'); if (b) b.classList.toggle('pulse', !rpSame(S.draft, S.f)); }
function rpRenderChips() {
  const S = rpState(); const f = S.f; const el = $('#rpChips'); if (!el) return; const P = rpPeriod(f);
  const chip = (k, label, removable = true) => `<span class="chip on rp-chip">${esc(label)}${removable ? `<button type="button" data-rpchip="${k}" aria-label="Remove filter: ${esc(label)}">${ico('x')}</button>` : ''}</span>`;
  const names = (kind) => f[kind].map((v) => (rpMselOpts(kind).find((o) => o.v === v) || { l: v }).l);
  const cs = [chip('period', `${P.label === 'Single date' ? 'Date' : P.label}: ${P.text}`, !(f.range === '30'))];
  if (f.dealers.length) cs.push(chip('dealers', `Dealer: ${names('dealers').join(', ')}`));
  if (f.rms.length) cs.push(chip('rms', `RM: ${names('rms').join(', ')}`));
  if (f.cities.length) cs.push(chip('cities', `City: ${names('cities').join(', ')}`));
  if (f.q) cs.push(chip('q', `Search: “${f.q}”`));
  const n = S.data ? S.data.rows.length : null;
  el.innerHTML = `<span class="rp-chips-l">${ico('funnel')}Active filters</span>${cs.join('')}<span class="rp-count" id="rpCount">${n == null ? '' : `<b>${fmt(n)}</b> matching record${n === 1 ? '' : 's'}`}</span>`;
  icons(el);
}
function rpRun({ keepPage = false } = {}) {
  const S = rpState(); const card = $('#rpCard'); if (!card) return;
  if (!keepPage) S.page = 1;
  card.classList.add('loading');
  if (!$('.rp-loading', card)) card.insertAdjacentHTML('beforeend', `<div class="rp-loading" role="status"><span class="spin"></span>Loading report…</div>`);
  setTimeout(() => {
    if (!$('#rpCard')) return;
    S.data = rpCompute(S.tab, S.f); S.at = Date.now(); rpSave();
    rpRenderMeta(); rpRenderChips(); rpRenderKpis(); rpRenderRmSummary(); rpRenderTable();
    card.classList.remove('loading');
  }, 60);
}
function rpRenderMeta() {
  const S = rpState(); const el = $('#rpMeta'); if (!el || !S.data) return; const t = todayISO();
  el.innerHTML = `<span>${ico('calendar')}<b>Today</b> ${fmtDate(t, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
    <span>${ico('calendar-range')}<b>Period</b> ${esc(S.data.P.label === 'Single date' ? 'Single date' : S.data.P.label)} · ${esc(S.data.P.text)}</span>
    <span>${ico('refresh-cw')}<b>Data refreshed</b> ${clock12(new Date(S.at).toISOString())}<button type="button" class="link-btn" data-rp="refresh">Refresh</button></span>`;
  icons(el);
}
const rpBarColor = (v) => (v == null ? '#94A3B8' : v >= 90 ? '#10B981' : v >= 70 ? '#F59E0B' : '#EF4444');
function rpRenderKpis() {
  const S = rpState(); const el = $('#rpKpis'); if (!el || !S.data) return; const K = rpKpis(S.tab, S.data.rows);
  let cards;
  if (S.tab === 'leads') cards = [
    kpi({ label: 'Total Leads', value: K.total, icon: 'trending-up', color: '#10B981', desc: `Selected period · ${K.days} reporting day${K.days === 1 ? '' : 's'}` }),
    kpi({ label: 'Average Daily Leads', value: K.avg || 0, decimals: 1, text: K.avg == null ? 'Not Applicable' : null, icon: 'chart-line', color: '#14B8A6', desc: K.days ? `Total leads ÷ ${K.days} day${K.days === 1 ? '' : 's'}` : 'No reporting days' }),
    kpi({ label: 'Dealers Reported', value: K.reported, icon: 'store', color: '#6366F1', desc: `of ${K.dealers} dealer${K.dealers === 1 ? '' : 's'} in this view` }),
    kpi({ label: 'Zero Lead Submissions', value: K.zero, icon: 'circle-slash', color: '#3B82F6', desc: 'Confirmed 0 — counted as reported' }),
    kpi({ label: 'Pending Submissions', value: K.pendingToday + K.notReported, icon: 'hourglass', color: '#F59E0B', desc: `${K.pendingToday} pending today · ${K.notReported} not reported`, glow: K.pendingToday + K.notReported > 0 }),
  ];
  else if (S.tab === 'avail') cards = [
    kpi({ label: 'Vehicles in View', value: K.veh, icon: 'car', color: '#14B8A6', desc: `${K.rows} vehicle-day record${K.rows === 1 ? '' : 's'}` }),
    kpi({ label: 'Available', value: K.av, icon: 'circle-check-big', color: '#10B981', desc: 'Vehicle-days confirmed YES' }),
    kpi({ label: 'Not Available', value: K.un, icon: 'circle-x', color: '#EF4444', desc: 'Vehicle-days confirmed NO', glow: K.un > 0 }),
    kpi({ label: 'Not Verified', value: K.nv + K.pend, icon: 'clock', color: '#94A3B8', desc: `${K.pend} pending today · ${K.nv} earlier dates` }),
    kpi({ label: 'Avg. Ageing from Shipment', value: K.avgShip || 0, decimals: 1, suffix: K.avgShip == null ? '' : ' d', text: K.avgShip == null ? 'Not Applicable' : null, icon: 'hourglass', color: '#F0440A', desc: K.avgDeliv == null ? 'Latest date per vehicle' : `Avg. ${K.avgDeliv.toFixed(1)} d since delivery · latest date per vehicle` }),
  ];
  else if (S.tab === 'verif') cards = [
    kpi({ label: 'Total Verification Obligations', value: K.ob, icon: 'clipboard-list', color: '#14B8A6', desc: 'Vehicle-days in this view' }),
    kpi({ label: 'Available Confirmations', value: K.av, icon: 'circle-check-big', color: '#10B981', desc: 'Confirmed YES' }),
    kpi({ label: 'Not Available Confirmations', value: K.un, icon: 'circle-x', color: '#EF4444', desc: 'Confirmed NO' }),
    kpi({ label: 'Not Verified', value: K.nv + K.pend, icon: 'clock', color: '#94A3B8', desc: `${K.pend} pending today · ${K.nv} earlier dates` }),
    kpi({ label: 'Verification Completion', value: K.pct || 0, decimals: 1, suffix: K.pct == null ? '' : '%', text: K.pct == null ? 'Not Applicable' : null, icon: 'clipboard-check', color: '#F0440A', desc: `${K.av + K.un} of ${K.ob} verified`, bar: K.pct }),
  ];
  else {
    const P = (label, v, icon, desc) => kpi({ label, value: v || 0, decimals: 1, suffix: v == null ? '' : '%', text: v == null ? 'Not Applicable' : null, icon, color: rpBarColor(v), desc, bar: v });
    cards = [
      P('Lead Reporting On-Time', K.lead, 'trending-up', `${K.L.on} of ${K.L.ob} finalised lead reports`),
      P('Verification On-Time', K.ver, 'scan-line', `${K.V.on} of ${K.V.ob} finalised vehicle checks`),
      kpi({ label: 'Late Lead Submissions', value: K.L.late, icon: 'timer', color: '#F97316', desc: 'Submitted after the cut-off' }),
      kpi({ label: 'Late Verifications', value: K.V.late, icon: 'timer', color: '#F97316', desc: 'Vehicle checks after the cut-off' }),
      kpi({ label: 'Missing Lead Submissions', value: K.L.miss, icon: 'alarm-clock', color: '#EF4444', desc: 'Overdue — deadline passed' }),
      kpi({ label: 'Missing Verifications', value: K.V.miss, icon: 'alarm-clock', color: '#EF4444', desc: 'Vehicle checks overdue' }),
      P('Overall On-Time Compliance', K.overall, 'shield-check', `${K.L.on + K.V.on} of ${K.L.ob + K.V.ob} · deadline passed only`),
    ];
  }
  el.innerHTML = `<div class="kpi-grid ${S.tab === 'ontime' ? 'rp-k7' : 'k5'} rp-kpis">${cards.join('')}</div>`;
  icons(el); animateCounters(el);
}
function rpRenderRmSummary() {
  const S = rpState(); const el = $('#rpRmSum'); if (!el) return;
  if (S.tab !== 'ontime' || !S.data) { el.innerHTML = ''; return; }
  const rows = rpRmSummary(S.data.rows); const sel = S.f.rms;
  const pc = (v) => (v == null ? '<span class="muted">N/A</span>' : `<span class="rp-pc"><b>${v.toFixed(1)}%</b><i><s style="width:${v}%;background:${rpBarColor(v)}"></s></i></span>`);
  el.innerHTML = `<section class="card rp-rmsum"><div class="card-head"><div><h3>${ico('users')}RM Performance Summary</h3><p>Reporting discipline for the selected period · deadline-passed obligations only · select an RM to filter the detailed report</p></div>${sel.length ? `<button class="btn sm" data-rp="allrms">${ico('x')}Show all RMs</button>` : ''}</div>
    <div class="rp-scroll rp-scroll-sm"><table class="rp-table rp-sumtable"><thead><tr><th>Regional Manager</th><th class="num">Dealers</th><th>Lead On-Time %</th><th>Verification On-Time %</th><th>Overall Compliance %</th><th class="num">Late Submissions</th><th class="num">Missing Submissions</th></tr></thead>
    <tbody>${rows.length ? rows.map((r) => `<tr class="${sel.length === 1 && sel[0] === r.rmId ? 'sel' : ''}"><td><button type="button" class="rp-rmbtn" data-rprm="${esc(r.rmId)}" aria-label="Filter the report to ${esc(r.name)}"><span class="rm-dot"><i style="background:${r.color}"></i>${esc(r.name)}</span>${ico('chevron-right')}</button></td><td class="num">${r.dealers}</td><td>${pc(r.lead)}</td><td>${pc(r.ver)}</td><td>${pc(r.overall)}</td><td class="num">${r.late ? `<b class="t-or">${r.late}</b>` : 0}</td><td class="num">${r.miss ? `<b class="t-red">${r.miss}</b>` : 0}</td></tr>`).join('') : `<tr><td colspan="7" class="muted" style="padding:14px">No reporting obligations in this view.</td></tr>`}</tbody></table></div></section>`;
  icons(el);
}
function rpRenderTable() {
  const S = rpState(); const card = $('#rpCard'); if (!card || !S.data) return;
  const tab = S.tab; const hidden = rpHidden(tab); const cols = rpColumns(tab).filter((c) => c.req || !hidden.has(c.k));
  const rows = rpSorted(S.data.rows, tab); const size = S.size === 'all' ? Math.max(1, rows.length) : +S.size;
  const pages = Math.max(1, Math.ceil(rows.length / size)); if (S.page > pages) S.page = pages;
  const slice = rows.slice((S.page - 1) * size, S.page * size);
  const s = S.sort[tab] || { k: 'day', dir: -1 }; const tl = RP_TABS.find((t) => t.k === tab);
  const th = (c, extra = '') => `<th scope="col" class="${c.sticky ? `stk${c.sticky}` : ''} ${c.num ? 'num' : ''} ${c.group ? `g-${c.group}` : ''}" ${extra} aria-sort="${s.k === c.k ? (s.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" class="rp-sort" data-rpsort="${c.k}">${esc(c.label)}${ico(s.k === c.k ? (s.dir > 0 ? 'arrow-up' : 'arrow-down') : 'arrow-up-down')}</button></th>`;
  let head;
  if (tab === 'ontime') {
    let r1 = ''; let r2 = ''; let i = 0;
    while (i < cols.length) {
      const c = cols[i];
      if (!c.group) { r1 += th(c, 'rowspan="2"'); i += 1; continue; }
      let n = 0; while (cols[i + n] && cols[i + n].group === c.group) { r2 += th(cols[i + n]); n += 1; }
      r1 += `<th scope="colgroup" colspan="${n}" class="rp-grp g-${c.group}">${ico(c.group === 'lead' ? 'trending-up' : 'scan-line')}${c.group === 'lead' ? 'Lead Reporting' : 'Daily Verification'}</th>`; i += n;
    }
    head = `<tr class="rp-h1">${r1}</tr><tr class="rp-h2">${r2}</tr>`;
  } else head = `<tr class="rp-h1">${cols.map((c) => th(c)).join('')}</tr>`;
  const body = slice.map((r) => {
    const tr = `<tr data-key="${esc(r.key)}">${cols.map((c) => `<td class="${c.sticky ? `stk${c.sticky}` : ''} ${c.num ? 'num' : ''} ${c.wrap ? 'wrap' : ''} ${c.group ? `g-${c.group}` : ''}">${c.html(r)}</td>`).join('')}</tr>`;
    if (tab !== 'ontime' || !S.open.has(r.key)) return tr;
    return `${tr}<tr class="rp-sub"><td colspan="${cols.length}"><div class="rp-subwrap"><b>${ico('car')}Vehicle verifications · ${esc(r.dealer)} · ${dmy(r.day)} · cut-off ${hm12(r.vCut)}</b>
      <table class="rp-mini"><thead><tr><th>Chassis Number</th><th>Model</th><th>Colour</th><th>Arrival</th><th>Verification Time</th><th>Timing</th><th>Availability</th></tr></thead><tbody>${r.vs.map((x) => `<tr><td><span class="rp-chs"><span class="chassis">${esc((x.rec && x.rec.chassis) || x.a.chassis || x.v.chassis)}</span>${copyBtn((x.rec && x.rec.chassis) || x.a.chassis || x.v.chassis)}</span></td><td>${esc((Data.model(x.v.modelId) || {}).short || '—')}</td><td>${colourChip(x.v.colourId)}</td><td>${dmy(x.a.from)}</td><td>${x.rec ? rpTimeCell(x.rec.at, r.day) : rpDash}</td><td>${rpBadge(RP_TIME, x.tm)}</td><td>${x.rec ? rpBadge(RP_VER, x.rec.available ? 'available' : 'unavailable') : rpBadge(RP_VER, r.day === todayISO() ? 'pending' : 'notverified')}</td></tr>`).join('')}</tbody></table></div></td></tr>`;
  }).join('');
  const nums = []; for (let p = 1; p <= pages; p += 1) if (p === 1 || p === pages || Math.abs(p - S.page) <= 1) nums.push(p); else if (nums[nums.length - 1] !== '…') nums.push('…');
  const from = rows.length ? (S.page - 1) * size + 1 : 0; const to = Math.min(rows.length, S.page * size);
  const empty = !DB.allocations.length ? awaitingData('No campaign data yet', 'Reports appear once the campaign workbook is imported and vehicles are allocated to dealers.')
    : emptyState('search-x', 'No records match these filters', 'Try a wider date range, clear the search, or press Reset Filters.', '<button class="btn sm" data-rp="reset">Reset Filters</button>');
  card.innerHTML = `<div class="card-head rp-head"><div><h3>${ico(tl.icon)}${esc(tl.label)}</h3><p>${esc(S.data.P.text)} · one reporting date per row · read-only${tab === 'leads' ? ' · cumulative counted from each dealer\u2019s first campaign day' : tab === 'verif' ? ' · from each vehicle\u2019s arrival at the dealer' : tab === 'avail' ? ' · status, ageing and last verification as at each date' : ' · cut-offs as they applied on each date'}</p></div>
      <div class="rp-tools">
        <label class="rp-size">Rows <select class="select" id="rpSize" aria-label="Records per page">${[25, 50, 100, 250, 'all'].map((n) => `<option value="${n}" ${String(S.size) === String(n) ? 'selected' : ''}>${n === 'all' ? 'All' : n}</option>`).join('')}</select></label>
        <button class="btn sm" data-rp="cols" aria-haspopup="true">${ico('columns-3')}Columns${hidden.size ? ` <span class="rp-nb">${hidden.size} hidden</span>` : ''}</button>
        <button class="btn sm" data-rp="full" aria-pressed="${S.full}">${ico(S.full ? 'minimize-2' : 'maximize-2')}${S.full ? 'Exit full screen' : 'Full screen'}</button>
      </div></div>
    ${rows.length ? `<div class="rp-scroll" tabindex="0" aria-label="${esc(tl.label)} table"><table class="rp-table ${tab === 'ontime' ? 'two-head' : ''}"><thead>${head}</thead><tbody>${body}</tbody></table></div>
      <div class="rp-foot"><span>Showing <b>${fmt(from)}–${fmt(to)}</b> of <b>${fmt(rows.length)}</b> record${rows.length === 1 ? '' : 's'}</span>
        <div class="rp-pager" role="navigation" aria-label="Pages"><button class="btn sm ghost" data-rppg="${S.page - 1}" ${S.page <= 1 ? 'disabled' : ''} aria-label="Previous page">${ico('chevron-left')}</button>${nums.map((p) => (p === '…' ? '<span class="muted">…</span>' : `<button class="btn sm ${p === S.page ? 'primary' : 'ghost'}" data-rppg="${p}" ${p === S.page ? 'aria-current="page"' : ''}>${p}</button>`)).join('')}<button class="btn sm ghost" data-rppg="${S.page + 1}" ${S.page >= pages ? 'disabled' : ''} aria-label="Next page">${ico('chevron-right')}</button></div></div>`
    : `<div class="card-body">${empty}</div>`}`;
  card.classList.toggle('rp-full', !!S.full);
  icons(card);
  const n = $('#rpCount'); if (n) n.innerHTML = `<b>${fmt(rows.length)}</b> matching record${rows.length === 1 ? '' : 's'}`;
}
function rpApply() { const S = rpState(); S.f = rpSanitize({ ...S.draft, q: ($('#rpQ') || {}).value ?? S.draft.q }, rpScope()); S.draft = { ...S.f }; S.open.clear(); rpRenderFilters(); rpRun(); }
function rpOnClick(e) {
  const S = rpState();
  const tb = e.target.closest('[data-rptab]'); if (tb) { if (tb.dataset.rptab === S.tab) return; S.tab = tb.dataset.rptab; S.open.clear(); rpSave(); $$('[data-rptab]').forEach((b) => { const on = b.dataset.rptab === S.tab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); rpRun(); return; }
  const ms = e.target.closest('[data-msel]'); if (ms) { rpOpenMsel(ms); return; }
  const so = e.target.closest('[data-rpsort]'); if (so) { const k = so.dataset.rpsort; const cur = S.sort[S.tab] || { k: 'day', dir: -1 }; S.sort[S.tab] = { k, dir: cur.k === k ? -cur.dir : k === 'day' ? -1 : 1 }; rpSave(); rpRenderTable(); const b = $(`[data-rpsort="${k}"]`); if (b) b.focus(); return; }
  const pg = e.target.closest('[data-rppg]'); if (pg) { S.page = +pg.dataset.rppg; rpRenderTable(); const sc = $('.rp-scroll'); if (sc) sc.scrollTop = 0; return; }
  const x = e.target.closest('[data-rpx]'); if (x) { const k = x.dataset.rpx; if (S.open.has(k)) S.open.delete(k); else S.open.add(k); rpRenderTable(); const b = $(`[data-rpx="${CSS.escape(k)}"]`); if (b) b.focus(); return; }
  const rmb = e.target.closest('[data-rprm]'); if (rmb) { const id = rmb.dataset.rprm; S.f.rms = S.f.rms.length === 1 && S.f.rms[0] === id ? [] : [id]; S.draft = { ...S.f }; rpRenderFilters(); rpRun(); setTimeout(() => { const c = $('#rpCard'); if (c) c.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' }); }, 120); return; }
  const ch = e.target.closest('[data-rpchip]'); if (ch) { const k = ch.dataset.rpchip; if (k === 'period') Object.assign(S.f, { range: '30', date: '', from: '', to: '' }); else if (k === 'q') S.f.q = ''; else S.f[k] = []; S.draft = { ...S.f }; rpRenderFilters(); rpRun(); return; }
  const a = e.target.closest('[data-rp]'); if (!a) return; const act = a.dataset.rp;
  if (act === 'apply') rpApply();
  else if (act === 'reset') { S.f = RP_DEFAULT(); S.draft = { ...S.f }; S.open.clear(); rpRenderFilters(); rpRun(); }
  else if (act === 'refresh') rpRun({ keepPage: true });
  else if (act === 'allrms') { S.f.rms = []; S.draft = { ...S.f }; rpRenderFilters(); rpRun(); }
  else if (act === 'full') rpFull(!S.full);
  else if (act === 'cols') rpColsMenu(a);
  else if (act === 'xlsx') rpExportXlsx();
  else if (act === 'csv') rpExportCsv();
  else if (act === 'print') rpPrint();
}
function rpOnChange(e) {
  const S = rpState(); const D = S.draft; const id = e.target.id; const v = e.target.value;
  if (id === 'rpSize') { S.size = v === 'all' ? 'all' : +v; S.page = 1; rpSave(); rpRenderTable(); return; }
  if (id === 'rpDate') { if (v) { D.range = 'date'; D.date = v; } else { D.range = '30'; D.date = ''; } rpRenderFilters(); return; }
  if (id === 'rpRange') { if (v === 'date') return; D.range = v; D.date = ''; if (v === 'custom') { D.from = D.from || addDays(todayISO(), -29); D.to = D.to || todayISO(); } rpRenderFilters(); return; }
  if (id === 'rpFrom') { D.from = v; rpDirty(); return; }
  if (id === 'rpTo') { D.to = v; rpDirty(); return; }
}
function rpOnKey(e) {
  if (e.target.id === 'rpQ' && e.key === 'Enter') { e.preventDefault(); rpApply(); }
}
function rpFull(on) {
  const S = rpState(); S.full = on; document.body.classList.toggle('rp-noscroll', on); rpRenderTable();
  const b = $('[data-rp="full"]'); if (b) b.focus();
  if (on) { const esc2 = (e) => { if (e.key === 'Escape' && rpState().full) { document.removeEventListener('keydown', esc2); rpFull(false); } }; document.addEventListener('keydown', esc2); }
}
/* Multi-select popover (dealer / RM / city) */
function rpCloseMsel() { const p = $('#rpPop'); if (p) { if (p._cleanup) p._cleanup(); p.remove(); } $$('[data-msel][aria-expanded="true"]').forEach((b) => b.setAttribute('aria-expanded', 'false')); }
function rpOpenMsel(btn) {
  const kind = btn.dataset.msel; const open = $('#rpPop'); const same = open && open.dataset.kind === kind; rpCloseMsel(); if (same) return;
  const S = rpState(); const D = S.draft; const opts = rpMselOpts(kind); const title = { dealers: 'Dealers', rms: 'Regional Managers', cities: 'Cities' }[kind];
  const pop = document.createElement('div'); pop.className = 'rp-pop'; pop.id = 'rpPop'; pop.dataset.kind = kind; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', `Choose ${title}`);
  pop.innerHTML = `${opts.length > 6 ? `<label class="rp-pop-q">${ico('search')}<input type="search" placeholder="Find ${title.toLowerCase()}…" aria-label="Find ${title.toLowerCase()}" /></label>` : ''}
    <div class="rp-pop-acts"><button type="button" class="link-btn" data-pa="all">Select all</button><button type="button" class="link-btn" data-pa="none">Clear</button><span class="muted" data-pa-n></span></div>
    <div class="rp-pop-list" role="listbox" aria-multiselectable="true">${opts.length ? opts.map((o) => `<label class="rp-opt" data-t="${esc(`${o.l} ${o.sub || ''}`.toLowerCase())}"><input type="checkbox" value="${esc(o.v)}" ${D[kind].includes(o.v) ? 'checked' : ''} /><span>${esc(o.l)}${o.sub ? `<small>${esc(o.sub)}</small>` : ''}</span></label>`).join('') : '<p class="muted" style="padding:10px">Nothing to choose yet.</p>'}</div>
    <div class="rp-pop-foot"><button type="button" class="btn sm primary" data-pa="done">Done</button></div>`;
  document.body.appendChild(pop); icons(pop); btn.setAttribute('aria-expanded', 'true');
  const place = () => { const r = btn.getBoundingClientRect(); const w = Math.max(r.width, 270); let left = Math.min(r.left, window.innerWidth - w - 8); if (left < 8) left = 8; pop.style.width = `${w}px`; pop.style.left = `${left}px`; const h = pop.offsetHeight; let top = r.bottom + 6; if (top + h > window.innerHeight - 8) top = Math.max(8, r.top - h - 6); pop.style.top = `${top}px`; };
  place();
  const sync = () => { D[kind] = $$('.rp-opt input:checked', pop).map((x) => x.value); const lbl = rpMselLabel(kind, D[kind]); btn.querySelector('span').textContent = lbl; btn.classList.toggle('has', !!D[kind].length); $('[data-pa-n]', pop).textContent = D[kind].length ? `${D[kind].length} selected` : 'All'; rpDirty(); };
  $('[data-pa-n]', pop).textContent = D[kind].length ? `${D[kind].length} selected` : 'All';
  pop.addEventListener('change', sync);
  pop.addEventListener('input', (e) => { if (e.target.type !== 'search') return; const q = e.target.value.trim().toLowerCase(); $$('.rp-opt', pop).forEach((l) => l.classList.toggle('hidden', !!q && !l.dataset.t.includes(q))); });
  pop.addEventListener('click', (e) => { const b = e.target.closest('[data-pa]'); if (!b) return; const a = b.dataset.pa;
    if (a === 'done') { rpCloseMsel(); btn.focus(); return; }
    $$('.rp-opt:not(.hidden) input', pop).forEach((x) => { x.checked = a === 'all'; }); sync(); });
  const off = (e) => { if (!pop.contains(e.target) && !btn.contains(e.target)) rpCloseMsel(); };
  const key = (e) => { if (e.key === 'Escape') { rpCloseMsel(); btn.focus(); } };
  const onScroll = (e) => { if (!pop.contains(e.target)) place(); };
  setTimeout(() => document.addEventListener('mousedown', off), 0); document.addEventListener('keydown', key); window.addEventListener('scroll', onScroll, true); window.addEventListener('resize', place);
  pop._cleanup = () => { document.removeEventListener('mousedown', off); document.removeEventListener('keydown', key); window.removeEventListener('scroll', onScroll, true); window.removeEventListener('resize', place); };
  const first = $('input', pop); if (first) first.focus();
}
function rpColsMenu(anchor) {
  const S = rpState(); const tab = S.tab; const hidden = rpHidden(tab);
  openMenu(anchor, rpColumns(tab).map((c) => ({ html: `<span class="rp-colopt"><input type="checkbox" ${c.req || !hidden.has(c.k) ? 'checked' : ''} ${c.req ? 'disabled' : ''} tabindex="-1" aria-hidden="true" />${esc(c.label)}${c.req ? '<small>always shown</small>' : ''}</span>`, run: () => {
    if (c.req) return; const h = rpHidden(tab); if (h.has(c.k)) h.delete(c.k); else h.add(c.k); store.set(`bdcc.rp.cols.${tab}`, [...h]); rpRenderTable(); setTimeout(() => { const b = $('[data-rp="cols"]'); if (b) rpColsMenu(b); }, 0);
  } })));
}

/* ===================== 10e. REPORTS — Excel (.xlsx) writer, CSV and print =====================
   A small self-contained XLSX writer (stored ZIP + SpreadsheetML) so report files carry real
   formatting: styled headers, column widths, Excel dates and times, frozen header rows,
   AutoFilter, conditional formatting on status columns and SUBTOTAL totals. */
const XL = (() => {
  const enc = new TextEncoder();
  const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n += 1) { let c = n; for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = (b) => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i += 1) c = CRC[(c ^ b[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  function zip(files) {
    const now = new Date(); const dt = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xFFFF; const dd = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xFFFF;
    const parts = []; const central = []; let off = 0;
    files.forEach((f) => {
      const name = enc.encode(f.name); const data = typeof f.data === 'string' ? enc.encode(f.data) : f.data; const crc = crc32(data);
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0, true); h.setUint16(8, 0, true); h.setUint16(10, dt, true); h.setUint16(12, dd, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, name.length, true); h.setUint16(28, 0, true);
      parts.push(new Uint8Array(h.buffer), name, data);
      const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0, true); c.setUint16(10, 0, true); c.setUint16(12, dt, true); c.setUint16(14, dd, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, name.length, true); c.setUint32(42, off, true);
      central.push(new Uint8Array(c.buffer), name); off += 30 + name.length + data.length;
    });
    const cSize = central.reduce((a, b) => a + b.length, 0);
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, cSize, true); e.setUint32(16, off, true);
    const all = [...parts, ...central, new Uint8Array(e.buffer)]; const out = new Uint8Array(all.reduce((a, b) => a + b.length, 0)); let p = 0; all.forEach((b) => { out.set(b, p); p += b.length; }); return out;
  }
  const x = (s) => String(s ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const col = (i) => { let s = ''; i += 1; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; };
  /* Colours: [font, fill] */
  const PAL = { green: ['FF065F46', 'FFD1FAE5'], blue: ['FF1E40AF', 'FFDBEAFE'], amber: ['FF92400E', 'FFFEF3C7'], grey: ['FF475569', 'FFE2E8F0'], red: ['FF991B1B', 'FFFEE2E2'], orange: ['FF9A3412', 'FFFFEDD5'] };
  const PAL_KEYS = Object.keys(PAL);
  const FMT = { date: 164, time: 165, dt: 166, dec1: 167, pct1: 168 };
  /* style table: name -> [numFmtId, fontId, fillId, borderId, align] */
  const FONTS = ['<font><sz val="10"/><name val="Calibri"/><family val="2"/></font>', '<font><b/><sz val="16"/><color rgb="FF08663E"/><name val="Calibri"/><family val="2"/></font>', '<font><i/><sz val="10"/><color rgb="FF475569"/><name val="Calibri"/><family val="2"/></font>', '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/><family val="2"/></font>', '<font><b/><sz val="10"/><name val="Calibri"/><family val="2"/></font>', '<font><sz val="10"/><name val="Consolas"/><family val="3"/></font>', ...PAL_KEYS.map((k) => `<font><b/><sz val="10"/><color rgb="${PAL[k][0]}"/><name val="Calibri"/><family val="2"/></font>`)];
  const fill = (rgb) => `<fill><patternFill patternType="solid"><fgColor rgb="${rgb}"/><bgColor indexed="64"/></patternFill></fill>`;
  const FILLS = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>', fill('FF0B5D3B'), fill('FF0F766E'), fill('FFC2410C'), fill('FFF1F5F9'), ...PAL_KEYS.map((k) => fill(PAL[k][1]))];
  const BORDERS = ['<border><left/><right/><top/><bottom/><diagonal/></border>', '<border><left style="thin"><color rgb="FFCBD5E1"/></left><right style="thin"><color rgb="FFCBD5E1"/></right><top style="thin"><color rgb="FFCBD5E1"/></top><bottom style="thin"><color rgb="FFCBD5E1"/></bottom><diagonal/></border>', '<border><left/><right/><top style="medium"><color rgb="FF0B5D3B"/></top><bottom style="medium"><color rgb="FF0B5D3B"/></bottom><diagonal/></border>'];
  const A = { l: '<alignment vertical="center"/>', w: '<alignment vertical="center" wrapText="1"/>', c: '<alignment horizontal="center" vertical="center"/>', cw: '<alignment horizontal="center" vertical="center" wrapText="1"/>', r: '<alignment horizontal="right" vertical="center"/>' };
  const ST = { def: [0, 0, 0, 0, null], title: [0, 1, 0, 0, null], meta: [0, 2, 0, 0, null], bold: [0, 4, 0, 0, null], hdr: [0, 3, 2, 1, 'cw'], grpLead: [0, 3, 3, 1, 'c'], grpVer: [0, 3, 4, 1, 'c'], grpNone: [0, 3, 2, 1, 'c'],
    txt: [0, 0, 0, 1, 'l'], wrap: [0, 0, 0, 1, 'w'], ctr: [0, 0, 0, 1, 'c'], mono: [49, 5, 0, 1, 'l'], num: [3, 0, 0, 1, 'r'], dec1: [FMT.dec1, 0, 0, 1, 'r'], pct1: [FMT.pct1, 0, 0, 1, 'r'], date: [FMT.date, 0, 0, 1, 'c'], time: [FMT.time, 0, 0, 1, 'c'], dt: [FMT.dt, 0, 0, 1, 'c'],
    tot: [0, 4, 5, 2, 'l'], totNum: [3, 4, 5, 2, 'r'], kLabel: [0, 4, 5, 1, 'l'], kVal: [3, 4, 0, 1, 'r'], kDec: [FMT.dec1, 4, 0, 1, 'r'], kPct: [FMT.pct1, 4, 0, 1, 'r'], kNote: [0, 2, 0, 1, 'w'] };
  PAL_KEYS.forEach((k, i) => { ST[`st_${k}`] = [0, 6 + i, 6 + i, 1, 'c']; });
  const SNAMES = Object.keys(ST); const SIDX = Object.fromEntries(SNAMES.map((n, i) => [n, i]));
  const stylesXml = () => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="5"><numFmt numFmtId="164" formatCode="dd\\-mmm\\-yyyy"/><numFmt numFmtId="165" formatCode="h:mm AM/PM"/><numFmt numFmtId="166" formatCode="dd\\-mmm\\-yyyy h:mm AM/PM"/><numFmt numFmtId="167" formatCode="0.0"/><numFmt numFmtId="168" formatCode="0.0%"/></numFmts>
<fonts count="${FONTS.length}">${FONTS.join('')}</fonts><fills count="${FILLS.length}">${FILLS.join('')}</fills><borders count="${BORDERS.length}">${BORDERS.join('')}</borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="${SNAMES.length}">${SNAMES.map((n) => { const [nf, fo, fi, bo, al] = ST[n]; return `<xf numFmtId="${nf}" fontId="${fo}" fillId="${fi}" borderId="${bo}" xfId="0"${nf ? ' applyNumberFormat="1"' : ''} applyFont="1" applyFill="1" applyBorder="1"${al ? ` applyAlignment="1">${A[al]}</xf>` : '/>'}`; }).join('')}</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
<dxfs count="${PAL_KEYS.length}">${PAL_KEYS.map((k) => `<dxf><font><b/><color rgb="${PAL[k][0]}"/></font><fill><patternFill patternType="solid"><bgColor rgb="${PAL[k][1]}"/></patternFill></fill></dxf>`).join('')}</dxfs></styleSheet>`;
  const serial = (iso) => (Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) - Date.UTC(1899, 11, 30)) / 86400000;
  const tod = (ts) => { const o = colomboParts(new Date(ts)); return (+o.hour * 3600 + +o.minute * 60 + +o.second) / 86400; };
  const hmv = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return (h * 3600 + m * 60) / 86400; };
  /* cell: null | {t:'s'|'n'|'d'|'tm'|'dt'|'hm'|'f', v, s:style, f:formula} */
  function cellXml(c, ref) {
    if (!c) return '';
    const s = SIDX[c.s] ?? 0;
    if (c.t === 'f') return `<c r="${ref}" s="${s}"><f>${x(c.f)}</f>${c.v != null ? `<v>${c.v}</v>` : ''}</c>`;
    if (c.t === 'n') return Number.isFinite(c.v) ? `<c r="${ref}" s="${s}"><v>${c.v}</v></c>` : '';
    if (c.t === 'd') return `<c r="${ref}" s="${s}"><v>${serial(c.v)}</v></c>`;
    if (c.t === 'tm') return `<c r="${ref}" s="${s}"><v>${tod(c.v).toFixed(8)}</v></c>`;
    if (c.t === 'dt') return `<c r="${ref}" s="${s}"><v>${(serial(isoOfTs(c.v)) + tod(c.v)).toFixed(8)}</v></c>`;
    if (c.t === 'hm') return `<c r="${ref}" s="${s}"><v>${hmv(c.v).toFixed(8)}</v></c>`;
    if (c.v === '' || c.v == null) return `<c r="${ref}" s="${s}"/>`;
    return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${x(c.v)}</t></is></c>`;
  }
  function sheetXml(sh, idx) {
    const nCols = Math.max(1, ...sh.rows.map((r) => r.cells.length));
    const last = `${col(nCols - 1)}${Math.max(1, sh.rows.length)}`;
    const pane = sh.freeze ? (() => { const { r, c } = sh.freeze; const tl = `${col(c)}${r + 1}`; const ap = r && c ? 'bottomRight' : r ? 'bottomLeft' : 'topRight'; return `<pane${c ? ` xSplit="${c}"` : ''}${r ? ` ySplit="${r}"` : ''} topLeftCell="${tl}" activePane="${ap}" state="frozen"/><selection pane="${ap}" activeCell="${tl}" sqref="${tl}"/>`; })() : '';
    const rows = sh.rows.map((r, i) => `<row r="${i + 1}"${r.ht ? ` ht="${r.ht}" customHeight="1"` : ''}>${r.cells.map((c, j) => cellXml(c, `${col(j)}${i + 1}`)).join('')}</row>`).join('');
    const cf = (sh.cf || []).map((g, gi) => `<conditionalFormatting sqref="${g.sqref}">${g.rules.map((rl, ri) => `<cfRule type="cellIs" dxfId="${PAL_KEYS.indexOf(rl.x)}" priority="${gi * 20 + ri + 1}" operator="equal"><formula>"${x(rl.text)}"</formula></cfRule>`).join('')}</conditionalFormatting>`).join('');
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:${last}"/>
<sheetViews><sheetView workbookViewId="0"${idx === 0 ? ' tabSelected="1"' : ''} zoomScale="100">${pane}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>
<cols>${sh.cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>
<sheetData>${rows}</sheetData>${sh.autofilter ? `<autoFilter ref="${sh.autofilter}"/>` : ''}${sh.merges && sh.merges.length ? `<mergeCells count="${sh.merges.length}">${sh.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : ''}${cf}
<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
  }
  function book(sheets) {
    const names = sheets.map((s) => x(s.name.slice(0, 31)));
    const defs = []; sheets.forEach((s, i) => { if (s.autofilter) defs.push(`<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${names[i]}'!${s.autofilter.replace(/([A-Z]+)(\d+)/g, '$$$1$$$2')}</definedName>`); if (s.printTitles) defs.push(`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${names[i]}'!${s.printTitles}</definedName>`); });
    const files = [
      { name: '[Content_Types].xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((s, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/><Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/></Types>` },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/extended-properties" Target="docProps/app.xml"/></Relationships>' },
      { name: 'docProps/core.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${x(sheets[0].title || 'Report')}</dc:title><dc:creator>BIKE DEALER CAR CORNER</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>` },
      { name: 'docProps/app.xml', data: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>BIKE DEALER CAR CORNER</Application></Properties>' },
      { name: 'xl/workbook.xml', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets>${defs.length ? `<definedNames>${defs.join('')}</definedNames>` : ''}</workbook>` },
      { name: 'xl/_rels/workbook.xml.rels', data: `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>` },
      { name: 'xl/styles.xml', data: stylesXml() },
      ...sheets.map((s, i) => ({ name: `xl/worksheets/sheet${i + 1}.xml`, data: sheetXml(s, i) })),
    ];
    return zip(files);
  }
  return { book, col, PAL_KEYS };
})();

/* ---- building the report workbook ---- */
function rpFilterText(f) {
  const nm = (kind) => (f[kind].length ? f[kind].map((v) => (rpMselOpts(kind).find((o) => o.v === v) || { l: v }).l).join(', ') : 'All');
  const sc = rpScope();
  return `Dealer: ${nm('dealers')} · Regional Manager: ${sc.rmLocked ? `${rpRmName(sc.rmLocked)} (own dealers only)` : nm('rms')} · City: ${nm('cities')} · Search: ${f.q ? `“${f.q}”` : '—'}`;
}
const rpFileBase = (tab, P) => `${{ leads: 'Daily_Leads_Report', verif: 'Daily_Verification_Report', avail: 'Vehicle_Availability_Report', ontime: 'On-Time_Reporting_Performance' }[tab]}_${P.from}_to_${P.to}`;
const rpStatusX = { leads: RP_LEAD, verif: RP_VER, avail: RP_VER, ontime: RP_TIME };
function rpBuildWorkbook() {
  const S = rpState(); const tab = S.tab; const { P, rows: raw } = S.data; const rows = rpSorted(raw, tab);
  const cols = rpColumns(tab); const tl = RP_TABS.find((t) => t.k === tab); const n = cols.length; const lastC = XL.col(n - 1);
  const gen = `Generated ${fullStamp(new Date().toISOString())} (Sri Lanka time) by ${state.user.name || 'User'} · ${rows.length} record${rows.length === 1 ? '' : 's'}`;
  const meta = [
    { ht: 26, cells: [{ t: 's', v: `BIKE DEALER CAR CORNER — ${tl.label}`, s: 'title' }] },
    { cells: [{ t: 's', v: `Reporting period: ${P.label === 'Single date' ? 'Single date' : P.label} · ${P.from === P.to ? dmy(P.from) : `${dmy(P.from)} to ${dmy(P.to)}`}`, s: 'meta' }] },
    { cells: [{ t: 's', v: `Filters: ${rpFilterText(S.f)}`, s: 'meta' }] },
    { cells: [{ t: 's', v: gen, s: 'meta' }] },
  ];
  const merges = ['A1', 'A2', 'A3', 'A4'].map((a) => `${a}:${lastC}${a.slice(1)}`);
  const grp = tab === 'ontime';
  const sheetRows = [...meta];
  if (grp) { sheetRows.push({ ht: 20, cells: cols.map((c) => ({ t: 's', v: c.group === 'lead' ? 'Lead Reporting' : c.group === 'ver' ? 'Daily Verification' : '', s: c.group === 'lead' ? 'grpLead' : c.group === 'ver' ? 'grpVer' : 'grpNone' })) });
    ['lead', 'ver'].forEach((g) => { const idx = cols.map((c, i) => (c.group === g ? i : -1)).filter((i) => i >= 0); if (idx.length > 1) merges.push(`${XL.col(idx[0])}5:${XL.col(idx[idx.length - 1])}5`); });
  } else sheetRows.push({ cells: [] });
  const hdrRow = sheetRows.length + 1;
  sheetRows.push({ ht: 32, cells: cols.map((c) => ({ t: 's', v: c.label, s: 'hdr' })) });
  const first = hdrRow + 1;
  rows.forEach((r) => sheetRows.push({ cells: cols.map((c) => {
    const v = c.xl(r); if (!v) return { t: 's', v: '', s: c.num ? 'num' : 'ctr' };
    const s = v.st === 'status' ? 'ctr' : v.st === 'mono' ? 'mono' : v.st === 'center' ? 'ctr' : v.t === 'd' ? 'date' : v.t === 'tm' || v.t === 'hm' ? 'time' : v.t === 'dt' ? 'dt' : v.t === 'n' ? 'num' : c.wrap ? 'wrap' : 'txt';
    return { ...v, s };
  }) }));
  const lastRow = first + rows.length - 1;
  /* totals */
  const tot = cols.map(() => null); tot[0] = { t: 's', v: 'Total', s: 'tot' }; for (let i = 1; i < n; i += 1) tot[i] = { t: 's', v: '', s: 'tot' };
  tot[1] = { t: 's', v: `${rows.length} record${rows.length === 1 ? '' : 's'}`, s: 'tot' };
  const li = cols.findIndex((c) => c.k === 'leads');
  if (li >= 0 && rows.length) tot[li] = { t: 'f', f: `SUBTOTAL(9,${XL.col(li)}${first}:${XL.col(li)}${lastRow})`, v: sum(rows.map((r) => r.leads)), s: 'totNum' };
  sheetRows.push({ cells: tot });
  /* conditional formatting on every status column */
  const cf = []; const statusMaps = { status: rpStatusX[tab], lt: RP_TIME, vt: RP_TIME, overall: RP_OVERALL };
  cols.forEach((c, i) => { const m = statusMaps[c.k]; if (!m || !rows.length) return; cf.push({ sqref: `${XL.col(i)}${first}:${XL.col(i)}${lastRow}`, rules: Object.values(m).map((o) => ({ text: o.label, x: o.x })) }); });
  const report = { name: 'Report', title: tl.label, cols: cols.map((c) => c.w), rows: sheetRows, merges, freeze: { r: hdrRow, c: 2 }, autofilter: rows.length ? `A${hdrRow}:${lastC}${lastRow}` : null, printTitles: `$${grp ? 5 : hdrRow}:$${hdrRow}`, cf };
  /* summary sheet */
  const K = rpKpis(tab, raw); const sumRows = [{ ht: 26, cells: [{ t: 's', v: `${tl.label} — Summary`, s: 'title' }] }, { cells: [{ t: 's', v: `Reporting period: ${P.text}`, s: 'meta' }] }, { cells: [{ t: 's', v: `Filters: ${rpFilterText(S.f)}`, s: 'meta' }] }, { cells: [{ t: 's', v: gen, s: 'meta' }] }, { cells: [] },
    { ht: 22, cells: [{ t: 's', v: 'Measure', s: 'hdr' }, { t: 's', v: 'Value', s: 'hdr' }, { t: 's', v: 'How it is calculated', s: 'hdr' }] }];
  const kv = (label, v, note, style = 'kVal') => sumRows.push({ cells: [{ t: 's', v: label, s: 'kLabel' }, v == null ? { t: 's', v: 'Not Applicable', s: 'kNote' } : { t: 'n', v, s: style }, { t: 's', v: note, s: 'kNote' }] });
  if (tab === 'leads') {
    kv('Total Leads', K.total, 'Sum of reported daily leads in the selected period (cumulative values are never added together)');
    kv('Average Daily Leads', K.avg == null ? null : Math.round(K.avg * 10) / 10, `Total leads ÷ ${K.days} reporting day(s)`, 'kDec');
    kv('Dealers Reported', K.reported, `Dealers with at least one submission, of ${K.dealers} in this view`);
    kv('Zero Lead Submissions', K.zero, 'Explicit zero-lead confirmations (counted as reported)');
    kv('Pending Submissions', K.pendingToday + K.notReported, `${K.pendingToday} pending today · ${K.notReported} not reported on earlier dates`);
  } else if (tab === 'avail') {
    kv('Vehicles in View', K.veh, `${K.rows} vehicle-day records (one row per vehicle per date at a dealer)`);
    kv('Available', K.av, 'Vehicle-days confirmed YES'); kv('Not Available', K.un, 'Vehicle-days confirmed NO');
    kv('Not Verified', K.nv + K.pend, `${K.pend} pending today · ${K.nv} not verified on earlier dates`);
    kv('Average Ageing from Shipment (days)', K.avgShip == null ? null : Math.round(K.avgShip * 10) / 10, 'Days from shipment date, at the latest date in view for each vehicle', 'kDec');
    kv('Average Ageing from Delivery (days)', K.avgDeliv == null ? null : Math.round(K.avgDeliv * 10) / 10, 'Days since delivery to the dealer, at the latest date in view for each vehicle', 'kDec');
  } else if (tab === 'verif') {
    kv('Total Verification Obligations', K.ob, 'One per vehicle per day from its arrival at the dealer');
    kv('Available Confirmations', K.av, 'Confirmed YES'); kv('Not Available Confirmations', K.un, 'Confirmed NO');
    kv('Not Verified', K.nv + K.pend, `${K.pend} pending today · ${K.nv} not verified on earlier dates`);
    kv('Verification Completion %', K.pct == null ? null : K.pct / 100, '(Available + Not Available) ÷ obligations', 'kPct');
  } else {
    kv('Lead Reporting On-Time %', K.lead == null ? null : K.lead / 100, `${K.L.on} on time ÷ ${K.L.ob} lead obligations whose deadline has passed`, 'kPct');
    kv('Verification On-Time %', K.ver == null ? null : K.ver / 100, `${K.V.on} on time ÷ ${K.V.ob} vehicle verifications whose deadline has passed`, 'kPct');
    kv('Late Lead Submissions', K.L.late, 'Submitted after the cut-off that applied on the date');
    kv('Late Verifications', K.V.late, 'Vehicle checks after the cut-off');
    kv('Missing Lead Submissions', K.L.miss, 'Overdue: no submission and deadline passed');
    kv('Missing Verifications', K.V.miss, 'Overdue vehicle checks');
    kv('Overall On-Time Compliance %', K.overall == null ? null : K.overall / 100, 'All on-time lead and verification submissions ÷ all deadline-passed obligations', 'kPct');
    sumRows.push({ cells: [] }, { ht: 22, cells: ['Regional Manager', 'Dealers', 'Lead On-Time %', 'Verification On-Time %', 'Overall Compliance %', 'Late Submissions', 'Missing Submissions'].map((h) => ({ t: 's', v: h, s: 'hdr' })) });
    rpRmSummary(raw).forEach((r) => sumRows.push({ cells: [{ t: 's', v: r.name, s: 'txt' }, { t: 'n', v: r.dealers, s: 'num' }, ...[r.lead, r.ver, r.overall].map((v) => (v == null ? { t: 's', v: 'N/A', s: 'ctr' } : { t: 'n', v: v / 100, s: 'pct1' })), { t: 'n', v: r.late, s: 'num' }, { t: 'n', v: r.miss, s: 'num' }] }));
  }
  const sheets = [report, { name: 'Summary', cols: [34, 16, 70, 22, 20, 16, 18], rows: sumRows, merges: ['A1:C1', 'A2:C2', 'A3:C3', 'A4:C4'], freeze: null }];
  if (tab === 'ontime') {
    const vh = ['Reporting Date', 'Dealer Business Name', 'City', 'Regional Manager', 'Chassis Number', 'Vehicle Model', 'Vehicle Colour', 'Arrival Date', 'Verification Cut-off', 'Verification Date & Time', 'Timing', 'Availability'];
    const vrows = [{ ht: 26, cells: [{ t: 's', v: 'Vehicle verification timestamps', s: 'title' }] }, { cells: [{ t: 's', v: `Reporting period: ${P.text} · one row per vehicle per reporting date`, s: 'meta' }] }, { cells: [] }, { ht: 30, cells: vh.map((h) => ({ t: 's', v: h, s: 'hdr' })) }];
    rows.forEach((r) => r.vs.forEach((x) => { const ch = (x.rec && x.rec.chassis) || x.a.chassis || x.v.chassis; const avl = x.rec ? (x.rec.available ? 'Available' : 'Not Available') : r.day === todayISO() ? 'Pending Verification' : 'Not Verified';
      vrows.push({ cells: [{ t: 'd', v: r.day, s: 'date' }, { t: 's', v: r.dealer, s: 'txt' }, { t: 's', v: r.city, s: 'txt' }, { t: 's', v: r.rmName, s: 'txt' }, { t: 's', v: ch, s: 'mono' }, { t: 's', v: (Data.model(x.v.modelId) || {}).short || '', s: 'txt' }, { t: 's', v: colourInfo(x.v.colourId).name, s: 'txt' }, { t: 'd', v: x.a.from, s: 'date' }, { t: 'hm', v: x.cut, s: 'time' }, x.rec ? { t: 'dt', v: x.rec.at, s: 'dt' } : { t: 's', v: '', s: 'ctr' }, { t: 's', v: RP_TIME[x.tm].label, s: 'ctr' }, { t: 's', v: avl, s: 'ctr' }] }); }));
    const vl = vrows.length; const vcf = vl > 4 ? [{ sqref: `K5:K${vl}`, rules: Object.values(RP_TIME).map((o) => ({ text: o.label, x: o.x })) }, { sqref: `L5:L${vl}`, rules: Object.values(RP_VER).map((o) => ({ text: o.label, x: o.x })) }] : [];
    sheets.push({ name: 'Vehicle Detail', cols: [14, 30, 16, 20, 22, 14, 15, 14, 13, 22, 15, 20], rows: vrows, merges: ['A1:L1', 'A2:L2'], freeze: { r: 4, c: 2 }, autofilter: vl > 4 ? `A4:L${vl}` : null, cf: vcf });
  }
  return XL.book(sheets);
}
async function rpExportXlsx() {
  const S = rpState(); if (!S.data) return;
  if (!S.data.rows.length) { toast('Nothing to export', 'No records match the current filters.', 'info'); return; }
  try {
    const bytes = rpBuildWorkbook();
    const ok = await saveFile(`${rpFileBase(S.tab, S.data.P)}.xlsx`, bytes, `${fmt(S.data.rows.length)} records exported to Excel.`);
    if (ok) Data.log({ action: 'Report exported', next: `${RP_TABS.find((t) => t.k === S.tab).label} · Excel · ${S.data.rows.length} records`, remarks: `${S.data.P.text} · ${rpFilterText(S.f)}` }), Data.save();
  } catch (err) { toast('Export failed', err.message, 'error'); }
}
async function rpExportCsv() {
  const S = rpState(); if (!S.data) return;
  if (!S.data.rows.length) { toast('Nothing to export', 'No records match the current filters.', 'info'); return; }
  const cols = rpColumns(S.tab); const rows = rpSorted(S.data.rows, S.tab);
  const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const text = `\uFEFF${[cols.map((c) => q(c.label)).join(','), ...rows.map((r) => cols.map((c) => q(c.csv(r))).join(','))].join('\r\n')}\r\n`;
  const ok = await saveFile(`${rpFileBase(S.tab, S.data.P)}.csv`, text, `${fmt(rows.length)} records exported to CSV.`);
  if (ok) { Data.log({ action: 'Report exported', next: `${RP_TABS.find((t) => t.k === S.tab).label} · CSV · ${rows.length} records`, remarks: `${S.data.P.text} · ${rpFilterText(S.f)}` }); Data.save(); }
}
/* Print: all matching records (not just the current page), visible columns, landscape */
function rpPrint() {
  const S = rpState(); if (!S.data) return;
  if (!S.data.rows.length) { toast('Nothing to print', 'No records match the current filters.', 'info'); return; }
  const tab = S.tab; const hidden = rpHidden(tab); const cols = rpColumns(tab).filter((c) => c.req || !hidden.has(c.k)); const rows = rpSorted(S.data.rows, tab); const tl = RP_TABS.find((t) => t.k === tab);
  const K = rpKpis(tab, S.data.rows); const pc = (v) => (v == null ? 'N/A' : `${v.toFixed(1)}%`);
  const kp = tab === 'leads' ? [['Total Leads', K.total], ['Average Daily Leads', K.avg == null ? 'N/A' : K.avg.toFixed(1)], ['Dealers Reported', `${K.reported} of ${K.dealers}`], ['Zero Lead Submissions', K.zero], ['Pending Submissions', K.pendingToday + K.notReported]]
    : tab === 'avail' ? [['Vehicles', K.veh], ['Available', K.av], ['Not Available', K.un], ['Not Verified', K.nv + K.pend], ['Avg. Ageing from Shipment', K.avgShip == null ? 'N/A' : `${K.avgShip.toFixed(1)} d`]]
    : tab === 'verif' ? [['Verification Obligations', K.ob], ['Available', K.av], ['Not Available', K.un], ['Not Verified', K.nv + K.pend], ['Completion', pc(K.pct)]]
      : [['Lead On-Time', pc(K.lead)], ['Verification On-Time', pc(K.ver)], ['Late Leads', K.L.late], ['Late Verifications', K.V.late], ['Missing Leads', K.L.miss], ['Missing Verifications', K.V.miss], ['Overall Compliance', pc(K.overall)]];
  const statusMaps = { status: rpStatusX[tab], lt: RP_TIME, vt: RP_TIME, overall: RP_OVERALL };
  const cell = (c, r) => { const m = statusMaps[c.k]; const t = c.csv(r); if (m) { const o = Object.values(m).find((z) => z.label === t); return `<td class="pp-st pp-${o ? o.x : 'grey'}">${esc(t || '—')}</td>`; } if (c.k === 'day') return `<td>${dmy(r.day)}</td>`; return `<td class="${c.num ? 'num' : ''} ${c.k === 'chassis' ? 'mono' : ''}">${esc(c.date || c.k === 'subDate' || c.k === 'verDate' || c.k === 'arrival' ? (t ? dmy(t) : '—') : t === '' || t == null ? '—' : t)}</td>`; };
  let el = $('#rpPrint'); if (el) el.remove();
  el = document.createElement('div'); el.id = 'rpPrint';
  el.innerHTML = `<header><div class="pp-brand">BIKE DEALER CAR CORNER</div><h1>${esc(tl.label)}</h1>
    <p><b>Reporting period:</b> ${esc(S.data.P.label === 'Single date' ? 'Single date' : S.data.P.label)} · ${esc(S.data.P.text)}</p><p><b>Filters:</b> ${esc(rpFilterText(S.f))}</p>
    <p><b>Generated:</b> ${fullStamp(new Date().toISOString())} (Sri Lanka time) by ${esc(state.user.name || '')} · ${rows.length} record${rows.length === 1 ? '' : 's'}</p>
    <div class="pp-k">${kp.map(([l, v]) => `<span><small>${esc(l)}</small><b>${esc(String(v))}</b></span>`).join('')}</div></header>
    <table><thead><tr>${cols.map((c) => `<th class="${c.num ? 'num' : ''}">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${cols.map((c) => cell(c, r)).join('')}</tr>`).join('')}</tbody></table>`;
  document.body.appendChild(el); document.documentElement.classList.add('rp-printing');
  let started = false; const before = () => { started = true; };
  const done = () => { document.documentElement.classList.remove('rp-printing'); window.removeEventListener('afterprint', done); window.removeEventListener('beforeprint', before); const p = $('#rpPrint'); if (p) p.remove(); };
  window.addEventListener('beforeprint', before); window.addEventListener('afterprint', done);
  setTimeout(() => { try { window.print(); } catch (e) { /* blocked */ }
    setTimeout(() => { if (!started) { done(); toast('Printing is not available here', 'This view blocks the print window. Use Export Excel, or open the app file in your browser to print.', 'warning', 6000); } }, 1200); }, 50);
}

/* ===================== 11a. HOSTED MODE — server connection =====================
   When the app is served by the BIKE DEALER CAR CORNER server (window.BDCC_SERVER), all data lives on
   the server: the browser loads the records the signed-in user may see, sends only the records it
   changes, and the server checks every change against the user's role. Sign-in, sessions and
   passwords are handled by the server. Without the server the app keeps its single-file behaviour. */
const SERVER = !!window.BDCC_SERVER;
const Sync = (() => {
  const SC = window.BDCCSync;
  let base = new Map(); let srvHash = new Map(); let rev = 0;
  let timer = null; let inflight = null; let again = false; let remote = null; let poller = null; let lastInput = Date.now();
  let offline = false; let retryMs = 2000; let creds = null; let credsAt = 0;
  const FRONT = new Set(['activity', 'notifs', 'pwRequests']);
  const replace = (t, s) => { Object.keys(t).forEach((k) => { delete t[k]; }); Object.assign(t, s); };
  const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  const front = (p) => { const parts = SC.split(p); return FRONT.has(parts[parts.length - 2]); };
  ['pointerdown', 'keydown', 'input'].forEach((ev) => document.addEventListener(ev, () => { lastInput = Date.now(); }, true));

  async function api(method, url, body, { keepalive = false } = {}) {
    let r;
    try { r = await fetch(url, { method, credentials: 'same-origin', cache: 'no-store', keepalive, headers: body !== undefined ? { 'Content-Type': 'application/json', 'X-BDCC': '1' } : { 'X-BDCC': '1' }, body: body !== undefined ? JSON.stringify(body) : undefined }); }
    catch (e) { const err = new Error('The server could not be reached. Check your network connection.'); err.network = true; throw err; }
    let data = {}; try { data = await r.json(); } catch { data = {}; }
    if (r.status === 401 && data.signedOut && state.user) sessionEnded();
    if (!r.ok) { const e = new Error(data.error || `Request failed (${r.status})`); e.status = r.status; e.data = data; throw e; }
    return data;
  }
  function normalizeAll() { Data.normalizeSettings(); Data.normalizeLeads(); Data.normalizeVerifs(); }
  /* Load the dataset sent by the server (or start a new one if the system is empty) */
  function setState(doc, r) {
    rev = r || 0; srvHash = new Map();
    if (doc) { DB = doc; SC.flatten(DB).forEach((v, p) => srvHash.set(p, SC.hash(SC.json(v)))); }
    else DB = emptyCampaign(todayISO());
    DB.meta = DB.meta || emptyCampaign(todayISO()).meta; DB.meta.seq = DB.meta.seq || {};
    ['users', 'rms', 'salesExecs', 'dealers', 'assignments', 'models', 'colours', 'vehicles', 'allocations', 'movements', 'activity', 'notifs', 'brands', 'variants'].forEach((k) => { if (!Array.isArray(DB[k])) DB[k] = []; });
    ['leads', 'verifications', 'verifDrafts'].forEach((k) => { if (!isObj(DB[k])) DB[k] = {}; });
    normalizeAll();
    base = doc ? SC.snapshot(DB) : new Map();
    remote = null; bar();
    if (!doc) schedule(0);
  }
  const pending = () => !!timer || !!inflight || (!!state.user && SC.diff(base, DB).ops.length > 0);
  function schedule(ms = 250) { if (!SERVER || !state.user) return; clearTimeout(timer); timer = setTimeout(() => { timer = null; flush(); }, ms); }
  async function flush() {
    clearTimeout(timer); timer = null;
    if (!state.user) return null;
    if (inflight) { again = true; return inflight; }
    const { ops, next } = SC.diff(base, DB);
    if (!ops.length) return null;
    ops.forEach((o) => { o.base = srvHash.has(o.path) ? srvHash.get(o.path) : null; });
    const prevBase = base; base = next;
    inflight = (async () => {
      let res;
      try { res = await api('POST', '/api/sync', { rev, ops }); }
      catch (e) {
        base = prevBase; inflight = null;
        if (e.network || e.status >= 500) { offline = true; bar(); setTimeout(() => flush(), retryMs); retryMs = Math.min(retryMs * 2, 30000); return; }
        if (e.status === 401) return;
        toast('Changes not saved', e.message, 'error', 6000); await reload(); return;
      }
      offline = false; retryMs = 2000;
      const sentPaths = new Set(ops.map((o) => o.path));
      Object.entries(res.renamed || {}).forEach(([from, to]) => { const local = SC.get(DB, from); const val = res.records[to]; if (local && val) { replace(local, val); } base.delete(from); srvHash.delete(from); sentPaths.delete(from); });
      Object.entries(res.records || {}).forEach(([p, v]) => {
        const local = SC.get(DB, p);
        if (v === null) { if (local !== undefined) SC.del(DB, p); base.delete(p); srvHash.delete(p); }
        else { if (isObj(local) && isObj(v)) replace(local, v); else SC.put(DB, p, v, front(p)); srvHash.set(p, SC.hash(SC.json(v))); base.set(p, SC.json(SC.get(DB, p))); }
        sentPaths.delete(p);
      });
      ops.forEach((o) => { if (!sentPaths.has(o.path)) return; if (o.op === 'del') srvHash.delete(o.path); else srvHash.set(o.path, SC.hash(SC.json(o.value))); });
      rev = Math.max(rev, res.rev || 0);
      const msgs = [...new Set((res.rejected || []).map((x) => x.message).filter(Boolean))];
      const conflict = (res.rejected || []).some((x) => x.conflict);
      inflight = null;
      if (msgs.length) toast(conflict ? 'Updated by someone else' : 'Not saved', msgs.slice(0, 2).join(' '), 'warning', 7000);
      if (conflict) await reload();
      else if ((res.rejected || []).length || Object.keys(res.records || {}).some((p) => res.records[p] === null)) rerender();
      if (res.stale) poll(true);
      bar();
      if (again) { again = false; return flush(); }
    })();
    return inflight;
  }
  async function reload() { const r = await api('GET', '/api/state'); setState(r.state, r.rev); rerender(); }
  function rerender() { if (!state.user || $('.modal-backdrop, .drawer-backdrop')) return; const y = window.scrollY; if (!$('#app')) renderShell(); else { try { renderNav(); updateBell(); } catch { /* shell not ready */ } } router(); requestAnimationFrame(() => window.scrollTo(0, y)); }
  /* Changes made by other users */
  async function poll(force = false) {
    if (!state.user || inflight || timer || offline || document.hidden && !force) return;
    let r; try { r = await api('GET', `/api/changes?since=${rev}`); } catch (e) { return; }
    if (r.full) { const s = await api('GET', '/api/state'); remote = { full: s.state, rev: s.rev }; }
    else if ((r.puts || []).length || (r.dels || []).length) { remote = remote && !remote.full ? { puts: [...remote.puts, ...r.puts], dels: [...remote.dels, ...r.dels], rev: r.rev } : { puts: r.puts, dels: r.dels, rev: r.rev }; }
    else { rev = Math.max(rev, r.rev); }
    if (remote) { if (idle()) applyRemote(); else bar(); }
  }
  const idle = () => !$('.modal-backdrop, .drawer-backdrop, .menu-pop, .rp-pop') && !['INPUT', 'TEXTAREA', 'SELECT'].includes((document.activeElement || {}).tagName) && Date.now() - lastInput > 20000;
  function applyRemote(render = true) {
    if (!remote || pending()) return false;
    const r = remote; remote = null;
    if (r.full !== undefined) { setState(r.full, r.rev); }
    else {
      r.dels.forEach((p) => { SC.del(DB, p); srvHash.delete(p); });
      r.puts.forEach(([p, v]) => { const cur = SC.get(DB, p); if (isObj(cur) && isObj(v)) replace(cur, v); else SC.put(DB, p, v, front(p)); srvHash.set(p, SC.hash(SC.json(v))); });
      rev = r.rev; normalizeAll(); base = SC.snapshot(DB);
    }
    bar(); if (render) rerender(); return true;
  }
  function bar() {
    let el = $('#syncBar');
    const msg = offline ? `${ico('wifi-off')}<span>Connection lost — your changes are kept and will be saved automatically.</span><button type="button" class="link-btn" data-sync="retry">Retry now</button>`
      : remote ? `${ico('refresh-cw')}<span>Other users have made changes.</span><button type="button" class="link-btn" data-sync="apply">Update now</button>` : '';
    if (!msg) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'syncBar'; el.className = 'sync-bar'; el.setAttribute('role', 'status'); document.body.appendChild(el); el.addEventListener('click', async (e) => { const b = e.target.closest('[data-sync]'); if (!b) return; if (b.dataset.sync === 'retry') flush(); else { await flush(); applyRemote(); } }); }
    el.classList.toggle('warn', offline); el.innerHTML = msg; icons(el);
  }
  function start() { stop(); poller = setInterval(() => poll(), 20000); window.addEventListener('focus', onFocus); }
  function stop() { clearInterval(poller); poller = null; window.removeEventListener('focus', onFocus); remote = null; const el = $('#syncBar'); if (el) el.remove(); }
  const onFocus = () => poll(true);
  window.addEventListener('pagehide', () => { if (!SERVER || !state.user) return; const { ops } = SC.diff(base, DB); if (!ops.length) return; ops.forEach((o) => { o.base = srvHash.has(o.path) ? srvHash.get(o.path) : null; }); api('POST', '/api/sync', { rev, ops }, { keepalive: true }).catch(() => {}); });
  async function loadCreds(force = false) {
    if (!force && creds && Date.now() - credsAt < 15000) return false;
    try { const r = await api('GET', '/api/admin/credentials'); const next = new Map(r.users.map((u) => [u.userId, u])); const changed = !creds || JSON.stringify([...next]) !== JSON.stringify([...creds]); creds = next; credsAt = Date.now(); return changed; } catch { return false; }
  }
  return { api, setState, schedule, flush, poll, start, stop, applyRemote, pending, reload, hasRemote: () => !!remote, creds: () => creds, loadCreds, rev: () => rev };
})();

function sessionEnded(message = 'Your session has ended. Please sign in again.') {
  if (!state.user) return;
  Sync.stop(); try { Charts.destroyAll(); } catch { /* ignore */ } clearInterval(state.clockTimer);
  document.removeEventListener('click', onDocClick); $$('.modal-backdrop, .drawer-backdrop, .drawer').forEach((x) => x.remove());
  state.user = null; state.realUser = null; history.replaceState(null, '', location.pathname + location.search);
  DB = emptyCampaign(todayISO()); renderLogin(); showLoginError(message);
}

/* hooks used by shared screens (filled in below in hosted mode) */
let serverPwMenuItems = () => []; let pwStatusCell = () => ''; let afterUserCreated = async () => {};
if (SERVER) {
  /* ---- data service: the server is the store ---- */
  Data.save = () => Sync.schedule();
  Data.load = () => {};
  const resetLocal = Data.reset.bind(Data);
  Data.reset = function () {
    const keep = DB.users.filter((u) => u.type === 'admin');
    resetLocal(); DB.users = keep; Data.save();
  };
  /* ---- sign-in through the server ---- */
  Auth.login = async (identifier, password, remember) => {
    try {
      const r = await Sync.api('POST', '/api/login', { username: identifier.trim(), password, remember: !!remember });
      store.set(LS.lastUser, remember ? identifier.trim().toLowerCase() : null);
      if (r.mustChange) return { mustChange: true, user: r.user };
      Sync.setState(r.state, r.rev);
      const acct = Auth.accounts().find((a) => a.id === r.user.id);
      return acct ? { acct } : { error: 'This account could not be loaded. Please contact the administrator.' };
    } catch (e) { return { error: e.message }; }
  };
  Auth.logout = () => { Sync.stop(); Sync.api('POST', '/api/logout', {}).catch(() => {}); };
  Auth.current = () => ({ acct: null });

  /* ---- forgot password ---- */
  openForgotPassword = function () {
    openModal({ title: 'Forgot password?', desc: 'Ask the Admin for a temporary password', icon: 'key-round', tone: 'green',
      body: `<div class="control"><label for="fpId">Username or registered email address</label><input class="text-input" id="fpId" autocomplete="username" /></div><div id="fpMsg"></div>`,
      foot: `<button class="btn" data-close>Close</button><button class="btn primary" id="fpGo">${ico('send')}Submit request</button>`,
      onMount(el) {
        const go = async () => { const v = $('#fpId', el).value.trim(); if (!v) { $('#fpId', el).focus(); return; } $('#fpGo', el).disabled = true;
          let msg; try { msg = (await Sync.api('POST', '/api/forgot', { identifier: v })).message; } catch (e) { msg = e.message; }
          $('#fpMsg', el).innerHTML = `<div class="alert-box info" style="margin-top:12px">${ico('mail-check')}<div>${esc(msg)}</div></div>`; icons(el); $('#fpGo', el).disabled = false; };
        $('#fpGo', el).onclick = go; $('#fpId', el).onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); go(); } };
      } });
  };
  /* ---- change password (My Profile, and the forced first sign-in screen) ---- */
  bindChangePassword = function (root, onDone) {
    const f = $('#cpForm', root); if (!f) return;
    $$('[data-eye]', f).forEach((b) => { b.onclick = () => { const i = $(`#${b.dataset.eye}`, f); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.setAttribute('aria-pressed', show); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); }; });
    const sync = () => { const p = $('#cpNew', f).value; const s = pwStrength(p); $('#cpBar', f).style.width = `${s * 25}%`; $('#cpBar', f).className = `s${s}`; $('#cpLbl', f).textContent = p ? `${PW_LBL[s]}${p.length < 12 ? ' · at least 12 characters' : ''}` : 'Use at least 12 characters. A short sentence works well.'; const c = $('#cpCon', f).value; $('#cpMatch', f).textContent = c ? (c === p ? 'Passwords match' : 'Passwords do not match') : ''; };
    f.addEventListener('input', sync);
    f.onsubmit = async (e) => {
      e.preventDefault(); const cur = $('#cpCur', f).value; const p = $('#cpNew', f).value; const c = $('#cpCon', f).value; const er = {};
      if (!cur) er.cpCur = 'Enter your current password.';
      if (p.length < 12) er.cpNew = 'Use at least 12 characters.'; else if (pwStrength(p) < 2) er.cpNew = 'Choose a stronger password or a longer passphrase.'; else if (p === cur) er.cpNew = 'Choose a password different from the current one.';
      if (c !== p) er.cpCon = 'The passwords do not match.';
      if (fieldErr(f, er)) return;
      const btn = $('#cpGo', f); btn.disabled = true;
      try {
        await Sync.flush();
        const r = await Sync.api('POST', '/api/me/password', { current: cur, next: p });
        f.reset(); sync(); btn.disabled = false;
        if (onDone) { onDone(r); return; }
        Sync.setState(r.state, r.rev);
        openModal({ title: 'Password changed', desc: '', icon: 'shield-check', tone: 'green', body: '<p>Your new password is active. Any other devices signed in to your account have been signed out.</p>', foot: '<button class="btn primary" data-close>Done</button>' });
      } catch (err) {
        btn.disabled = false;
        const fld = err.data && err.data.field === 'current' ? 'cpCur' : err.data && err.data.field === 'next' ? 'cpNew' : null;
        if (fld) fieldErr(f, { [fld]: err.message }); else toast('Password not changed', err.message, 'error');
      }
    };
  };
  /* ---- temporary passwords (Admin) ---- */
  const showTempPassword = (name, username, pw) => openModal({ title: 'Temporary password', desc: `${esc(name)} · ${esc(username)}`, icon: 'key-round', tone: 'orange',
    body: `<p>Give this password to <b>${esc(name)}</b> in person or by phone. They must choose their own password when they sign in.</p>
      <div class="tp-box"><code id="tpVal">${esc(pw)}</code><button class="btn sm" id="tpCopy">${ico('copy')}Copy</button></div>
      <div class="alert-box warn">${ico('eye-off')}<div><b>Shown only once.</b> It is not stored anywhere readable and cannot be displayed again. Do not send it by email, SMS or WhatsApp. Any earlier password stops working and the user is signed out everywhere.</div></div>`,
    foot: '<button class="btn primary" data-close>Done</button>',
    onMount(el) { $('#tpCopy', el).onclick = async () => { try { await navigator.clipboard.writeText(pw); toast('Copied', 'Paste it only where the user can see it.', 'success', 2000); } catch { const r = document.createRange(); r.selectNodeContents($('#tpVal', el)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } }; } });
  const issueTemp = async (uid, { confirm = true } = {}) => {
    const u = Data.user(uid); const x = u ? Data.userView(u) : null; if (!x) return;
    if (confirm && !(await confirmDialog({ title: 'Issue a temporary password?', message: `A new one-time password will be created for <b>${esc(x.name)}</b> (${esc(x.username)}). Their current password stops working and they must choose a new one at sign-in.`, confirmText: 'Create temporary password', icon: 'key-round' }))) return;
    try { await Sync.flush(); const r = await Sync.api('POST', `/api/admin/users/${encodeURIComponent(uid)}/temp-password`, {}); await Sync.loadCreds(true); showTempPassword(x.name, r.username, r.password); Sync.poll(true); stRefresh(); }
    catch (e) { toast('Temporary password not created', e.message, 'error'); }
  };
  window.__issueTemp = issueTemp;
  adminResetPassword = (uid) => issueTemp(uid);
  serverPwMenuItems = (uid) => {
    const c = (Sync.creds() || new Map()).get(uid);
    return [{ html: `${ico('key-round')}${c ? 'Issue temporary password' : 'Set up sign-in (temporary password)'}`, run: () => issueTemp(uid) },
      ...(c && c.locked ? [{ html: `${ico('lock-open')}Unlock account`, run: async () => { try { await Sync.api('POST', `/api/admin/users/${encodeURIComponent(uid)}/unlock`, {}); await Sync.loadCreds(true); toast('Account unlocked', Data.userView(Data.user(uid)).name, 'success'); stRefresh(); } catch (e) { toast('Not unlocked', e.message, 'error'); } } }] : [])];
  };
  pwStatusCell = (uid) => {
    const all = Sync.creds(); if (!all) return '<span class="muted">…</span>';
    const c = all.get(uid);
    if (!c) return badge('b-pending', 'Not set up', true);
    if (c.locked) return badge('b-mismatch', 'Locked', true);
    if (c.mustChange) return badge('b-transferred', 'Temporary', true);
    return badge('b-verified', 'Set', true);
  };
  afterUserCreated = async (uid) => {
    if (!uid) return;
    if (await confirmDialog({ title: 'Set up sign-in now?', message: 'Create a temporary password for the new user now? You can also do this later from the user\u2019s menu (Issue temporary password).', confirmText: 'Create temporary password', cancelText: 'Later', icon: 'key-round' })) issueTemp(uid, { confirm: false });
  };
  /* ---- password requests (Admin) ---- */
  stPasswords = function (el) {
    const RQ = DB.settings.pwRequests; const n = (s) => RQ.filter((r) => r.status === s).length;
    el.innerHTML = `<div class="kpi-grid k4">
        ${kpi({ label: 'Pending Requests', value: n('Pending') + n('Approved'), icon: 'hourglass', color: '#F59E0B', glow: n('Pending') > 0 })}
        ${kpi({ label: 'Completed', value: n('Completed'), icon: 'shield-check', color: '#10B981' })}
        ${kpi({ label: 'Rejected', value: n('Rejected'), icon: 'circle-x', color: '#EF4444' })}
        ${kpi({ label: 'Expired', value: n('Expired'), icon: 'clock', color: '#94A3B8' })}
      </div>
      <div class="alert-box info" style="margin-bottom:16px">${ico('shield-check')}<div><b>How resets work.</b> Check that the request is genuine (for example, call the user), then press <b>Issue temporary password</b>. The one-time password is shown to you once — give it to the user in person or by phone; they must choose their own password at sign-in. Passwords are never shown, stored readably or sent by email, SMS or WhatsApp.</div></div>
      <section class="card"><div class="card-head"><div><h3>Password requests</h3><p>Newest first · requests with no action for 7 days expire</p></div></div><div id="pwTable"></div></section>`;
    icons(el);
    if (!RQ.length) { $('#pwTable', el).innerHTML = `<div class="card-body">${emptyState('key-round', 'No password requests', 'Requests from “Forgot password?” on the sign-in page appear here.')}</div>`; return; }
    DataTable('pwTable', { columns: [
      { key: 'id', label: 'Request ID', value: (r) => r.id, render: (r) => `<span class="mono">${r.id}</span>` },
      { key: 'u', label: 'User', value: (r) => r.name, render: (r) => `<b>${esc(r.name)}</b>` },
      { key: 'un', label: 'Username', value: (r) => r.username, render: (r) => `<span class="mono">${esc(r.username)}</span>` },
      { key: 'r', label: 'Role', value: (r) => r.role, render: (r) => (r.role === 'admin' ? 'Admin' : 'Regional Manager') },
      { key: 'at', label: 'Requested Date & Time', value: (r) => r.at, render: (r) => `<span class="nowrap">${fullStamp(r.at)}</span><small class="muted" style="display:block">${esc(r.source)}</small>` },
      { key: 's', label: 'Status', value: (r) => r.status, render: (r) => badge(PW_ST[r.status] || 'b-neutral', r.status) },
      { key: 'a', label: 'Action', sortable: false, render: (r) => `<div class="tpl-row" style="gap:6px;flex-wrap:nowrap"><button class="btn sm" data-pwrev="${r.id}">${ico('eye')}Review</button>${['Pending', 'Approved'].includes(r.status) ? `<button class="btn sm primary" data-pwtmp="${r.id}">${ico('key-round')}Issue temporary password</button><button class="btn sm ghost" data-pwno="${r.id}">Reject</button>` : ''}</div>` },
    ], rows: RQ, pageSize: 10, defaultSort: 'at', defaultDir: -1, search: true, searchPlaceholder: 'Search requests…', striped: true });
    el.addEventListener('click', async (e) => {
      const t = e.target.closest('[data-pwtmp]'); const no = e.target.closest('[data-pwno]'); const rv = e.target.closest('[data-pwrev]');
      if (t) { const r = RQ.find((x) => x.id === t.dataset.pwtmp); if (r) issueTemp(r.userId); }
      if (no) { const why = await confirmRemarks({ title: 'Reject request?', message: 'The user will need to submit a new request.', confirmText: 'Reject', tone: 'danger', icon: 'circle-x' }); if (why === null) return; Data.setPwStatus(no.dataset.pwno, 'Rejected', why); Data.save(); toast('Request rejected', '', 'info'); stRefresh(); }
      if (rv) openPwReview(rv.dataset.pwrev);
    });
  };
  openPwReview = function (id) {
    const r = DB.settings.pwRequests.find((x) => x.id === id); const u = Data.user(r.userId); const x = u ? Data.userView(u) : null;
    openModal({ title: `Password request ${r.id}`, desc: `${esc(r.name)} · ${esc(r.status)}`, icon: 'key-round', tone: 'orange',
      body: `<dl class="kv lm-kv"><dt>User</dt><dd>${esc(r.name)} (${r.role === 'admin' ? 'Admin' : 'Regional Manager'})</dd><dt>Username</dt><dd class="mono">${esc(r.username)}</dd><dt>Account</dt><dd>${x ? `${x.status === 'active' ? 'Active' : 'Inactive'} · login ${x.login ? 'enabled' : 'disabled'}` : 'Not found'}</dd><dt>Requested</dt><dd>${fullStamp(r.at)} · ${esc(r.source)}</dd></dl>
        <h4 class="st-h4">Request history</h4><div class="pw-tl">${r.history.map((h) => `<div><span class="badge ${PW_ST[h.status] || 'b-neutral'} plain">${esc(h.status)}</span><span>${fullStamp(h.at)} · ${esc(h.by)}${h.note ? ` · ${esc(h.note)}` : ''}</span></div>`).join('')}</div>`,
      foot: `<button class="btn" data-close>Close</button>${['Pending', 'Approved'].includes(r.status) ? `<button class="btn ghost" id="prNo">Reject</button><button class="btn primary" id="prTmp">${ico('key-round')}Issue temporary password</button>` : ''}`,
      onMount(el, close) {
        const t = $('#prTmp', el); if (t) t.onclick = () => { close(); issueTemp(r.userId); };
        const no = $('#prNo', el); if (no) no.onclick = async () => { close(); const why = await confirmRemarks({ title: 'Reject request?', message: 'The user will need to submit a new request.', confirmText: 'Reject', tone: 'danger', icon: 'circle-x' }); if (why === null) return; Data.setPwStatus(id, 'Rejected', why); Data.save(); toast('Request rejected', '', 'info'); stRefresh(); };
      } });
  };
  /* ---- Settings: server, backups and security log ---- */
  const origReporting = stReporting;
  stReporting = function (el) {
    origReporting(el);
    const sec = document.createElement('section'); sec.className = 'card'; sec.id = 'srvCard'; sec.style.marginTop = '16px';
    sec.innerHTML = `<div class="card-head"><div><h3>${ico('server')}Server &amp; backups</h3><p>All users share this server's database. A backup is taken automatically every day and before any large change.</p></div><div class="tpl-row"><button class="btn sm" id="srvLog">${ico('shield-check')}Security log</button><button class="btn sm primary" id="srvBk">${ico('hard-drive-download')}Back up now</button></div></div><div class="card-body" id="srvInfo"><span class="muted">Loading…</span></div>`;
    el.appendChild(sec); icons(sec);
    const info = async () => { try { const s = await Sync.api('GET', '/api/admin/system'); const lb = s.lastBackup; $('#srvInfo', sec).innerHTML = `<dl class="kv lm-kv"><dt>Server version</dt><dd>${esc(s.version)} · Node.js ${esc(s.node)}</dd><dt>Database size</dt><dd>${(s.dbBytes / 1048576).toFixed(1)} MB</dd><dt>Last backup</dt><dd>${lb ? `${fullStamp(lb.at)} · ${esc(lb.label)}` : 'None yet'}</dd><dt>Backups kept</dt><dd>${s.backups} file${s.backups === 1 ? '' : 's'} · ${s.keepDays} days · daily from ${String(s.backupHour).padStart(2, '0')}:00</dd></dl>`; } catch (e) { $('#srvInfo', sec).textContent = e.message; } };
    info();
    $('#srvBk', sec).onclick = async () => { $('#srvBk', sec).disabled = true; try { await Sync.api('POST', '/api/admin/backup', {}); toast('Backup created', 'Saved in the server\u2019s backups folder.', 'success'); info(); } catch (e) { toast('Backup failed', e.message, 'error'); } $('#srvBk', sec).disabled = false; };
    $('#srvLog', sec).onclick = async () => {
      let ev = []; try { ev = (await Sync.api('GET', '/api/admin/security-log')).events; } catch (e) { toast('Could not load the security log', e.message, 'error'); return; }
      const label = { login: 'Signed in', logout: 'Signed out', login_failed: 'Failed sign-in', account_locked: 'Account locked', login_locked: 'Sign-in while locked', login_blocked_ip: 'Device blocked (too many attempts)', login_refused: 'Sign-in refused', password_changed: 'Password changed', password_change_failed: 'Password change failed', temp_password_issued: 'Temporary password issued', account_unlocked: 'Account unlocked', forgot_password: 'Password request', change_refused: 'Change refused', admin_api_refused: 'Admin action refused', backup: 'Backup', user_deleted: 'User deleted', initial_admin_password_created: 'First-start Admin password created' };
      openModal({ title: 'Security log', desc: 'Last 500 sign-in and security events (newest first)', icon: 'shield-check', tone: 'green', wide: 'xl',
        body: `<div class="rp-scroll" style="max-height:60vh"><table class="rp-table"><thead><tr><th>Date &amp; time</th><th>Event</th><th>User</th><th>IP address</th><th>Details</th></tr></thead><tbody>${ev.map((x) => `<tr><td class="nowrap">${fullStamp(x.at)}</td><td>${esc(label[x.event] || x.event)}</td><td class="mono">${esc(x.username || '—')}</td><td class="mono">${esc(x.ip || '—')}</td><td class="wrap">${esc(x.detail || '')}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No events yet.</td></tr>'}</tbody></table></div>`,
        foot: '<button class="btn primary" data-close>Close</button>' });
    };
  };
}

/* Forced password change after a temporary password */
function renderForcedPassword(user) {
  document.title = `Choose a new password · ${APP.name}`;
  $('#root').innerHTML = `<div class="login"><div class="aurora" aria-hidden="true"><div class="stars"></div><div class="band b1"></div><div class="band b2"></div><div class="band b3"></div></div>
    <section class="login-hero"><div class="hero-copy">${wordmark('wm-hero', 'h1')}<p class="subtitle">${APP.subtitle}</p></div></section>
    <section class="login-panel"><div class="login-card fp-force">
      <div class="mobile-logos">${wordmark('wm-login')}</div>
      <h2>Choose your password</h2>
      <p class="lead">Signed in as <b>${esc(user.name)}</b> (${esc(user.username)}). For security, replace the temporary password with one only you know.</p>
      ${changePasswordCard()}
      <button type="button" class="link-btn" id="fpOut" style="margin-top:12px">${ico('log-out')}Sign out</button>
    </div></section></div>`;
  icons();
  const lbl = $('#cpCur'); if (lbl) { const l = $('label[for="cpCur"]'); if (l) l.textContent = 'Temporary or current password'; }
  bindChangePassword($('.fp-force'), (r) => {
    Sync.setState(r.state, r.rev);
    const acct = Auth.accounts().find((a) => a.id === user.id);
    if (!acct) { sessionEnded('This account could not be loaded. Please contact the administrator.'); return; }
    startApp(acct, true); toast('Password set', 'Use your new password from now on.', 'success');
  });
  $('#fpOut').onclick = () => { Sync.api('POST', '/api/logout', {}).catch(() => {}); renderLogin(); };
  setTimeout(() => { const i = $('#cpCur'); if (i) i.focus(); }, 50);
}

/* ===================== 11. LOGIN & BOOT ===================== */
function renderLogin() {
  const last = store.get(LS.lastUser);
  document.title = `Sign in · ${APP.name}`;
  const demoBtn = (a) => {
    const off = Auth.blockReason(a);
    return `<button type="button" class="demo-btn ${a.role} ${off ? 'off' : ''}" data-demo="${esc(a.username)}" ${off ? `title="${esc(off)}"` : ''}>
      <span class="av">${a.role === 'admin' ? 'AD' : a.photo ? `<img src="${esc(a.photo)}" alt="" />` : esc(initials(a.name))}</span><span style="min-width:0"><b>${a.role === 'admin' ? 'Admin · Full access' : esc(a.name)}</b><small>${a.role === 'admin' ? 'All RMs, dealers & settings' : off ? (a.active ? 'Login access disabled' : 'Account deactivated') : `RM · ${esc(a.region)}`}</small></span></button>`;
  };
  const year = todayISO().slice(0, 4);
  $('#root').innerHTML = `
  <div class="login">
    <div class="aurora" aria-hidden="true"><div class="stars"></div><div class="band b1"></div><div class="band b2"></div><div class="band b3"></div></div>
    <section class="login-hero">
      <div class="hero-copy">
        <span class="eyebrow">${ico('zap', 'style="width:14px;height:14px"')}Kaiyi E04 (E-Vibe) · Dealer Campaign</span>
        ${wordmark('wm-hero', 'h1')}
        <p class="subtitle">${APP.subtitle}</p>
        <p class="tagline">Connecting Every Dealer.<br/><em>Driving Every Opportunity.</em></p>
      </div>
      <div class="car-stage hero-car">${carImg('Kaiyi E04 (E-Vibe) electric vehicle')}</div>
      <div class="hero-stats">
        <div class="hero-stat"><b>${DB.dealers.length}</b><span>Dealer locations</span></div>
        <div class="hero-stat"><b>${DB.rms.length}</b><span>Regional managers</span></div>
        <div class="hero-stat"><b>${DB.vehicles.length}</b><span>EVs deployed</span></div>
        <div class="hero-stat" style="min-width:auto;align-self:center;border-color:rgba(245,158,11,.35)"><span style="color:#FCD34D">${Data.isCampaign() ? 'Campaign dataset' : 'Sample data'}</span></div>
      </div>
    </section>
    <section class="login-panel">
      <form class="login-card" id="loginForm" novalidate>
        <div class="mobile-logos">${wordmark('wm-login')}</div>
        <h2>Welcome back</h2>
        <p class="lead">Sign in to the ${APP.subtitle.toLowerCase()}.</p>
        <div class="login-error" id="loginError" role="alert">${ico('circle-exclamation-point')}<span>Incorrect username or password. Please check your details and try again.</span></div>
        <div class="field"><label for="lgUser">Username or email</label><div class="input-wrap">${ico('user-round')}<input type="text" id="lgUser" autocomplete="username" placeholder="e.g. admin or rm.nuwan" value="${esc(last || '')}" required /></div></div>
        <div class="field"><label for="lgPass">Password</label><div class="input-wrap">${ico('lock')}<input type="password" id="lgPass" autocomplete="current-password" placeholder="Enter your password" required />
          <button type="button" class="pw-toggle" id="pwToggle" aria-label="Show password" aria-pressed="false">${ico('eye')}</button></div></div>
        <div class="login-row"><label class="check"><input type="checkbox" id="lgRemember" ${last ? 'checked' : ''} /> Remember me</label><button type="button" class="link-btn" id="forgotBtn">Forgot password?</button></div>
        <button class="btn-signin" type="submit" id="signinBtn">${ico('log-in')}<span>Sign In</span></button>
        <div class="secure">${ico('shield-check', 'style="width:15px;height:15px"')}Authorised Hayleys Mobility personnel only</div>
        ${SERVER ? '' : `<div class="demo-accounts">
          <div class="title"><span>Quick sign-in</span></div>
          <div class="demo-grid">${Auth.accounts().map(demoBtn).join('')}</div>
        </div>`}
      </form>
    </section>
  </div>`;
  icons();
  const form = $('#loginForm'); const user = $('#lgUser'); const pass = $('#lgPass');
  $('#pwToggle').onclick = () => { const show = pass.type === 'password'; pass.type = show ? 'text' : 'password'; $('#pwToggle').setAttribute('aria-pressed', show); $('#pwToggle').setAttribute('aria-label', show ? 'Hide password' : 'Show password'); $('#pwToggle').innerHTML = ico(show ? 'eye-off' : 'eye'); icons($('#pwToggle')); };
  $('#forgotBtn').onclick = () => openForgotPassword();
  if (SERVER) Sync.api('GET', '/api/public').then((r) => { const b = $$('.hero-stat b'); if (b.length >= 3) { b[0].textContent = r.stats.dealers; b[1].textContent = r.stats.rms; b[2].textContent = r.stats.vehicles; } }).catch(() => {});
  $$('[data-demo]').forEach((b) => { b.onclick = () => { user.value = b.dataset.demo; pass.value = DEMO_PASSWORD; form.requestSubmit(); }; });
  form.onsubmit = (e) => {
    e.preventDefault();
    $('#loginError').classList.remove('show');
    if (!user.value.trim() || !pass.value) { $('#loginError span').textContent = 'Please enter your username and password.'; $('#loginError').classList.add('show'); (user.value.trim() ? pass : user).focus(); return; }
    const btn = $('#signinBtn'); btn.disabled = true; btn.innerHTML = `${ico('loader-circle', 'class="spin"')}<span>Signing in…</span>`; icons(btn);
    setTimeout(async () => {
      const res = await Auth.login(user.value, pass.value, $('#lgRemember').checked);
      if (res.mustChange) { renderForcedPassword(res.user); return; }
      if (!res.acct) { btn.disabled = false; btn.innerHTML = `${ico('log-in')}<span>Sign In</span>`; icons(btn); $('#loginError span').textContent = res.error; $('#loginError').classList.add('show'); pass.select(); return; }
      startApp(res.acct, true);
    }, reducedMotion() || SERVER ? 0 : 650);
  };
  if (!last) setTimeout(() => user.focus(), 50);
}
function showLoginError(msg) { const el = $('#loginError'); if (!el) return; $('span', el).textContent = msg; el.classList.add('show'); }
function startApp(acct, fresh = false) {
  state.user = acct;
  if (SERVER) Sync.start();
  state.filters = loadFilters();
  renderShell();
  if (fresh || !location.hash || location.hash === '#') history.replaceState(null, '', '#dashboard');
  router();
  if (fresh) toast(`Welcome, ${acct.short}`, acct.role === 'admin' ? 'Signed in as Admin · full network view.' : `Signed in as RM · ${Data.dealersFor(acct).length} assigned dealers.`);
}

function boot() {
  applyMotionPref();
  if (SERVER) DB = emptyCampaign(todayISO()); else Data.load();
  setupChartDefaults();
  window.addEventListener('hashchange', router);
  document.addEventListener('keydown', (e) => {
    const tag = (e.target.tagName || '').toLowerCase();
    if ((e.key === '/' && !['input', 'textarea', 'select'].includes(tag)) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { const s = $('#globalSearch'); if (s && s.offsetParent) { e.preventDefault(); s.focus(); } }
    if (e.key === 'Escape') { closeDropdowns(); const app = $('#app'); if (app) app.classList.remove('mobile-open'); }
  });
  let rz; window.addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { const app = $('#app'); if (!app) return; if (window.innerWidth > 1024) app.classList.remove('mobile-open'); app.classList.toggle('collapsed', window.innerWidth > 1024 && !!store.get(LS.sidebar, false)); }, 150); });
  if (SERVER) {
    $('#root').innerHTML = `<div class="boot-wait" role="status">${wordmark('wm-login')}<span class="spin"></span></div>`;
    (async () => {
      try {
        const s = await Sync.api('GET', '/api/session');
        if (!s.user) { renderLogin(); return; }
        if (s.mustChange) { renderForcedPassword(s.user); return; }
        const r = await Sync.api('GET', '/api/state'); Sync.setState(r.state, r.rev);
        const acct = Auth.accounts().find((a) => a.id === s.user.id);
        if (acct) startApp(acct); else renderLogin();
      } catch (e) { renderLogin(); if (!e.status || e.status >= 500) showLoginError(e.message); }
    })();
  } else {
    const cur = Auth.current();
    if (cur.acct) startApp(cur.acct); else { renderLogin(); if (cur.reason) showLoginError(cur.reason); }
  }
  setTimeout(warmDownloads, 0);
}
// Expose a small debug surface for future integration work (development use only)
window.BDCC = SERVER ? { version: APP.version, data: () => DB } : { version: APP.version, data: () => DB, reset: () => { Data.reset(); location.reload(); } };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
