'use strict';

const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const vx = require('../utils/vx');

function buildAvatarButtons(target) {
  return new ActionRowBuilder().addComponents(
    ...[128, 256, 1024, 4096].map((size) =>
      new ButtonBuilder().setLabel(`${size}px`).setStyle(ButtonStyle.Link).setURL(target.displayAvatarURL({ extension: 'png', size }))),
  );
}

async function execute(message) {
  const target = message.mentions.users.first() ?? message.author;
  await message.reply({
    embeds: [vx.card({
      module: 'info', icon: 'member',
      title: target.username, sub: `id ${target.id}`,
      image: target.displayAvatarURL({ extension: 'png', size: 1024 }),
    })],
    components: [buildAvatarButtons(target)],
  });
}

module.exports = { name: 'avatar', execute, buildAvatarButtons };
