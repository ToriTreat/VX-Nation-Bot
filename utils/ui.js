'use strict';

// Old helper names kept so nothing breaks; everything now uses the VX style in utils/vx.js.
const vx = require('./vx');
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

const isClient = (v) => v && typeof v === 'object' && (v.user !== undefined || v.guilds !== undefined);
// Lets callers pass the client first or not at all.
const shift = (args) => (isClient(args[0]) ? args.slice(1) : args);

module.exports = {
  isClient,
  success: (...a) => { const [t, b] = shift(a); return vx.ok(t, b); },
  error:   (...a) => { const [t, b, h] = shift(a); return vx.fail(t, b, h); },
  warning: (...a) => { const [t, b] = shift(a); return vx.warn(t, b); },
  info:    (...a) => { const [t, b] = shift(a); return vx.note(t, b); },
  noPerm:  (...a) => { const [need = 'Staff'] = shift(a); return vx.noPerm(need); },
  confirmPrompt(...a) {
    const [title, body, confirmId, cancelId] = shift(a);
    const embed = vx.card({ module: 'moderation', tone: 'amber', icon: 'warn', title, body, banner: false });
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId(confirmId).setLabel('Confirm').setStyle(ButtonStyle.Danger),
      new ButtonBuilder().setCustomId(cancelId).setLabel('Cancel').setStyle(ButtonStyle.Secondary),
    );
    return { embeds: [embed], components: [row] };
  },
};
