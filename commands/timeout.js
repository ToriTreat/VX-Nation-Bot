'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');
const { canModerate, canManageRole } = require('../utils/perms');

function pretty(min) {
  if (min < 60) return `${min}m`;
  if (min < 1440) return `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ''}`;
  return `${Math.floor(min / 1440)}d${Math.floor((min % 1440) / 60) ? ` ${Math.floor((min % 1440) / 60)}h` : ''}`;
}

async function execute(message, args) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });

  const target = message.mentions.members.first();
  const minutes = parseInt(args[1], 10);
  if (!target || isNaN(minutes) || minutes < 1) {
    return message.reply({ embeds: [ui.error('missing info', 'Mention a member and give the length in minutes.', '/timeout user minutes reason')] });
  }
  const reason = args.slice(2).join(' ') || null;
  const ms = Math.min(minutes * 60_000, 28 * 24 * 60 * 60_000);
  const chk = canModerate(message.member, target);
  if (!chk.ok) return message.reply({ embeds: [ui.error("can't time them out", chk.why)] });
  if (!target.moderatable) return message.reply({ embeds: [ui.error("can't time them out", 'Their role is above mine.')] });

  try {
    await target.timeout(ms, reason ?? undefined);
    await message.reply({ embeds: [vx.card({
      module: 'moderation', tone: 'pink', icon: 'timeout',
      title: 'member timed out', sub: `back ${vx.ts(Date.now() + ms)}`,
      thumb: target.user.displayAvatarURL({ size: 256 }),
      body: vx.rows([
        ['member', 'user', `<@${target.id}> ${vx.code(target.user.tag)}`],
        ['timeout', 'length', vx.code(pretty(Math.round(ms / 60_000)))],
        ['staff', 'by', `<@${message.author.id}>`],
        ['note', 'reason', reason || 'none given'],
      ]),
    })] });
  } catch (err) {
    await message.reply({ embeds: [ui.error('timeout failed', err.message)] });
  }
}

module.exports = { name: 'timeout', execute };
