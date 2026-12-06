'use strict';

const vx = require('../utils/vx');
const startTime = Date.now();

async function execute(message) {
  const c = message.client;
  await message.reply({ embeds: [vx.card({
    module: 'info', icon: 'logo',
    title: 'vx bot v2', sub: 'built for vx nation',
    thumb: c.user.displayAvatarURL({ size: 256 }),
    body: vx.rows([
      ['online', 'status', 'online'],
      ['circle', 'up since', vx.ts(startTime)],
      ['triangle', 'ping', vx.code(`${Math.round(c.ws.ping)}ms`)],
      ['square', 'commands run', vx.code(global._vxCommandCount || 0)],
    ]),
  })] });
}

module.exports = { name: 'botinfo', execute };
