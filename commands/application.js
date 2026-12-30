'use strict';

// Application panel. Members press Apply (or run /apply), fill in their stats
// and get a private application ticket.
const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config/bot');
const vx = require('../utils/vx');
const banners = require('../utils/banners');
const { replacePanel } = require('../utils/panels');

function buildApplicationPanelEmbed() {
  const { minLevel, minWins, namePrefix } = config;
  return vx.card({
    module: 'applications', tone: 'pink', icon: 'logo',
    title: 'join vexor nation',
    sub: 'requirements can change. this panel always shows the current ones.',
    image: banners.url('application'),
    body: [
      vx.divider(),
      '',
      `${vx.e('guard2')} **${vx.sc('requirements')}**`,
      vx.rows([
        ['level', 'level', `${vx.code(`${minLevel}+`)} in Ink Game`],
        ['trophy', 'wins', `${vx.code(`${minWins}+`)} total`],
        ['id', 'name', `${vx.code(namePrefix)} at the start of your **Roblox** display name ・ e.g. ${vx.code(`${namePrefix}ToriTreat`)}`],
        ['image', 'proof', 'screenshot or video of the leaderboard'],
      ]),
      '',
      `${vx.e('guard3')} **${vx.sc('how it works')}**`,
      `> ${vx.code('1')} set your Roblox display name to ${vx.code(`${namePrefix}YourName`)}`,
      `> ${vx.code('2')} press **Apply** (or use ${vx.code('/apply')}) and fill in your Roblox @username and stats`,
      `> ${vx.code('3')} a private application channel opens for you`,
      `> ${vx.code('4')} drop your proof there (username, level and wins visible)`,
      `> ${vx.code('5')} staff checks it and gives you your roles`,
      '',
      `-# ${vx.e('warn')} no ${namePrefix} in your Roblox display name means an automatic deny. we check it on roblox.`,
      `-# ${vx.e('lock')} no proof, no entry. edited screenshots get you blacklisted.`,
    ],
  });
}

function buildPanelRow() {
  const apply = new ButtonBuilder().setCustomId('vx_apply_open_modal').setLabel('Apply').setStyle(ButtonStyle.Danger);
  const ae = vx.btnEmoji('ticket'); if (ae) apply.setEmoji(ae);
  return new ActionRowBuilder().addComponents(apply);
}

async function execute(message) {
  await replacePanel(message.channel, message.client.user.id, 'vx_apply_open_modal', {
    embeds: [buildApplicationPanelEmbed()],
    files: [banners.file('application')],
    components: [buildPanelRow()],
  });
  message.delete().catch(() => {});
}

module.exports = { name: 'application', execute, buildApplicationPanelEmbed, buildPanelRow };
