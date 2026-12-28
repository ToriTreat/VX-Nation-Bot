'use strict';

// Vextor Nation embed style. Every embed the bot sends is built here so the whole
// bot looks like one thing. Edit colours, divider or footer in one place.
const { EmbedBuilder } = require('discord.js');
const SLOTS = require('../config/emojis');

const COLOR = {
  base:  0x0E0D12, // obsidian, the default
  pink:  0xFF2E7E, // ink game pink
  green: 0x2BD576,
  red:   0xFF3B4E,
  amber: 0xFFB020,
};

// ── small caps (Inju style). "x" stays plain so letters never turn into odd glyphs ──
const SC = {};
'abcdefghijklmnopqrstuvwyz'.split('').forEach((c, i) => {
  SC[c] = 'ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡʏᴢ'[i];
});
const PROTECT = /https?:\/\/\S+|<[^>]+>|`[^`]*`/g;
function sc(text) {
  if (text == null) return '';
  const keep = [];
  const s = String(text).replace(PROTECT, (m) => { keep.push(m); return `\u0000${keep.length - 1}\u0000`; });
  let out = '';
  for (const ch of s.toLowerCase()) out += SC[ch] || ch;
  return out.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
}

// ── emojis ──
let _client = null;
function bind(client) { _client = client; }
// A slot can have a third name: its animated version. It's used when that
// emoji is on the server, otherwise the static one, otherwise the fallback.
function e(slot) {
  const def = SLOTS[slot];
  if (!def) return '';
  const [name, fallback, animated] = def;
  if (/^<a?:\w+:\d+>$/.test(name)) return name;
  const find = (n) => n && _client?.emojis?.cache?.find((x) => x.name === n);
  const found = find(animated) || find(name);
  return found ? found.toString() : fallback;
}
// For buttons: returns an emoji object or undefined (button keeps its label only)
function btnEmoji(slot) {
  const [name] = SLOTS[slot] || [];
  const found = _client?.emojis?.cache?.find((x) => x.name === name);
  return found ? { id: found.id, name: found.name, animated: found.animated } : undefined;
}

// ── layout bits ──
const divider = () => `${e('circle')} ${'━'.repeat(9)} ${e('triangle')} ${'━'.repeat(9)} ${e('square')}`;
const line = () => '━'.repeat(26);
// > ◯ **ʟᴀʙᴇʟ** ・ value
function row(slot, label, value) {
  return `> ${e(slot)} **${sc(label)}** ・ ${value}`;
}
function rows(list) {
  return list.filter(Boolean).map(([slot, label, value]) => row(slot, label, value)).join('\n');
}
const code = (v) => `\`${String(v ?? '—').replace(/`/g, "'")}\``;
const ts = (date, style = 'R') => `<t:${Math.floor(new Date(date).getTime() / 1000)}:${style}>`;

/**
 * card({ client, module, title, sub, body, tone, thumb, banner, image, fields })
 *  module  shows in the author line and footer, e.g. 'moderation'
 *  title   bold heading inside the embed
 *  sub     small grey line under the title
 *  body    string or array of lines
 *  tone    base | pink | green | red | amber
 */
// Which banner each embed module uses
const MODULE_BANNERS = {
  moderation: 'moderation', welcome: 'welcome', rules: 'rules',
  applications: 'application', tickets: 'application', support: 'application',
  info: 'info', staff: 'staff', setup: 'staff', help: 'command', system: 'command',
};

const url = (u) => (typeof u === 'string' && /^(https?|attachment):\/\//.test(u) ? u : undefined);

function card(o = {}) {
  const client = o.client || _client;
  if (client) bind(client);
  const avatar = url(client?.user?.displayAvatarURL?.({ size: 128 }));
  const head = o.title ? `${o.icon ? e(o.icon) + ' ' : ''}**${sc(o.title)}**` : null;
  const sub = o.sub ? `-# ${o.sub}` : null;
  const body = Array.isArray(o.body) ? o.body.filter((x) => x != null).join('\n') : o.body;

  const em = new EmbedBuilder()
    .setColor(COLOR[o.tone] ?? COLOR.base)
    .setAuthor({ name: `VEXTOR NATION  ・  ${sc(o.module || 'system')}`, iconURL: url(o.authorIcon) || avatar })
    .setFooter({ text: `VN BOT V2  ・  ${sc(o.module || 'system')}`, iconURL: avatar })
    .setTimestamp();

  const desc = [head, sub, head || sub ? '' : null, body].filter((x) => x != null).join('\n').trim();
  if (desc) em.setDescription(desc.slice(0, 4096));
  if (o.fields?.length) em.addFields(o.fields);
  if (url(o.thumb)) em.setThumbnail(o.thumb);
  if (url(o.image)) em.setImage(o.image);
  if (o.image) em.noBanner = true;
  // Every embed gets a banner. Which one depends on the embed's module.
  em.bannerKind = o.bannerKind || MODULE_BANNERS[o.module] || 'command';
  return em;
}

// ── status shortcuts (no banner, short and to the point) ──
const ok   = (title, text, client) => card({ client, module: 'system', tone: 'green', icon: 'yes',  title, body: text });
const fail = (title, text, hint, client) => card({ client, module: 'system', tone: 'red', icon: 'no', title,
  body: [text, hint ? `-# usage ・ ${code(hint)}` : null] });
const warn = (title, text, client) => card({ client, module: 'system', tone: 'amber', icon: 'warn', title, body: text });
const note = (title, text, client) => card({ client, module: 'system', icon: 'arrow', title, body: text });
const noPerm = (need, client) => fail('no access', `You need **${need}** to use this.`, null, client);

module.exports = { MODULE_BANNERS, COLOR, sc, bind, e, btnEmoji, divider, line, row, rows, code, ts, card, ok, fail, warn, note, noPerm };
