'use strict';

// Support ticket panel. Separate from applications: own category, own
// channel names (support-username) and own logs.
const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const vx = require('../utils/vx');
const banners = require('../utils/banners');
const { REASONS } = require('../config/support');
const { replacePanel } = require('../utils/panels');

function buildSupportPanelEmbed() {
  return vx.card({
    module: 'support', tone: 'pink', icon: 'headset',
    title: 'vexor nation support',
    sub: 'pick what it\'s about below and a private channel opens for you',
    image: banners.url('command'),
    body: [
      vx.divider(),
      '',
      REASONS.map(([, label, desc, slot]) => vx.row(slot, label, desc)).join('\n'),
      '',
      `${vx.e('info')} **${vx.sc('before you open one')}**`,
      '> one ticket per person, staff reply as soon as they can',
      '> have screenshots or clips ready if it\'s a report',
      '',
      `-# ${vx.e('ticket')} want to join the clan? use the application panel or ${vx.code('/apply')}, not support.`,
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
  await replacePanel(message.channel, message.client.user.id, 'vx_support_reason', {
    embeds: [buildSupportPanelEmbed()],
    files: [banners.file('command')],
    components: [buildSupportMenu()],
  });
  message.delete().catch(() => {});
}

module.exports = { name: 'support', execute, buildSupportPanelEmbed, buildSupportMenu };
