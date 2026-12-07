'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');

async function execute(message) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });
  try {
    await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: null });
    await message.reply({ embeds: [vx.card({
      module: 'staff', tone: 'green', icon: 'unlock',
      title: 'channel unlocked', sub: `unlocked by ${message.author.username}`,
      body: '> Chat is open again.',
    })] });
  } catch (err) {
    await message.reply({ embeds: [ui.error('unlock failed', err.message)] });
  }
}

module.exports = { name: 'unlock', execute };
