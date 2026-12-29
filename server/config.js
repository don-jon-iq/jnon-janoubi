'use strict';

/**
 * Central environment configuration.
 * A missing secret never stops the public store from booting (a crash here is
 * a 502 for every customer). It only locks the admin dashboard, and says so
 * in the logs.
 */

const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

function optional(name) {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : null;
}

function warn(message) {
  // eslint-disable-next-line no-console
  console.warn(`[config] WARNING: ${message}`);
}

const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';

// Signs the session JWT. Without one, use a random secret for this process:
// still unguessable, but admins are logged out on every restart.
let SESSION_SECRET = optional('SESSION_SECRET');
if (!SESSION_SECRET) {
  SESSION_SECRET = crypto.randomBytes(32).toString('hex');
  warn('SESSION_SECRET is not set. Using a temporary one; admin sessions end on every restart.');
}

// Admin password: prefer a precomputed hash; otherwise hash the plaintext once now.
// null means no password is configured, and every login is refused.
let ADMIN_PASSWORD_HASH = optional('ADMIN_PASSWORD_HASH');
if (!ADMIN_PASSWORD_HASH) {
  const plain = optional('ADMIN_PASSWORD');
  if (plain) {
    ADMIN_PASSWORD_HASH = bcrypt.hashSync(plain, 12);
  } else {
    warn('ADMIN_PASSWORD is not set. The store works, but /admin login is disabled until you set it.');
  }
}

// COOKIE_SECURE defaults to true in production. Allow an explicit override
// (e.g. COOKIE_SECURE=false) so the cookie works over plain http on localhost.
let cookieSecure = isProd;
if (typeof process.env.COOKIE_SECURE === 'string') {
  cookieSecure = process.env.COOKIE_SECURE.trim().toLowerCase() === 'true';
}

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, '..', 'data');

module.exports = Object.freeze({
  NODE_ENV,
  isProd,
  PORT: Number(process.env.PORT) || 8123,
  SESSION_SECRET,
  ADMIN_PASSWORD_HASH,
  COOKIE_SECURE: cookieSecure,
  SESSION_TTL: '2h',
  SESSION_TTL_MS: 2 * 60 * 60 * 1000,
  DATA_DIR,
  DB_PATH: path.join(DATA_DIR, 'store.db'),
  UPLOADS_DIR: path.join(DATA_DIR, 'uploads'),
  MAX_UPLOAD_BYTES: 5 * 1024 * 1024,
  PROJECT_ROOT: path.join(__dirname, '..')
});
