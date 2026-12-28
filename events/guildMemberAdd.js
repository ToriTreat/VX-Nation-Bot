'use strict';

const { PermissionFlagsBits: P } = require('discord.js');
const mongoose = require('mongoose');
const User = require('../database/models/User');
const config = require('../config/bot');
const logger = require('../utils/logger');
const banners = require('../utils/banners');
const settings = require('../utils/settings');
const vx = require('../utils/vx');

const NEEDED = [
  [P.ViewChannel, 'View Channel'],
  [P.SendMessages, 'Send Messages'],
  [P.EmbedLinks, 'Embed Links'],
  [P.AttachFiles, 'Attach Files'],
];

function buildWelcome(member, { rulesId, applyId }) {
  const rules = rulesId ? `<#${rulesId}>` : 'the rules channel';
  const apply = applyId ? `<#${applyId}>` : 'the applications channel';
  // Random Ink Game player number, 001 to 456
  const player = String(Math.floor(Math.random() * 456) + 1).padStart(3, '0');

  return vx.card({
    client: member.client,
    image: banners.url('welcome'),
    module: 'welcome', tone: 'pink', icon: 'sparkle',
    title: `welcome player ${player}`,
    sub: `welcome to vextor nation, ${member.user.username}`,
    thumb: member.user.displayAvatarURL({ size: 256 }),
    body: [
      vx.divider(),
      '',
      vx.rows([
        ['book', 'read', rules],
        ['ticket', 'apply', `${apply} ・ lvl ${config.minLevel}+ and ${config.minWins}+ wins`],
        ['image', 'proof', 'have a leaderboard screenshot or clip ready'],
      ]),
      '',
      `-# ${vx.e('calendar')} account made ${vx.ts(member.user.createdTimestamp)}`,
    ],
  });
}

// Bots (Ticket Tool, music bots...) get their own short card: no apply steps.
function buildBotWelcome(member) {
  return vx.card({
    client: member.client,
    image: banners.url('welcome'),
    module: 'welcome', tone: 'base', icon: 'gamepad',
    title: 'bot added',
    sub: `${member.user.username} just joined vextor nation`,
    thumb: member.user.displayAvatarURL({ size: 256 }),
    body: [
      vx.rows([
        ['id', 'bot', `<@${member.id}>`],
        ['users', 'members now', vx.code(member.guild.memberCount)],
      ]),
      '',
      `-# ${vx.e('calendar')} created ${vx.ts(member.user.createdTimestamp)}`,
    ],
  });
}

// Sends the welcome card. Returns { ok, reason } so the log says exactly
// what's wrong instead of failing silently.
async function sendWelcome(member) {
  const channelId = await settings.get(member.guild.id, 'welcome-channel');
  if (!channelId) return { ok: false, reason: 'No welcome channel set. Run `/config welcome-channel #channel` or set WELCOME_CHANNEL_ID.' };

  const channel = member.guild.channels.cache.get(channelId)
    || await member.guild.channels.fetch(channelId).catch(() => null);
  if (!channel) return { ok: false, reason: `Channel \`${channelId}\` doesn't exist in this server. Copy the ID again (right-click the channel > Copy Channel ID).` };
  if (!channel.isTextBased()) return { ok: false, reason: `${channel} isn't a text channel.` };

  const me = member.guild.members.me || await member.guild.members.fetchMe().catch(() => null);
  const perms = me && channel.permissionsFor(me);
  const missing = NEEDED.filter(([bit]) => !perms?.has(bit)).map(([, name]) => name);
  if (missing.length) return { ok: false, reason: `I'm missing **${missing.join(', ')}** in ${channel}. Give the VN Bot role those permissions there.` };

  const [rulesId, applyId] = await Promise.all([
    settings.get(member.guild.id, 'rules-channel'),
    settings.get(member.guild.id, 'applications-channel'),
  ]);

  try {
    await channel.send({
      content: member.user.bot ? undefined : `<@${member.id}>`,
      embeds: [member.user.bot ? buildBotWelcome(member) : buildWelcome(member, { rulesId, applyId })],
      files: [banners.file('welcome')],
      allowedMentions: { users: member.user.bot ? [] : [member.id] },
    });
    return { ok: true, channel };
  } catch (err) {
    return { ok: false, reason: `Discord refused the message: ${err.message}` };
  }
}

module.exports = {
  name: 'guildMemberAdd',
  buildWelcome,
  buildBotWelcome,
  sendWelcome,
  async execute(member) {
    // Give the clan role back to people who were already accepted before
    if (!member.user.bot && config.memberRoleId && mongoose.connection.readyState === 1) {
      const user = await User.findOne({ discordId: member.id, verified: true }).catch(() => null);
      if (user) await member.roles.add(config.memberRoleId).catch(() => {});
    }

    const res = await sendWelcome(member).catch((err) => ({ ok: false, reason: err.message }));
    if (!res.ok) logger.warn(`Welcome for ${member.user.tag} not sent: ${res.reason}`);
  },
};
