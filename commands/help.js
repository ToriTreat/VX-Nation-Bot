'use strict';

const vx = require('../utils/vx');

const SECTIONS = [
  ['guard1', 'clan', [
    ['rules', 'post the clan rules'],
    ['ticket', 'post the application panel'],
    ['info', 'vx nation at a glance'],
    ['serverinfo', 'server stats'],
    ['botinfo', 'bot status'],
  ]],
  ['guard2', 'moderation', [
    ['ban', 'ban a user'],
    ['unban', 'lift a ban'],
    ['kick', 'kick a member'],
    ['timeout', 'mute for x minutes'],
    ['warn', 'official warning'],
    ['warnings', 'see someone\'s record'],
  ]],
  ['guard3', 'staff tools', [
    ['purge', 'bulk delete messages'],
    ['lock', 'lock / unlock a channel'],
    ['slowmode', 'set slowmode'],
    ['role', 'give or take a role'],
    ['say', 'talk as the bot'],
    ['dm', 'dm a member as the bot'],
    ['userinfo', 'look up a member'],
    ['avatar', 'grab an avatar'],
  ]],
];

async function execute(message) {
  const blocks = SECTIONS.map(([icon, name, cmds]) =>
    `${vx.e(icon)} **${vx.sc(name)}**\n` + cmds.map(([c, d]) => `> \`/${c}\` ${vx.e('arrow')} ${d}`).join('\n'));

  await message.channel.send({ embeds: [vx.card({
    module: 'help', icon: 'logo',
    title: 'command list',
    sub: 'type / to use them. the old ! prefix still works.',
    body: [vx.divider(), '', blocks.join('\n\n')],
  })] }).catch(() => {});
}

module.exports = { name: 'help', execute };
