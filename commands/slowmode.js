'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');

async function execute(message, args) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });
  const seconds = parseInt(args[0], 10);
  if (isNaN(seconds) || seconds < 0 || seconds > 21600) {
    return message.reply({ embeds: [ui.error('invalid time', 'Pick between 0 and 21600 seconds. 0 turns it off.', '/slowmode seconds')] });
  }
  try {
    await message.channel.setRateLimitPerUser(seconds);
    await message.reply({ embeds: [vx.card({
      module: 'staff', icon: 'timeout',
      title: seconds ? 'slowmode on' : 'slowmode off',
      body: seconds ? vx.rows([['triangle', 'delay', vx.code(`${seconds}s`)], ['circle', 'channel', `<#${message.channel.id}>`]]) : '> Members can chat freely again.',
    })] });
  } catch (err) {
    await message.reply({ embeds: [ui.error('slowmode failed', err.message)] });
  }
}

module.exports = { name: 'slowmode', execute };
