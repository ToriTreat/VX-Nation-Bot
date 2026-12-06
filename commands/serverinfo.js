'use strict';

const vx = require('../utils/vx');
const config = require('../config/bot');

function buildServerInfoEmbed(guild) {
  const bots = guild.members.cache.filter((m) => m.user.bot).size;
  const clan = config.memberRoleId ? guild.roles.cache.get(config.memberRoleId)?.members.size : null;
  return vx.card({
    module: 'info', icon: 'logo',
    title: guild.name, sub: `created ${vx.ts(guild.createdTimestamp)}`,
    thumb: guild.iconURL({ size: 256 }),
    body: [
      vx.rows([
        ['crown', 'owner', `<@${guild.ownerId}>`],
        ['member', 'members', vx.code(guild.memberCount - bots)],
        clan != null ? ['guard1', 'clan members', vx.code(clan)] : null,
        ['circle', 'channels', vx.code(guild.channels.cache.size)],
        ['triangle', 'roles', vx.code(guild.roles.cache.size - 1)],
        ['square', 'boosts', vx.code(`${guild.premiumSubscriptionCount || 0} ・ tier ${guild.premiumTier}`)],
      ]),
    ],
  });
}

async function execute(message) {
  await message.guild.members.fetch().catch(() => {});
  await message.reply({ embeds: [buildServerInfoEmbed(message.guild)] });
}

module.exports = { name: 'serverinfo', execute, buildServerInfoEmbed };
