'use strict';

const mongoose = require('mongoose');
const ui = require('../utils/ui');
const vx = require('../utils/vx');
const Log = require('../database/models/Log');
const { hasAnyStaffRole } = require('../config/roles');

async function execute(message) {
  const target = message.mentions.users.first() || message.author;
  if (target.id !== message.author.id && !hasAnyStaffRole(message.member)) {
    return message.reply({ embeds: [ui.error('staff only', 'You can only check your own warnings. Run it without a user.')] });
  }
  if (mongoose.connection.readyState !== 1) return message.reply({ embeds: [ui.error('database offline', "Warnings can't be loaded right now.")] });

  try {
    const total = await Log.countDocuments({ action: 'warn', userId: target.id });
    const warns = await Log.find({ action: 'warn', userId: target.id }).sort({ createdAt: -1 }).limit(10).lean();

    const body = warns.length
      ? warns.map((w, i) => `**${vx.code(`#${total - i}`)}** ${w.reason || 'no reason'}\n-# by <@${w.moderatorId}> ・ ${vx.ts(w.createdAt)}`).join('\n')
      : `${vx.e('yes')} Clean record. No warnings.`;

    await message.reply({ embeds: [vx.card({
      module: 'moderation', icon: 'gavel',
      title: `warnings ・ ${target.username}`,
      sub: total > 10 ? `showing the latest 10 of ${total}` : `${total} total`,
      thumb: target.displayAvatarURL({ size: 256 }),
      body,
    })] });
  } catch (err) {
    await message.reply({ embeds: [ui.error("couldn't load warnings", err.message)] });
  }
}

module.exports = { name: 'warnings', execute };
