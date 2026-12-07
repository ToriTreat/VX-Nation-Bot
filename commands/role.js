'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');
const { canModerate, canManageRole } = require('../utils/perms');

async function execute(message, args) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });

  const action = args[0]?.toLowerCase();
  const target = message.mentions.members.first();
  const role = message.mentions.roles.first() || (args[2] ? message.guild.roles.cache.get(args[2]) : null);
  if (!['add', 'remove'].includes(action) || !target || !role) {
    return message.reply({ embeds: [ui.error('missing info', 'Say add or remove, then the member and the role.', '/role add user role')] });
  }
  const rc = canManageRole(message.member, role);
  if (!rc.ok) return message.reply({ embeds: [ui.error("can't manage that role", rc.why)] });
  if (target.id !== message.author.id) {
    const chk = canModerate(message.member, target);
    if (!chk.ok) return message.reply({ embeds: [ui.error("can't change their roles", chk.why)] });
  }
  const me = await message.guild.members.fetchMe();
  if (role.position >= me.roles.highest.position) {
    return message.reply({ embeds: [ui.error("can't manage that role", 'It sits above my role. Drag VX Bot higher in Server Settings > Roles.')] });
  }

  try {
    if (action === 'add') await target.roles.add(role); else await target.roles.remove(role);
    await message.reply({ embeds: [vx.card({
      module: 'staff', tone: action === 'add' ? 'green' : 'base', icon: action === 'add' ? 'yes' : 'arrow',
      title: action === 'add' ? 'role given' : 'role removed',
      body: vx.rows([
        ['member', 'member', `<@${target.id}>`],
        ['shield', 'role', `<@&${role.id}>`],
        ['staff', 'by', `<@${message.author.id}>`],
      ]),
    })] });
  } catch (err) {
    await message.reply({ embeds: [ui.error('role change failed', err.message)] });
  }
}

module.exports = { name: 'role', execute };
