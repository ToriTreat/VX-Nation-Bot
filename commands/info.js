'use strict';

const serverinfo = require('./serverinfo');

async function execute(message) {
  await message.guild.members.fetch().catch(() => {});
  await message.reply({ embeds: [serverinfo.buildServerInfoEmbed(message.guild)] });
}

module.exports = { name: 'info', execute };
