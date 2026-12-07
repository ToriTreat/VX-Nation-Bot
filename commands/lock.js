'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');

async function execute(message) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });
  try {
    await message.channel.permissionOverwrites.edit(message.guild.roles.everyone, { SendMessages: false });
    await message.reply({ embeds: [vx.card({
      module: 'staff', tone: 'pink', icon: 'a_lock',
      title: 'channel locked', sub: `locked by ${message.author.username}`,
      body: '> Only staff can talk here until it gets unlocked.',
    })] });
  } catch (err) {
    await message.reply({ embeds: [ui.error('lock failed', err.message)] });
  }
}

module.exports = { name: 'lock', execute };
