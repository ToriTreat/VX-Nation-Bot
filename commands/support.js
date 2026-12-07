'use strict';

// Support panel. Separate from applications: own panel, own category,
// own channel names (support-username) and own log channel.
const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const vx = require('../utils/vx');

// Reasons people can pick. Edit freely: [value, label, description, emoji slot]
const REASONS = [
  ['question', 'General question', 'Anything about the clan or server', 'help'],
  ['report',   'Report a player',  'Someone breaking the rules',         'gavel'],
  ['staff',    'Staff issue',      'A problem with a staff member',      'shield'],
  ['other',    'Something else',   'Anything that doesn\'t fit above',   'note'],
];

function buildSupportPanelEmbed() {
  return vx.card({
    module: 'support', icon: 'headset',
    title: 'vx support',
    sub: 'pick what it\'s about and a private channel opens for you',
    body: [
      vx.divider(),
      '',
      REASONS.map(([, label, desc, slot]) => vx.row(slot, label, desc)).join('\n'),
      '',
      `-# ${vx.e('ticket')} want to join the clan? use the applications channel, not support.`,
    ],
  });
}

function buildSupportMenu() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId('vx_support_reason')
    .setPlaceholder('What do you need help with?')
    .addOptions(REASONS.map(([value, label, description, slot]) => {
      const o = { value, label, description };
      const em = vx.btnEmoji(slot); if (em) o.emoji = em;
      return o;
    }));
  return new ActionRowBuilder().addComponents(menu);
}

async function execute(message) {
  try {
    await message.channel.send({ embeds: [buildSupportPanelEmbed()], components: [buildSupportMenu()] });
  } catch (err) {
    message.channel.send(`Couldn't post the panel: ${err.message}`).catch(() => {});
  }
}

module.exports = { name: 'support', execute, REASONS, buildSupportPanelEmbed, buildSupportMenu };
