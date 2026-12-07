'use strict';

// Server settings: /config values first, then .env, then nothing.
// Lets you point the bot at channels without touching the host panel.
const mongoose = require('mongoose');
const config = require('../config/bot');
const logger = require('./logger');

const KEYS = {
  'welcome-channel':      { field: 'welcomeChannelId',        kind: 'text',     label: 'welcome channel' },
  'rules-channel':        { field: 'rulesChannelId',          kind: 'text',     label: 'rules channel' },
  'applications-channel': { field: 'verifyChannelId',         kind: 'text',     label: 'applications channel' },
  'support-channel':      { field: 'supportChannelId',        kind: 'text',     label: 'support channel' },
  'application-category': { field: 'applicationCategoryId',   kind: 'category', label: 'application tickets category' },
  'support-category':     { field: 'supportCategoryId',       kind: 'category', label: 'support tickets category' },
  'application-logs':     { field: 'applicationLogChannelId', kind: 'text',     label: 'application logs' },
  'ticket-logs':          { field: 'transcriptChannelId',     kind: 'text',     label: 'support ticket logs' },
};

const cache = new Map(); // guildId -> settings object
const dbOK = () => mongoose.connection.readyState === 1;
const Model = () => require('../database/models/GuildConfig');

async function load(guildId) {
  if (cache.has(guildId)) return cache.get(guildId);
  let s = {};
  if (dbOK()) {
    const doc = await Model().findOne({ guildId }).lean().catch(() => null);
    s = doc?.settings || {};
  }
  cache.set(guildId, s);
  return s;
}

// get(guildId, 'welcome-channel') -> channel id or ''
async function get(guildId, key) {
  const k = KEYS[key];
  if (!k) return '';
  const s = await load(guildId);
  return s[key] || config[k.field] || '';
}

async function set(guildId, key, value) {
  const s = { ...(await load(guildId)), [key]: value || '' };
  cache.set(guildId, s);
  if (!dbOK()) return { saved: false };
  try {
    await Model().findOneAndUpdate({ guildId }, { guildId, settings: s }, { upsert: true });
    return { saved: true };
  } catch (err) {
    logger.error(`Saving setting ${key} failed: ${err.message}`);
    return { saved: false, error: err.message };
  }
}

async function all(guildId) {
  const out = {};
  for (const key of Object.keys(KEYS)) out[key] = await get(guildId, key);
  return out;
}

module.exports = { KEYS, get, set, all };
