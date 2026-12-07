'use strict';

// VX Nation banners, shipped with the bot in assets/banners and attached to
// messages directly — no image hosting needed.
const path = require('path');
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');

const DIR = path.join(__dirname, '..', 'assets', 'banners');

// Everyday banners: just the logo on different backgrounds. Any command
// without its own banner gets a random one of these, so it never gets boring.
const EVERYDAY = [1, 2, 3, 4, 5, 6].map((n) => `vx_everyday_${n}.jpg`);

const BANNERS = {
  moderation:  'vx_moderation.jpg',
  welcome:     'vx_welcome.jpg',
  rules:       'vx_rules.jpg',
  application: 'vx_application.jpg',
  info:        'vx_info.jpg',
  staff:       'vx_staff.jpg',
};

// Which banner each command uses. Change a value here to swap banners.
// Any command not listed gets a random everyday banner.
const COMMAND_BANNERS = {
  ban: 'moderation', unban: 'moderation', kick: 'moderation',
  timeout: 'moderation', warn: 'moderation', warnings: 'moderation',
  help: 'everyday', rules: 'rules',
  avatar: 'info', botinfo: 'info', serverinfo: 'info', userinfo: 'info', info: 'info',
  lock: 'staff', unlock: 'staff', purge: 'staff', slowmode: 'staff', role: 'staff',
  say: 'staff', dm: 'staff',
};

function pick(kind) {
  return BANNERS[kind] || EVERYDAY[Math.floor(Math.random() * EVERYDAY.length)];
}

// file() and url() take a kind ('welcome') or an exact file name from pick()
function file(kind) {
  const name = kind && kind.endsWith('.jpg') ? kind : pick(kind);
  return new AttachmentBuilder(path.join(DIR, name), { name });
}

function url(kind) {
  return `attachment://${kind && kind.endsWith('.jpg') ? kind : pick(kind)}`;
}

// Adds the banner image to every embed in a message payload that has no image yet.
function apply(payload, kind) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.embeds) || !payload.embeds.length) {
    return payload;
  }
  let used = false;
  const name = pick(kind);
  const embeds = payload.embeds.map((e) => {
    const built = e instanceof EmbedBuilder ? e : EmbedBuilder.from(e);
    if (e.noBanner || built.data.image?.url) return built;
    used = true;
    return built.setImage(url(name));
  });
  if (!used) return payload;
  return { ...payload, embeds, files: [...(payload.files || []), file(name)] };
}

// Wraps message.reply / message.channel.send for one command run so every
// embed that command sends gets its banner, without editing each command.
function wrapMessage(message, commandName) {
  const kind = COMMAND_BANNERS[commandName] || 'everyday';
  const origReply = message.reply.bind(message);
  message.reply = (p) => origReply(typeof p === 'string' ? p : apply(p, kind));

  const channel = message.channel;
  const proxy = Object.create(channel);
  proxy.send = (p) => channel.send(typeof p === 'string' ? p : apply(p, kind));
  Object.defineProperty(message, 'channel', { value: proxy, configurable: true });
  return message;
}

module.exports = { BANNERS, EVERYDAY, pick, COMMAND_BANNERS, file, url, apply, wrapMessage };
