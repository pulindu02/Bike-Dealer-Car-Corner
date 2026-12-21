'use strict';
/* Single source of the server's current time. (The automated test launcher in tests/ can shift it;
   the production server never does.) */
let offset = 0;
module.exports = {
  now: () => Date.now() + offset,
  iso: () => new Date(Date.now() + offset).toISOString(),
  _setOffsetForTests: (ms) => { offset = ms; },
};
