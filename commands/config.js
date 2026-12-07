'use strict';

// /config               shows every setting
// /config <setting> <#channel or category>   changes one
const { ChannelType } = require('discord.js');
const ui = require('../utils/ui');
const vx = require('../utils/vx');
const settings = require('../utils/settings');
const config = require('../config/bot');

const ICON = { text: 'hash', category: 'ticket' };

async function show(message, savedNote) {
  const all = await settings.all(message.guild.id);
  const lines = Object.entries(settings.KEYS).map(([key, k]) => {
    const id = all[key];
    const ch = id && message.guild.channels.cache.get(id);
    const val = !id ? `${vx.e('offline')} not set`
      : !ch ? `${vx.e('warn')} ${vx.code(id)} (channel not found)`
      : k.kind === 'category' ? `${vx.e('online')} ${ch.name}` : `${vx.e('online')} <#${id}>`;
    return vx.row(ICON[k.kind], key, val);
  });
  return message.reply({ embeds: [vx.card({
    module: 'setup', icon: 'settings',
    title: 'server settings',
    sub: savedNote || 'change one with /config setting channel',
    body: [
      lines.join('\n'),
      '',
      `${vx.e('level')} **${vx.sc('requirements')}** ・ lvl ${vx.code(`${config.minLevel}+`)} ・ wins ${vx.code(`${config.minWins}+`)}`,
      '-# requirements come from MIN_LEVEL and MIN_WINS on your host',
    ],
    banner: false,
  })] });
}

async function execute(message, args) {
  const key = (args[0] || '').toLowerCase();
  if (!key) return show(message);

  const k = settings.KEYS[key];
  if (!k) {
    return message.reply({ embeds: [ui.error('unknown setting', `Pick one of: ${Object.keys(settings.KEYS).map(vx.code).join(' ')}`, '/config welcome-channel #welcome')] });
  }
  const id = message.mentions.channels.first()?.id || (args[1] || '').replace(/[<#>]/g, '');
  if (['off', 'none', 'clear'].includes(id)) {
    await settings.set(message.guild.id, key, '');
    return show(message, `${k.label} cleared`);
  }
  const ch = /^\d{17,20}$/.test(id) ? await message.guild.channels.fetch(id).catch(() => null) : null;
  if (!ch) return message.reply({ embeds: [ui.error('channel not found', `Give me the ${k.label}. For categories, paste the category ID.`, `/config ${key} #channel`)] });
  if (k.kind === 'category' && ch.type !== ChannelType.GuildCategory) {
    return message.reply({ embeds: [ui.error('that\'s not a category', `${vx.code(key)} needs a category, not a channel.`)] });
  }
  if (k.kind === 'text' && !ch.isTextBased()) {
    return message.reply({ embeds: [ui.error('that\'s not a text channel', `${vx.code(key)} needs a text channel.`)] });
  }
  const res = await settings.set(message.guild.id, key, ch.id);
  return show(message, res.saved ? `${k.label} saved` : `${k.label} set until the bot restarts (database offline)`);
}

module.exports = { name: 'config', execute };
