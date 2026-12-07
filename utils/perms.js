'use strict';

// Who can run what. Checked once for every command (slash and !prefix) before
// the command runs, so nothing slips through even if a command forgets to check.
const { PermissionFlagsBits: P } = require('discord.js');
const { hasAnyStaffRole, hasAnyAdminRole, isOwner } = require('../config/roles');

const LEVEL = { member: 0, staff: 1, admin: 2, owner: 3 };
const NAME = ['Member', 'Staff', 'Admin', 'Owner'];

// level = who may run it. hide = the Discord permission that shows the slash
// command in the / menu (people without it don't even see the command).
const COMMANDS = {
  help:          { level: 'member' },
  info:          { level: 'member' },
  botinfo:       { level: 'member' },
  serverinfo:    { level: 'member' },
  userinfo:      { level: 'member' },
  avatar:        { level: 'member' },
  warnings:      { level: 'member' }, // members only see their own

  warn:          { level: 'staff', hide: P.ModerateMembers },
  timeout:       { level: 'staff', hide: P.ModerateMembers },
  kick:          { level: 'staff', hide: P.KickMembers },
  unban:         { level: 'staff', hide: P.BanMembers },
  purge:         { level: 'staff', hide: P.ManageMessages },
  lock:          { level: 'staff', hide: P.ManageMessages },
  unlock:        { level: 'staff', hide: P.ManageMessages },
  slowmode:      { level: 'staff', hide: P.ManageMessages },
  say:           { level: 'staff', hide: P.ManageMessages },
  dm:            { level: 'staff', hide: P.ManageMessages },
  role:          { level: 'staff', hide: P.ManageRoles },

  ban:           { level: 'admin', hide: P.BanMembers },
  rules:         { level: 'admin', hide: P.ManageGuild },
  ticket:        { level: 'admin', hide: P.ManageGuild },
  support:       { level: 'admin', hide: P.ManageGuild },
  config:        { level: 'admin', hide: P.ManageGuild },
  'test-welcome':{ level: 'admin', hide: P.ManageGuild },
  'setup-emojis':{ level: 'admin', hide: P.ManageGuild },
};

function levelOf(member) {
  if (!member) return LEVEL.member;
  if (isOwner(member)) return LEVEL.owner;
  if (hasAnyAdminRole(member)) return LEVEL.admin;
  if (hasAnyStaffRole(member)) return LEVEL.staff;
  return LEVEL.member;
}

function required(command) {
  return LEVEL[COMMANDS[command]?.level ?? 'admin']; // unknown commands are admin only
}

function canRun(member, command) {
  return levelOf(member) >= required(command);
}

function needName(command) {
  return NAME[required(command)];
}

// Can `actor` moderate `target`? Stops staff from acting on people at or above
// their own role, on the owner, or on themselves.
function canModerate(actor, target) {
  if (!actor || !target) return { ok: true };
  if (actor.id === target.id) return { ok: false, why: "You can't do that to yourself." };
  if (target.id === target.guild?.ownerId) return { ok: false, why: "That's the server owner." };
  if (isOwner(actor)) return { ok: true };
  if (target.roles?.highest && actor.roles?.highest
      && target.roles.highest.position >= actor.roles.highest.position) {
    return { ok: false, why: 'Their highest role is the same as or above yours.' };
  }
  return { ok: true };
}

// Can `actor` hand out / take away `role`?
function canManageRole(actor, role) {
  if (isOwner(actor)) return { ok: true };
  if (role.managed) return { ok: false, why: 'That role belongs to a bot or integration.' };
  if (role.position >= actor.roles.highest.position) return { ok: false, why: 'That role is the same as or above your highest role.' };
  if (role.permissions.has(P.Administrator) && !hasAnyAdminRole(actor)) return { ok: false, why: 'Only admins can give roles with Administrator.' };
  return { ok: true };
}

module.exports = { LEVEL, NAME, COMMANDS, levelOf, required, canRun, needName, canModerate, canManageRole };
