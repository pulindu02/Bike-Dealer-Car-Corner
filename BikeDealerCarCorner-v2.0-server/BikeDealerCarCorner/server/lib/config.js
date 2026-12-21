'use strict';
/* Settings come from environment variables, optionally written in a "config.env" file
   next to server.js (KEY=value per line). See config.env.example. */
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return {};
  const out = {};
  fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((line) => {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line); if (!m || line.trim().startsWith('#')) return;
    out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
  });
  return out;
}
function load() {
  const file = process.env.BDCC_CONFIG || path.join(ROOT, 'config.env');
  const env = { ...loadEnvFile(file), ...process.env };
  const num = (k, d) => (env[k] !== undefined && env[k] !== '' && Number.isFinite(+env[k]) ? +env[k] : d);
  const bool = (k, d) => (env[k] === undefined || env[k] === '' ? d : /^(1|true|yes|on)$/i.test(env[k]));
  const cfg = {
    root: ROOT,
    configFile: fs.existsSync(file) ? file : null,
    host: env.HOST || '0.0.0.0',
    port: num('PORT', 8080),
    dataDir: path.resolve(ROOT, env.DATA_DIR || 'data'),
    publicDir: path.resolve(ROOT, env.PUBLIC_DIR || 'public'),
    /* Public address of the site, e.g. https://bdcc.company.lk — used to check where requests come from */
    publicUrl: (env.PUBLIC_URL || '').replace(/\/+$/, ''),
    /* Set to true when a reverse proxy (IIS, nginx, a load balancer) sits in front of this server */
    trustProxy: bool('TRUST_PROXY', false),
    /* Serve HTTPS directly (optional; usually the reverse proxy does this) */
    tlsCert: env.TLS_CERT_FILE || '', tlsKey: env.TLS_KEY_FILE || '',
    /* Cookies are marked Secure (HTTPS only) — keep true in production; "auto" follows the request */
    cookieSecure: (env.COOKIE_SECURE || 'auto').toLowerCase(),
    sessionIdleMinutes: num('SESSION_IDLE_MINUTES', 480),
    sessionMaxHours: num('SESSION_MAX_HOURS', 12),
    rememberDays: num('REMEMBER_ME_DAYS', 7),
    loginMaxAttempts: num('LOGIN_MAX_ATTEMPTS', 5),
    lockMinutes: num('LOCK_MINUTES', 15),
    ipMaxAttempts: num('IP_MAX_FAILED_ATTEMPTS', 30),
    backupHour: num('BACKUP_HOUR', 1),
    backupKeepDays: num('BACKUP_KEEP_DAYS', 30),
    maxBodyMb: num('MAX_UPLOAD_MB', 30),
    /* Google Fonts for the interface typefaces; set to false on networks without internet access */
    googleFonts: bool('GOOGLE_FONTS', true),
    initialAdminPassword: env.INITIAL_ADMIN_PASSWORD || '',
  };
  if (!['auto', 'true', 'false'].includes(cfg.cookieSecure)) cfg.cookieSecure = 'auto';
  return cfg;
}
module.exports = { load, ROOT };
