'use strict';

const mongoose = require('mongoose');
const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');
const { canModerate, canManageRole } = require('../utils/perms');
const Log = require('../database/models/Log');

async function execute(message, args) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });

  const target = message.mentions.users.first();
  const reason = args.slice(1).join(' ') || null;
  if (!target || !reason) return message.reply({ embeds: [ui.error('missing info', 'Mention a member and say why.', '/warn user reason')] });
  const tm = await message.guild.members.fetch(target.id).catch(() => null);
  const chk = canModerate(message.member, tm);
  if (!chk.ok) return message.reply({ embeds: [ui.error("can't warn them", chk.why)] });
  if (mongoose.connection.readyState !== 1) return message.reply({ embeds: [ui.error('database offline', "Warnings can't be saved right now.")] });

  try {
    await Log.create({
      action: 'warn', userId: target.id, moderatorId: message.author.id, reason,
      details: { userTag: target.tag }, guildId: message.guild.id,
    });
    const total = await Log.countDocuments({ action: 'warn', userId: target.id });
    await message.reply({ embeds: [vx.card({
      module: 'moderation', tone: 'amber', icon: 'warn',
      title: 'warning issued', sub: `warning #${total} for this member`,
      thumb: target.displayAvatarURL({ size: 256 }),
      body: vx.rows([
        ['member', 'user', `<@${target.id}> ${vx.code(target.tag)}`],
        ['staff', 'by', `<@${message.author.id}>`],
        ['note', 'reason', reason],
      ]),
    })] });
    target.send({ embeds: [vx.card({
      module: 'moderation', tone: 'amber', icon: 'warn',
      title: 'you got a warning in vextor nation',
      body: [vx.rows([['note', 'reason', reason], ['warn', 'total', vx.code(total)]]), '', '-# keep it clean. more warnings can mean a timeout or removal.'],
      banner: false,
    })] }).catch(() => {});
  } catch (err) {
    await message.reply({ embeds: [ui.error('warn failed', err.message)] });
  }
}

module.exports = { name: 'warn', execute };
