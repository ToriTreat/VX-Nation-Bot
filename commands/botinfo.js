'use strict';

const vx = require('../utils/vx');
const startTime = Date.now();

async function execute(message) {
  const c = message.client;
  await message.reply({ embeds: [vx.card({
    module: 'info', icon: 'a_logo',
    title: 'vn bot v2', sub: 'built for vextor nation',
    thumb: c.user.displayAvatarURL({ size: 256 }),
    body: vx.rows([
      ['online', 'status', 'online'],
      ['timeout', 'up since', vx.ts(startTime)],
      ['stats', 'ping', vx.code(`${Math.round(c.ws.ping)}ms`)],
      ['wrench', 'commands run', vx.code(global._vxCommandCount || 0)],
    ]),
  })] });
}

module.exports = { name: 'botinfo', execute };
