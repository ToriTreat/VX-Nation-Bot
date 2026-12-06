'use strict';

const { EmbedBuilder } = require('discord.js');
const { hasAnyStaffRole } = require('../config/roles');

// Edit these to match your clan's rules.
const RULES = [
  ['Respect every member', 'No harassment, slurs, or targeting people in or out of game.'],
  ['No toxicity in matches', 'Win or lose, keep it clean. Trash talk stays friendly.'],
  ['No cheating or exploits', 'Exploiting in Ink Game gets you removed from the clan.'],
  ['Represent VX properly', 'Your tag reflects the whole clan. Act like it.'],
  ['No advertising', 'No other clans, servers, or links without staff approval.'],
  ['Listen to staff', 'Staff decisions are final. Disagree respectfully in a ticket.'],
];

async function execute(message) {
  if (!hasAnyStaffRole(message.member)) return;
  const embed = new EmbedBuilder()
    .setColor(0xe6145f)
    .setAuthor({ name: 'VX NATION  •  CLAN RULES', iconURL: message.client.user.displayAvatarURL() })
    .setDescription(
      RULES.map(([t, d], i) => `**${i + 1}. ${t}**\n> ${d}`).join('\n\n') +
      '\n\nBreaking these can lead to a warning, timeout, or removal from VX Nation.'
    )
    .setFooter({ text: 'VX Bot v2  •  VX Nation', iconURL: message.client.user.displayAvatarURL() });
  await message.channel.send({ embeds: [embed] });
  message.delete().catch(() => {});
}

module.exports = { name: 'rules', execute, RULES };
