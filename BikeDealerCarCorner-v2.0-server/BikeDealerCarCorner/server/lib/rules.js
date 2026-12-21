'use strict';
/* Reporting rules evaluated on the server, with the server's clock (Asia/Colombo).
   These mirror the rules in the browser so a changed PC clock cannot make a report "on time". */
const clock = require('./clock');

const TZ = 'Asia/Colombo';
const REPORTING_DEFAULTS = { leadStart: '00:00', leadCutoff: '18:00', verStart: '00:00', verCutoff: '18:00', remind1: '16:00', remind2: '17:30', overdue: '18:01', leadEditDays: 30, leadPolicy: 'late', verPolicy: 'late' };
const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
function isoOf(ms) { const o = {}; fmt.formatToParts(new Date(ms)).forEach((p) => { o[p.type] = p.value; }); return `${o.year}-${o.month}-${o.day}`; }
const todayISO = () => isoOf(clock.now());
const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const tsOfDayTime = (day, hhmm) => new Date(`${day}T${hhmm}:00+05:30`).getTime();
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;

function rules(db, day) {
  const h = (db.settings && db.settings.reporting) || [];
  let r = null; h.forEach((x) => { if (x && x.from <= day && (!r || x.from >= r.from)) r = x; });
  return { ...REPORTING_DEFAULTS, ...(r || {}) };
}
const cutoffOf = (db, kind, day) => { const r = rules(db, day); const c = kind === 'lead' ? r.leadCutoff : r.verCutoff; return TIME_RE.test(c) ? c : '18:00'; };
const startOf = (db, kind, day) => { const r = rules(db, day); const s = kind === 'lead' ? r.leadStart : r.verStart; return TIME_RE.test(s) ? s : '00:00'; };
function stampTiming(db, kind, day) { const c = cutoffOf(db, kind, day); return { timing: clock.now() <= tsOfDayTime(day, c) ? 'ontime' : 'late', cutoff: c }; }
function extensionFor(db, rmId, kind, day) {
  return ((db.settings && db.settings.extensions) || []).find((x) => x && x.rmId === rmId && x.kind === kind && x.day === day && !x.revoked && TIME_RE.test(x.until || '') && clock.now() <= tsOfDayTime(day, x.until));
}
/* Strict cut-off: RMs cannot submit today's report after the deadline unless an extension was granted */
function cutoffBlock(db, rmId, kind, day) {
  const t = todayISO(); if (day !== t) return '';
  const r = rules(db, t); const pol = kind === 'lead' ? r.leadPolicy : r.verPolicy;
  if (clock.now() < tsOfDayTime(t, startOf(db, kind, t))) return `Today's ${kind === 'lead' ? 'lead reporting' : 'verification'} has not opened yet.`;
  if (pol !== 'strict' || clock.now() <= tsOfDayTime(t, cutoffOf(db, kind, t))) return '';
  if (extensionFor(db, rmId, kind, t)) return '';
  return 'The reporting cut-off has passed. Ask the Admin for a same-day extension.';
}
function leadStart(db, dealerId) { let s = null; (db.allocations || []).forEach((a) => { if (a && a.dealerId === dealerId && a.from && (!s || a.from < s)) s = a.from; }); return s; }
function allocOn(db, vehicleId, day) { return (db.allocations || []).find((a) => a && a.vehicleId === vehicleId && a.from && a.from <= day && (!a.to || day < a.to)) || null; }
function rmOfDealerOn(db, dealerId, day) { const a = (db.assignments || []).find((x) => x && x.dealerId === dealerId && x.from <= day && (!x.to || x.to >= day)); return a ? a.rmId : null; }

module.exports = { TZ, REPORTING_DEFAULTS, isoOf, todayISO, addDays, tsOfDayTime, DAY_RE, TIME_RE, rules, cutoffOf, startOf, stampTiming, extensionFor, cutoffBlock, leadStart, allocOn, rmOfDealerOn };
