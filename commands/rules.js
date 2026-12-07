'use strict';

const vx = require('../utils/vx');
const { hasAnyAdminRole } = require('../config/roles');

// Edit these to match your clan's rules.
const RULES = [
  ['Respect every member', 'No harassment, slurs, or targeting people in or out of game.'],
  ['Keep matches clean', 'Win or lose, no toxicity. Trash talk stays friendly.'],
  ['No cheating or exploits', 'Exploiting in Ink Game gets you removed from the clan.'],
  ['Represent VX properly', 'Your tag reflects the whole clan. Act like it.'],
  ['No advertising', 'No other clans, servers or links without staff approval.'],
  ['Listen to staff', 'Staff decisions are final. Disagree in a ticket, not in chat.'],
];

const SHAPES = ['circle', 'triangle', 'square'];

async function execute(message) {
  if (!hasAnyAdminRole(message.member)) return message.reply({ embeds: [vx.noPerm('Admin')] });
  const list = RULES.map(([t, d], i) =>
    `${vx.e(SHAPES[i % 3])} **${vx.code(String(i + 1).padStart(2, '0'))} ${t}**\n> ${d}`).join('\n\n');

  await message.channel.send({ embeds: [vx.card({
    module: 'rules', tone: 'pink', icon: 'book',
    title: 'clan rules',
    sub: 'read them once. breaking them means a warn, timeout or removal.',
    body: [vx.divider(), '', list],
  })] });
  message.delete().catch(() => {});
}

module.exports = { name: 'rules', execute, RULES };
