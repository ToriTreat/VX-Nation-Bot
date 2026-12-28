'use strict';

// Vextor Nation banners, shipped with the bot in assets/banners and attached to
// messages directly — no image hosting needed.
const path = require('path');
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');

const DIR = path.join(__dirname, '..', 'assets', 'banners');

const BANNERS = {
  command:     'vx_command.jpg',
  moderation:  'vx_moderation.jpg',
  welcome:     'vx_welcome.jpg',
  rules:       'vx_rules.jpg',
  grinding:    'vx_grinding.jpg',
  application: 'vx_application.jpg',
  info:        'vx_info.jpg',
  staff:       'vx_staff.jpg',
};

// Which banner each command uses. Change a value here to swap banners.
// Any command not listed falls back to the general "command" banner.
const COMMAND_BANNERS = {
  ban: 'moderation', unban: 'moderation', kick: 'moderation',
  timeout: 'moderation', warn: 'moderation', warnings: 'moderation',
  help: 'command', rules: 'rules', ticket: 'application',
  avatar: 'info', botinfo: 'info', serverinfo: 'info', userinfo: 'info', info: 'info',
  lock: 'staff', unlock: 'staff', purge: 'staff', slowmode: 'staff', role: 'staff',
  say: 'staff', dm: 'staff', support: 'command',
};

function file(kind) {
  const name = BANNERS[kind] || BANNERS.command;
  return new AttachmentBuilder(path.join(DIR, name), { name });
}

function url(kind) {
  return `attachment://${BANNERS[kind] || BANNERS.command}`;
}

// Adds the banner image to every embed in a message payload that has no image yet.
function apply(payload, kind) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.embeds) || !payload.embeds.length) {
    return payload;
  }
  let used = false;
  const embeds = payload.embeds.map((e) => {
    const built = e instanceof EmbedBuilder ? e : EmbedBuilder.from(e);
    if (e.noBanner || built.data.image?.url) return built;
    used = true;
    return built.setImage(url(kind));
  });
  if (!used) return payload;
  return { ...payload, embeds, files: [...(payload.files || []), file(kind)] };
}

// Wraps message.reply / message.channel.send for one command run so every
// embed that command sends gets its banner, without editing each command.
function wrapMessage(message, commandName) {
  const kind = COMMAND_BANNERS[commandName] || 'command';
  const origReply = message.reply.bind(message);
  message.reply = (p) => origReply(typeof p === 'string' ? p : apply(p, kind));

  const channel = message.channel;
  const proxy = Object.create(channel);
  proxy.send = (p) => channel.send(typeof p === 'string' ? p : apply(p, kind));
  Object.defineProperty(message, 'channel', { value: proxy, configurable: true });
  return message;
}

module.exports = { BANNERS, COMMAND_BANNERS, file, url, apply, wrapMessage };
