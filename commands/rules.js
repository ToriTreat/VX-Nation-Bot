'use strict';

const vx = require('../utils/vx');
const { hasAnyAdminRole } = require('../config/roles');
const banners = require('../utils/banners');

// Edit these to match your clan's rules.
const RULES = [
  ['Respect every member', 'No harassment, slurs, or targeting people in or out of game.'],
  ['Keep matches clean', 'Win or lose, no toxicity. Trash talk stays friendly.'],
  ['No cheating or exploits', 'Exploiting in Ink Game gets you removed from the clan.'],
  ['Represent VN properly', 'Your tag reflects the whole clan. Act like it.'],
  ['No advertising', 'No other clans, servers or links without staff approval.'],
  ['Listen to staff', 'Staff decisions are final. Disagree in a ticket, not in chat.'],
];

// Rules for grinding matches together.
const GRINDING = [
  'Kill randoms and guards',
  'Equip doc or UI',
  'Vote for tug and sac if possible',
  'Vote for rebel ( X )',
  'Do not AFK in intermissions, for fast matches',
  'If one of us dies in rebel and the door still gets opened, the one who opened it gets a warning or blacklist',
];

const SHAPES = ['circle', 'triangle', 'square'];

// Clan rules and grinding rules in one embed, under the rules banner.
function buildRules() {
  const list = RULES.map(([t, d], i) =>
    `${vx.e(SHAPES[i % 3])} **${vx.code(String(i + 1).padStart(2, '0'))} ${t}**\n> ${d}`).join('\n\n');
  const grind = GRINDING.map((r, i) =>
    `${vx.e(SHAPES[i % 3])} **${vx.code(String(i + 1).padStart(2, '0'))}** ${r}`).join('\n');

  return vx.card({
    module: 'rules', tone: 'pink', icon: 'book',
    title: 'clan rules',
    sub: 'read them once. breaking them means a warn, timeout or removal.',
    body: [
      vx.divider(), '', list, '',
      `${vx.e('gamepad')} **${vx.sc('rules for grinding')}**`,
      '-# follow these in every grind match',
      '', grind,
    ],
    image: banners.url('rules'),
  });
}

// Running it again replaces the rules the bot posted before in this channel
// (the old one gets deleted), so the channel never has two copies.
async function removeOld(channel, botId) {
  const recent = await channel.messages.fetch({ limit: 50 }).catch(() => null);
  if (!recent) return 0;
  const old = recent.filter((m) => m.author.id === botId
    && m.embeds.some((em) => /ʀᴜʟᴇꜱ/.test(em.author?.name || '')));
  for (const m of old.values()) await m.delete().catch(() => {});
  return old.size;
}

async function execute(message) {
  if (!hasAnyAdminRole(message.member)) return message.reply({ embeds: [vx.noPerm('Admin')] });
  await removeOld(message.channel, message.client.user.id);
  await message.channel.send({ embeds: [buildRules()], files: [banners.file('rules')] });
  message.delete().catch(() => {});
}

module.exports = { name: 'rules', execute, buildRules, removeOld, RULES, GRINDING };
