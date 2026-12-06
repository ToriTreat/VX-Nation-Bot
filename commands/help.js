'use strict';

const { EmbedBuilder } = require('discord.js');
const config = require('../config/bot');

async function execute(message) {
  const embed = new EmbedBuilder()
    .setColor(0xe6145f)
    .setAuthor({ name: 'VX NATION  •  COMMAND CENTER', iconURL: message.client.user.displayAvatarURL() })
    .setTitle('VX Bot v2 — Clan Command Hub')
    .setDescription(
      `Welcome to **VX Nation**! Below is the full directory of active commands for members and clan staff.\n` +
      `Type \`/\` to see every command. The old \`${config.prefix}\` prefix still works too.`
    )
    .addFields(
      {
        name: '🎮 Clan & Recruitment',
        value: 
          '`/rules` — Post the VX Nation rules\n' +
          '`/ticket` — Post the Clan Recruitment & Application panel\n' +
          '`/info` — View VX Nation clan information and links\n' +
          '`/botinfo` — Check bot system status and uptime\n' +
          '`/serverinfo` — Show server overview and clan stats',
      },
      {
        name: '🛡️ Moderation & Management',
        value:
          '`/ban [@user] [reason]` — Ban a user from the clan server\n' +
          '`/unban [userId]` — Revoke a user ban\n' +
          '`/kick [@user] [reason]` — Kick a member\n' +
          '`/timeout [@user] [duration]` — Put a member in timeout\n' +
          '`/warn [@user] [reason]` — Issue an official clan warning\n' +
          '`/warnings [@user]` — View moderation history',
      },
      {
        name: '💬 Server Tools',
        value:
          '`/purge [count]` — Bulk clear messages\n' +
          '`/lock` / `/unlock` — Channel lockdown\n' +
          '`/slowmode [seconds]` — Set channel slowmode\n' +
          '`/userinfo [@user]` — Inspect member Discord profile\n' +
          '`/avatar [@user]` — Grab high-res user avatar\n' +
          '`/say [message]` — Send an announcement as VX Bot\n' +
          '`/role add|remove [@user] [@role]` — Manage roles\n' +
          '`/dm [@user] [message]` — DM a member as VX Bot',
      }
    )
    .setFooter({ text: 'VX Bot v2  •  Official Ink Game Clan System', iconURL: message.client.user.displayAvatarURL() })
    .setTimestamp();

  await message.channel.send({ embeds: [embed] }).catch(() => {});
}

module.exports = {
  name: 'help',
  execute,
};
