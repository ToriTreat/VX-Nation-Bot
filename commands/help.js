'use strict';

// /help: a home page plus a dropdown with one page per topic.
// Each person only sees the topics they can actually use.
const { ActionRowBuilder, StringSelectMenuBuilder } = require('discord.js');
const vx = require('../utils/vx');
const banners = require('../utils/banners');
const perms = require('../utils/perms');

// [id, label, emoji slot, short description, level, commands]
const TOPICS = [
  ['join', 'Joining & support', 'ticket', 'how to apply or get help', 'member', null],
  ['general', 'General', 'info', 'server, bot and member info', 'member', [
    ['help', 'this menu'],
    ['info', 'vexor nation at a glance'],
    ['serverinfo', 'server stats'],
    ['botinfo', 'bot status and ping'],
    ['userinfo', 'look up a member'],
    ['avatar', 'grab someone\'s avatar'],
    ['warnings', 'see your own warnings'],
    ['apply', 'apply to join the clan'],
  ]],
  ['moderation', 'Moderation', 'gavel', 'warn, mute, kick and ban', 'staff', [
    ['warn', 'official warning, gets logged'],
    ['warnings', 'anyone\'s warning record'],
    ['timeout', 'mute for x minutes'],
    ['kick', 'remove a member'],
    ['ban', 'ban a user (admin)'],
    ['unban', 'lift a ban'],
  ]],
  ['channels', 'Channel tools', 'hash', 'purge, lock and slowmode', 'staff', [
    ['purge', 'bulk delete messages'],
    ['lock', 'stop members talking here'],
    ['unlock', 'open the channel again'],
    ['slowmode', 'set a slowmode delay'],
  ]],
  ['staff', 'Staff tools', 'wrench', 'roles and talking as the bot', 'staff', [
    ['role', 'give or take a role'],
    ['say', 'post a message as the bot'],
    ['dm', 'dm a member as the bot'],
  ]],
  ['setup', 'Setup', 'settings', 'rules, panels, channels and emojis', 'admin', [
    ['config', 'see or change the bot\'s channels'],
    ['rules', 'post the clan rules'],
    ['application', 'post the application panel'],
    ['support', 'post the support ticket panel'],
    ['setup-emojis', 'upload the vn emoji set'],
  ]],
];

const config = require('../config/bot');

function joinEmbed() {
  return vx.card({
    module: 'help', icon: 'ticket',
    title: 'joining & support', sub: 'no commands needed, it\'s all buttons',
    body: [
      `${vx.e('guard2')} **${vx.sc('join the clan')}**`,
      vx.rows([
        ['level', 'level', `${vx.code(`${config.minLevel}+`)} in Ink Game`],
        ['trophy', 'wins', `${vx.code(`${config.minWins}+`)} total`],
        ['image', 'proof', 'leaderboard screenshot or clip'],
      ]),
      `> press **Apply** on the panel in the applications channel`,
      '',
      `${vx.e('headset')} **${vx.sc('need help')}**`,
      `> pick a reason on the support panel and a private channel opens`,
      `> reports, questions and staff issues all go there`,
    ],
  });
}

const visible = (member) => TOPICS.filter((t) => perms.levelOf(member) >= perms.LEVEL[t[4]]);

function homeEmbed(member) {
  const topics = visible(member);
  const rank = perms.NAME[perms.levelOf(member)].toLowerCase();
  return vx.card({
    module: 'help', icon: 'a_logo',
    title: 'vn bot v2',
    sub: 'pick a topic from the menu below',
    body: [
      vx.divider(),
      '',
      topics.map(([, label, slot, desc, , cmds]) => `${vx.e(slot)} **${vx.sc(label)}** ・ ${desc}${cmds ? ` ${vx.code(cmds.length)}` : ''}`).join('\n'),
      '',
      `-# ${vx.e('shield')} you're seeing commands for ${rank}. type / to run any of them, ! still works too.`,
    ],
  });
}

function topicEmbed(member, id) {
  const t = visible(member).find((x) => x[0] === id);
  if (!t) return homeEmbed(member);
  const [, label, slot, desc, level, cmds] = t;
  if (!cmds) return joinEmbed(member);
  return vx.card({
    module: 'help', icon: slot,
    title: label, sub: desc,
    body: [
      cmds.map(([c, d]) => `> ${vx.code(`/${c}`)} ${vx.e('arrow')} ${d}`).join('\n'),
      '',
      level !== 'member' ? `-# ${vx.e('lock')} ${level} only` : null,
    ],
  });
}

function menu(member, ownerId, current = 'home') {
  const options = [
    { value: 'home', label: 'Home', description: 'Back to the overview', default: current === 'home' },
    ...visible(member).map(([id, label, , desc]) => ({ value: id, label, description: desc, default: current === id })),
  ];
  // add emojis when the server has them
  options[0].emoji = vx.btnEmoji('logo');
  visible(member).forEach(([, , slot], i) => { options[i + 1].emoji = vx.btnEmoji(slot); });
  options.forEach((o) => { if (!o.emoji) delete o.emoji; });

  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId(`vx_help:${ownerId}`)
    .setPlaceholder('Pick a topic')
    .addOptions(options));
}

async function execute(message) {
  await message.reply({ embeds: [homeEmbed(message.member)], components: [menu(message.member, message.author.id)] });
}

// Dropdown handler. The person who opened help gets the page swapped in place;
// anyone else gets their own private copy so they can't flip someone else's menu.
async function onSelect(interaction) {
  const ownerId = interaction.customId.split(':')[1];
  const pick = interaction.values[0];
  const member = interaction.member;
  const embed = pick === 'home' ? homeEmbed(member) : topicEmbed(member, pick);
  const payload = banners.apply({ embeds: [embed], components: [menu(member, interaction.user.id, pick)] }, 'command');

  if (interaction.user.id === ownerId) {
    return interaction.update({ ...payload, attachments: [] });
  }
  return interaction.reply({ ...payload, ephemeral: true });
}

module.exports = { name: 'help', execute, onSelect, TOPICS };
