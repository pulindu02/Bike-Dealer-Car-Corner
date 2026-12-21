/* BIKE DEALER CAR CORNER — record-level change tracking shared by the browser and the server.
   The dataset is split into individual records ("paths"). The browser sends only the records
   that changed since its last sync; the server checks each one against the user's role. */
(function (root) {
  'use strict';
  const SEP = '\u001f';
  /* Arrays whose elements are records, and the field that identifies each element */
  const KEYED = {
    users: 'id', rms: 'id', salesExecs: 'id', dealers: 'id', assignments: 'id', models: 'id', colours: 'id',
    vehicles: 'id', allocations: 'id', movements: 'id', activity: 'id', notifs: 'id', brands: 'id', variants: 'id',
    'settings.reporting': 'from', 'settings.extensions': 'id', 'settings.pwRequests': 'id', 'settings.templates': 'key',
  };
  /* Two-level maps: leads[dealerId][day], verifications[day][vehicleId], verifDrafts[day][vehicleId] */
  const NESTED2 = new Set(['leads', 'verifications', 'verifDrafts']);
  const OBJECTS = new Set(['settings']); /* objects whose members are flattened one level */

  const join = (parts) => parts.join(SEP);
  const split = (p) => p.split(SEP);

  /* Flatten a dataset into Map(path -> record value) */
  function flatten(db) {
    const out = new Map();
    if (!db || typeof db !== 'object') return out;
    const arr = (name, list, prefix) => {
      const kf = KEYED[name];
      if (!kf || !Array.isArray(list) || list.some((e) => !e || typeof e !== 'object' || e[kf] == null)) { out.set(join(prefix), list); return; }
      list.forEach((e) => out.set(join([...prefix, String(e[kf])]), e));
      out.set(join([...prefix, '#']), true); /* marks the collection as present even when empty */
    };
    Object.keys(db).forEach((k) => {
      const v = db[k];
      if (NESTED2.has(k) && v && typeof v === 'object' && !Array.isArray(v)) {
        out.set(join([k, '#']), true);
        Object.keys(v).forEach((a) => { const inner = v[a]; if (inner && typeof inner === 'object') Object.keys(inner).forEach((b) => out.set(join([k, a, b]), inner[b])); });
      } else if (OBJECTS.has(k) && v && typeof v === 'object' && !Array.isArray(v)) {
        out.set(join([k, '#']), true);
        Object.keys(v).forEach((s) => { const name = `${k}.${s}`; if (KEYED[name] && Array.isArray(v[s])) arr(name, v[s], [k, s]); else out.set(join([k, s]), v[s]); });
      } else if (Array.isArray(v) && KEYED[k]) arr(k, v, [k]);
      else out.set(join([k]), v);
    });
    return out;
  }
  /* Stable 32-bit FNV-1a hash of a record's JSON, used to detect concurrent edits */
  function hash(str) { let h = 0x811c9dc5; for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36); }
  const json = (v) => JSON.stringify(v === undefined ? null : v);

  /* Snapshot: Map(path -> json string) */
  function snapshot(db) { const m = new Map(); flatten(db).forEach((v, p) => m.set(p, json(v))); return m; }

  /* Compare a snapshot with the current dataset. Returns { ops, next } where next is the new snapshot. */
  function diff(base, db) {
    const ops = []; const next = new Map(); const cur = flatten(db);
    cur.forEach((v, p) => {
      const s = json(v); next.set(p, s);
      const b = base.get(p);
      if (b === s) return;
      const op = { op: 'put', path: p, value: v === undefined ? null : JSON.parse(s), base: b == null ? null : hash(b) };
      const parts = split(p);
      if (b == null && parts.length >= 2 && parts[parts.length - 1] !== '#') { /* new array element: front or back? */
        const name = parts.length === 3 ? `${parts[0]}.${parts[1]}` : parts[0];
        if (KEYED[name]) { const list = parts.length === 3 ? (db[parts[0]] || {})[parts[1]] : db[parts[0]]; const kf = KEYED[name]; if (Array.isArray(list) && list.length && String(list[0][kf]) === parts[parts.length - 1] && list.length > 1) op.front = true; }
      }
      ops.push(op);
    });
    base.forEach((b, p) => { if (!cur.has(p)) ops.push({ op: 'del', path: p, base: hash(b) }); });
    return { ops, next };
  }

  /* Read / write a record at a path inside a dataset object */
  function locate(db, path) {
    const parts = split(path); const top = parts[0];
    if (parts.length === 1) return { kind: 'top', key: top };
    if (parts[parts.length - 1] === '#') return { kind: 'marker', parts };
    if (NESTED2.has(top)) return { kind: 'nested', a: parts[1], b: parts[2], top };
    if (OBJECTS.has(top)) {
      const name = `${top}.${parts[1]}`;
      if (parts.length === 3 && KEYED[name]) return { kind: 'arr', name, holder: () => (db[top] = db[top] || {}), field: parts[1], key: parts[2], kf: KEYED[name] };
      return { kind: 'objkey', top, key: parts[1] };
    }
    if (KEYED[top]) return { kind: 'arr', name: top, holder: () => db, field: top, key: parts[1], kf: KEYED[top] };
    return { kind: 'unknown' };
  }
  function get(db, path) {
    const L = locate(db, path);
    if (L.kind === 'top') return db[L.key];
    if (L.kind === 'marker') { const [a, b] = L.parts; return b === '#' ? (db[a] !== undefined ? true : undefined) : (db[a] && db[a][b] !== undefined ? true : undefined); }
    if (L.kind === 'nested') return ((db[L.top] || {})[L.a] || {})[L.b];
    if (L.kind === 'objkey') return (db[L.top] || {})[L.key];
    if (L.kind === 'arr') { const list = L.holder()[L.field]; return Array.isArray(list) ? list.find((e) => e && String(e[L.kf]) === L.key) : undefined; }
    return undefined;
  }
  function put(db, path, value, front) {
    const L = locate(db, path);
    if (L.kind === 'top') { db[L.key] = value; return; }
    if (L.kind === 'marker') {
      const [a, b] = L.parts;
      if (b === '#') { if (db[a] === undefined) db[a] = NESTED2.has(a) || OBJECTS.has(a) ? {} : []; return; }
      db[a] = db[a] || {}; if (db[a][b] === undefined) db[a][b] = []; return;
    }
    if (L.kind === 'nested') { db[L.top] = db[L.top] || {}; db[L.top][L.a] = db[L.top][L.a] || {}; db[L.top][L.a][L.b] = value; return; }
    if (L.kind === 'objkey') { db[L.top] = db[L.top] || {}; db[L.top][L.key] = value; return; }
    if (L.kind === 'arr') {
      const h = L.holder(); if (!Array.isArray(h[L.field])) h[L.field] = [];
      const list = h[L.field]; const i = list.findIndex((e) => e && String(e[L.kf]) === L.key);
      if (i >= 0) list[i] = value; else if (front) list.unshift(value); else list.push(value);
    }
  }
  function del(db, path) {
    const L = locate(db, path);
    if (L.kind === 'top') { delete db[L.key]; return; }
    if (L.kind === 'nested') { const o = (db[L.top] || {})[L.a]; if (o) { delete o[L.b]; if (!Object.keys(o).length) delete db[L.top][L.a]; } return; }
    if (L.kind === 'objkey') { if (db[L.top]) delete db[L.top][L.key]; return; }
    if (L.kind === 'arr') { const list = L.holder()[L.field]; if (Array.isArray(list)) { const i = list.findIndex((e) => e && String(e[L.kf]) === L.key); if (i >= 0) list.splice(i, 1); } }
  }
  const api = { SEP, KEYED, NESTED2, flatten, snapshot, diff, hash, json, split, join, locate, get, put, del };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.BDCCSync = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
