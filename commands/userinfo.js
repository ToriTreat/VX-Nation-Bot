'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const config = require('../config/bot');
const { hasAnyStaffRole } = require('../config/roles');

function buildUserInfoEmbed(member) {
  const user = member.user ?? member;
  const inServer = !!member.joinedTimestamp;
  const roles = inServer
    ? member.roles.cache.filter((r) => r.id !== member.guild.id).sort((a, b) => b.position - a.position).map((r) => `<@&${r.id}>`)
    : [];
  const status = !inServer ? 'not in the server'
    : hasAnyStaffRole(member) ? `${vx.e('staff')} staff`
    : config.memberRoleId && member.roles.cache.has(config.memberRoleId) ? `${vx.e('guard1')} clan member`
    : `${vx.e('offline')} not accepted yet`;

  return vx.card({
    module: 'info', icon: 'member',
    title: user.username, sub: `id ${user.id}`,
    thumb: user.displayAvatarURL({ size: 256 }),
    body: [
      vx.rows([
        ['circle', 'vx status', status],
        ['triangle', 'account made', vx.ts(user.createdTimestamp)],
        inServer ? ['square', 'joined', vx.ts(member.joinedTimestamp)] : null,
      ]),
      roles.length ? `\n${vx.e('arrow')} **${vx.sc('roles')}**\n${roles.slice(0, 15).join(' ')}` : null,
    ],
  });
}

async function execute(message, args, client) {
  client = client || message.client;
  let id = message.mentions.users.first()?.id || (args[0] || '').replace(/[<@!>]/g, '') || message.author.id;
  try {
    const member = message.guild.members.cache.get(id) || await message.guild.members.fetch(id);
    return message.reply({ embeds: [buildUserInfoEmbed(member)] });
  } catch {
    try {
      const user = await client.users.fetch(id);
      return message.reply({ embeds: [buildUserInfoEmbed(user)] });
    } catch {
      return message.reply({ embeds: [ui.error('not found', "Couldn't find that user.")] });
    }
  }
}

module.exports = { name: 'userinfo', execute, buildUserInfoEmbed };
