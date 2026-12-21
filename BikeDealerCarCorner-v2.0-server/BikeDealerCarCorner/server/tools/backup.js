#!/usr/bin/env node
'use strict';
/* Takes a consistent backup of the database (safe while the server is running).
     node tools/backup.js            -> data/backups/bdcc-<date-time>-manual.db
   To restore: stop the server, copy the backup over data/bdcc.db, delete data/bdcc.db-wal and
   data/bdcc.db-shm if present, then start the server again. */
const config = require('../lib/config');
const Store = require('../lib/store');
const store = Store.open(config.load());
const file = store.backup('manual');
console.log(`Backup written: ${file}`);
store.close();
