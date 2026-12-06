'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');

async function execute(message, args) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });

  const target = message.mentions.members.first();
  const reason = args.slice(1).join(' ') || null;
  if (!target) return message.reply({ embeds: [ui.error('who?', 'Mention the member to kick.', '/kick user reason')] });
  if (!target.kickable) return message.reply({ embeds: [ui.error("can't kick them", 'Their role is above mine, or they own the server.')] });

  try {
    await target.kick(reason ?? undefined);
    await message.reply({ embeds: [vx.card({
      module: 'moderation', tone: 'pink', icon: 'ban',
      title: 'member kicked', sub: 'they can come back with a new invite',
      thumb: target.user.displayAvatarURL({ size: 256 }),
      body: vx.rows([
        ['circle', 'user', `<@${target.id}> ${vx.code(target.user.tag)}`],
        ['triangle', 'by', `<@${message.author.id}>`],
        ['square', 'reason', reason || 'none given'],
      ]),
    })] });
  } catch (err) {
    await message.reply({ embeds: [ui.error('kick failed', err.message)] });
  }
}

module.exports = { name: 'kick', execute };
