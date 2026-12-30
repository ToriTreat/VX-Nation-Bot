'use strict';

// Clan name rule: applicants need the clan prefix at the start of their ROBLOX
// display name, e.g. VN_ToriTreat. Change NAME_PREFIX in your env.
// We look the Roblox account up with Roblox's public API (no key needed).
const config = require('../config/bot');
const logger = require('./logger');

function hasPrefix(name) {
  return String(name || '').toLowerCase().startsWith(config.namePrefix.toLowerCase());
}

// Returns { status: 'found', id, name, displayName } | { status: 'not_found' } | { status: 'error' }
async function lookupRoblox(username) {
  const clean = String(username || '').trim().replace(/^@/, '');
  if (!/^[A-Za-z0-9_]{3,20}$/.test(clean)) return { status: 'not_found' };
  try {
    const res = await fetch('https://users.roblox.com/v1/usernames/users', {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify({ usernames: [clean], excludeBannedUsers: true }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const u = json?.data?.[0];
    if (!u) return { status: 'not_found' };
    return { status: 'found', id: u.id, name: u.name, displayName: u.displayName };
  } catch (err) {
    logger.warn(`Roblox lookup failed for ${clean}: ${err.message}`);
    return { status: 'error' };
  }
}

module.exports = { hasPrefix, lookupRoblox };
