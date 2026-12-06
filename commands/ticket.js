'use strict';

const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config/bot');
const vx = require('../utils/vx');

function buildApplicationPanelEmbed() {
  const { minLevel, minWins } = config;
  return vx.card({
    module: 'applications', tone: 'pink', icon: 'logo',
    title: 'join vx nation',
    sub: 'requirements can change. this panel always shows the current ones.',
    body: [
      vx.divider(),
      '',
      `${vx.e('guard2')} **${vx.sc('requirements')}**`,
      vx.rows([
        ['circle', 'level', `${vx.code(`${minLevel}+`)} in Ink Game`],
        ['triangle', 'wins', `${vx.code(`${minWins}+`)} total`],
        ['square', 'proof', 'screenshot or video of the leaderboard'],
      ]),
      '',
      `${vx.e('guard3')} **${vx.sc('how it works')}**`,
      `> ${vx.code('1')} press **Apply** and fill in your stats`,
      `> ${vx.code('2')} a private ticket opens for you`,
      `> ${vx.code('3')} drop your proof there (level, wins, username visible)`,
      `> ${vx.code('4')} staff checks it and gives you your roles`,
      '',
      '-# no proof, no entry. edited screenshots get you blacklisted.',
    ],
  });
}

function buildPanelRow() {
  const apply = new ButtonBuilder().setCustomId('vx_apply_open_modal').setLabel('Apply').setStyle(ButtonStyle.Danger);
  const help = new ButtonBuilder().setCustomId('vx_general_support').setLabel('Other questions').setStyle(ButtonStyle.Secondary);
  const ae = vx.btnEmoji('ticket'); if (ae) apply.setEmoji(ae);
  const he = vx.btnEmoji('note'); if (he) help.setEmoji(he);
  return new ActionRowBuilder().addComponents(apply, help);
}

async function execute(message) {
  try {
    await message.channel.send({ embeds: [buildApplicationPanelEmbed()], components: [buildPanelRow()] });
  } catch (err) {
    message.channel.send(`Couldn't post the panel: ${err.message}`).catch(() => {});
  }
}

module.exports = { name: 'ticket', execute, buildApplicationPanelEmbed, buildPanelRow };
