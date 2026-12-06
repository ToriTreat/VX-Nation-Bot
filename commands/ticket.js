'use strict';

const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const config = require('../config/bot');
const { icon } = require('../utils/iconMap');

function buildApplicationPanelEmbed(client) {
  return new EmbedBuilder()
    .setColor(0xe6145f) // Ink Game signature pink
    .setAuthor({
      name: 'VX NATION  •  CLAN RECRUITMENT',
      iconURL: client.user.displayAvatarURL(),
    })
    .setTitle('VX NATION — CLAN APPLICATION & VERIFICATION')
    .setDescription(
      `Welcome to the **VX Nation** recruitment gateway!\n\n` +
      `To gain access to the rest of the server and join the official Ink Game clan roster, you must meet our minimum requirements and submit an application ticket.\n\n` +
      `### 📋 **Clan Requirements** *(Subject to change)*\n` +
      `> 🔺 **Roblox Ink Game Level:** \`Level 35+\`\n` +
      `> ⭕ **Ink Game Wins:** \`50+ Wins\`\n` +
      `> 🟩 **Proof:** Clear **screenshot or video** showing your Roblox username, level, and wins on the in-game leaderboard.\n\n` +
      `### 📝 **How to Apply**\n` +
      `1. Click the **APPLY TO VX NATION** button below.\n` +
      `2. Fill out the application form with your Roblox username, level, and wins.\n` +
      `3. Once your private ticket channel opens, **upload your proof screenshot/video** in the channel.\n` +
      `4. A clan manager or staff will review your stats and assign your roles!`
    )
    .setFooter({ text: 'VX Bot v2  •  VX Nation Application System', iconURL: client.user.displayAvatarURL() })
    .setTimestamp();
}

async function execute(message) {
  const client = message.client;
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('vx_apply_open_modal')
      .setLabel('APPLY TO VX NATION')
      .setEmoji('🎮')
      .setStyle(ButtonStyle.Success),
    new ButtonBuilder()
      .setCustomId('vx_general_support')
      .setLabel('GENERAL TICKET')
      .setEmoji('🎫')
      .setStyle(ButtonStyle.Secondary)
  );

  try {
    await message.channel.send({
      embeds: [buildApplicationPanelEmbed(client)],
      components: [row],
    });
  } catch (err) {
    message.channel.send(`Failed to send application panel: ${err.message}`).catch(() => {});
  }
}

module.exports = {
  name: 'ticket',
  execute,
  buildApplicationPanelEmbed,
};
