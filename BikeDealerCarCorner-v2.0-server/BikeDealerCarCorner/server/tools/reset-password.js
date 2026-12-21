#!/usr/bin/env node
'use strict';
/* Emergency password reset, run ON THE SERVER by IT (e.g. if the only Admin forgot their password).
     node tools/reset-password.js admin
   Prints a one-time password, unlocks the account and signs it out everywhere.
   The user must choose a new password at the next sign-in. Works while the server is running. */
const path = require('path');
const config = require('../lib/config');
const Store = require('../lib/store');
const Auth = require('../lib/auth');
const A = require('../lib/access');
const username = process.argv[2];
if (!username) { console.log('Usage: node tools/reset-password.js <username>\nAccounts:'); }
const cfg = config.load();
const store = Store.open(cfg); const auth = Auth.create(store, cfg);
const accts = A.accounts(store.doc);
if (!username) { accts.forEach((a) => console.log(`  ${a.username.padEnd(24)} ${a.role === 'admin' ? 'Admin' : 'Regional Manager'}${a.active && a.loginEnabled ? '' : '  (inactive or sign-in disabled)'}`)); store.close(); process.exit(0); }
const acct = A.findLogin(store.doc, username);
if (!acct) { console.error(`No account with the username or email "${username}".`); store.close(); process.exit(1); }
const pw = auth.tempPassword();
auth.setPassword(acct.id, pw, { mustChange: true }); auth.endUserSessions(acct.id);
store.audit('temp_password_issued', { username: 'server console', detail: `${acct.username} (reset-password tool)` });
console.log(`\nOne-time password for ${acct.username}: ${pw}\nThe account is unlocked; the user must choose a new password at the next sign-in.`);
if (A.blockReason(acct)) console.log(`Note: ${A.blockReason(acct)}`);
store.close();
