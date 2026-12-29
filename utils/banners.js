'use strict';

// Vexor Nation banners, shipped with the bot in assets/banners and attached to
// messages directly — no image hosting needed.
const path = require('path');
const { AttachmentBuilder, EmbedBuilder } = require('discord.js');

const DIR = path.join(__dirname, '..', 'assets', 'banners');

const BANNERS = {
  command:     'vx_command.jpg',
  moderation:  'vx_moderation.jpg',
  welcome:     'vx_welcome.jpg',
  rules:       'vx_rules.jpg',
  application: 'vx_application.jpg',
  info:        'vx_info.jpg',
  staff:       'vx_staff.jpg',
};

// Which banner each command uses. Change a value here to swap banners.
// Any command not listed falls back to the general "command" banner.
const COMMAND_BANNERS = {
  ban: 'moderation', unban: 'moderation', kick: 'moderation',
  timeout: 'moderation', warn: 'moderation', warnings: 'moderation',
  help: 'command', rules: 'rules', application: 'application', apply: 'application',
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
// kind: force one banner for the whole message; otherwise each embed's own
// bannerKind (set by vx.card) is used. Embeds that already have an image keep it.
function apply(payload, kind, { edit = false } = {}) {
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.embeds) || !payload.embeds.length) {
    return payload;
  }
  const need = new Set();
  const embeds = payload.embeds.map((e) => {
    const built = e instanceof EmbedBuilder ? e : EmbedBuilder.from(e);
    if (e.noBanner || built.data.image?.url) return built;
    const k = BANNERS[kind] ? kind : (BANNERS[e.bannerKind] ? e.bannerKind : 'command');
    need.add(k);
    return built.setImage(url(k));
  });
  if (!need.size) return payload;
  const have = new Set((payload.files || []).map((f) => f?.name));
  const extra = [...need].filter((k) => !have.has(BANNERS[k])).map(file);
  const out = { ...payload, embeds, files: [...(payload.files || []), ...extra] };
  // On an edit, swap the old banner file instead of stacking a second one
  if (edit && extra.length && out.attachments === undefined) out.attachments = [];
  return out;
}

// Puts banners on every embed the bot sends anywhere (channels, DMs, replies,
// slash commands, buttons, edits), so no command can send a plain embed.
let installed = false;
function install() {
  if (installed) return;
  installed = true;
  const djs = require('discord.js');
  const wrap = (proto, method, opts) => {
    const orig = proto?.[method];
    if (typeof orig !== 'function' || orig.__vnBanner) return;
    const fn = function (p, ...rest) {
      return orig.call(this, typeof p === 'object' && p !== null ? apply(p, null, opts) : p, ...rest);
    };
    fn.__vnBanner = true;
    proto[method] = fn;
  };
  for (const name of ['TextChannel', 'NewsChannel', 'ThreadChannel', 'DMChannel', 'VoiceChannel', 'StageChannel', 'PartialGroupDMChannel']) {
    wrap(djs[name]?.prototype, 'send');
  }
  wrap(djs.Message.prototype, 'edit', { edit: true });
  for (const name of ['ChatInputCommandInteraction', 'CommandInteraction', 'MessageComponentInteraction', 'ButtonInteraction', 'StringSelectMenuInteraction', 'ModalSubmitInteraction', 'ContextMenuCommandInteraction']) {
    const proto = djs[name]?.prototype;
    if (!proto) continue;
    wrap(proto, 'reply');
    wrap(proto, 'followUp');
    wrap(proto, 'editReply', { edit: true });
    wrap(proto, 'update', { edit: true });
  }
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

module.exports = { BANNERS, COMMAND_BANNERS, file, url, apply, install, wrapMessage };
