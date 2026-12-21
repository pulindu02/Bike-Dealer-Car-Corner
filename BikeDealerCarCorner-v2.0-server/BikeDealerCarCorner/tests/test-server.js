#!/usr/bin/env node
'use strict';
/* TEST USE ONLY — never run this for real users.
   Starts the real application server with a fresh data folder plus helper endpoints that the
   automated browser tests need: move the server clock, give accounts a known test password and
   apply a raw data change (used to simulate a vehicle transfer, which has no screen).
   Usage: node tests/test-server.js <port> <dataDir> */
const http = require('http');
const path = require('path');
const fs = require('fs');
const port = +process.argv[2] || 8123;
const dataDir = process.argv[3] || path.join(require('os').tmpdir(), `bdcc-test-${port}`);
fs.rmSync(dataDir, { recursive: true, force: true });
process.env.DATA_DIR = dataDir; process.env.GOOGLE_FONTS = 'false'; process.env.IP_MAX_FAILED_ATTEMPTS = '100000';
/* the tests move the clock forward by days, so sessions must not time out */
process.env.SESSION_IDLE_MINUTES = '10000000'; process.env.SESSION_MAX_HOURS = '10000000';
const { createApp } = require('../server/server');
const clock = require('../server/lib/clock');
const A = require('../server/lib/access');
const S = require('../server/shared/sync-core');
const TEST_PASSWORD = 'Test-Only-Password-2026';
const app = createApp();
app.auth.setPassword('U-ADMIN', TEST_PASSWORD, { mustChange: false });
const read = (req) => new Promise((ok) => { let b = ''; req.on('data', (c) => { b += c; }); req.on('end', () => ok(b ? JSON.parse(b) : {})); });
let failSync = false;
const server = http.createServer(async (req, res) => {
  if (failSync && req.url.startsWith('/api/sync')) { res.writeHead(503); res.end('{}'); return; }
  if (!req.url.startsWith('/__test/')) return app.handler(req, res);
  const body = await read(req); const reply = (o, code = 200) => { res.writeHead(code, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
  try {
    if (req.url === '/__test/clock') { clock._setOffsetForTests(Date.parse(body.iso) - Date.now()); return reply({ ok: true, now: clock.iso() }); }
    if (req.url === '/__test/password') {
      const acct = A.findLogin(app.store.doc, body.username); if (!acct) return reply({ error: 'no such user' }, 404);
      if (!body.keep || !app.auth.credential(acct.id)) app.auth.setPassword(acct.id, body.password || TEST_PASSWORD, { mustChange: !!body.mustChange });
      app.auth.unlock(acct.id); return reply({ ok: true, id: acct.id });
    }
    if (req.url === '/__test/mutate') {
      const before = S.snapshot(app.store.doc); const doc = JSON.parse(JSON.stringify(app.store.doc));
      new Function('doc', body.code)(doc); // eslint-disable-line no-new-func
      const { ops } = S.diff(before, doc);
      app.store.commit(ops.map((o) => ({ op: o.op, path: o.path, value: o.value, front: o.front })));
      return reply({ ok: true, changed: ops.length });
    }
    if (req.url === '/__test/outage') { failSync = !!body.on; return reply({ ok: true }); }
    if (req.url === '/__test/datadir') return reply({ dir: dataDir });
    if (req.url === '/__test/doc') return reply(app.store.doc || {});
    if (req.url === '/__test/audit') return reply({ events: app.store.auditList(200) });
    return reply({ error: 'unknown' }, 404);
  } catch (e) { return reply({ error: e.message }, 500); }
});
server.listen(port, '127.0.0.1', () => console.log(`test server on ${port}`));
process.on('SIGTERM', () => { server.close(); app.store.close(); process.exit(0); });
