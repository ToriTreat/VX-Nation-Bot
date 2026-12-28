'use strict';

const ui = require('../utils/ui');
const vx = require('../utils/vx');
const { hasAnyAdminRole } = require('../config/roles');
const { canModerate, canManageRole } = require('../utils/perms');

const pending = new Map();

function setPending(msgId, data) {
  pending.set(msgId, data);
  setTimeout(() => pending.delete(msgId), 60_000);
}
function getPending(msgId) { return pending.get(msgId) ?? null; }
function clearPending(msgId) { pending.delete(msgId); }

function buildBanResultEmbed(target, moderator, reason, action = 'ban') {
  const banned = action === 'ban';
  return vx.card({
    module: 'moderation',
    tone: banned ? 'pink' : 'green',
    icon: banned ? 'ban' : 'yes',
    title: banned ? 'member banned' : 'ban lifted',
    sub: banned ? 'removed from vextor nation' : 'they can rejoin vextor nation',
    thumb: target.displayAvatarURL?.({ size: 256 }),
    body: vx.rows([
      ['member', 'user', `<@${target.id}> ${vx.code(target.id)}`],
      ['staff', 'by', `<@${moderator.id}>`],
      ['note', 'reason', reason || 'none given'],
    ]),
  });
}

async function execute(message, args) {
  if (!hasAnyAdminRole(message.member)) {
    return message.reply({ embeds: [ui.noPerm(message.client, 'Admin')] });
  }

  // Support both @mention and raw user ID
  let target = message.mentions.users.first();

  if (!target) {
    const rawId = args[0]?.replace(/[<@!>]/g, '');
    if (rawId && /^\d{17,20}$/.test(rawId)) {
      try {
        target = await message.client.users.fetch(rawId);
      } catch {
        return message.reply({ embeds: [ui.error('user not found', `No user with ID ${vx.code(rawId)}.`, '/ban user reason')] });
      }
    }
  }

  if (!target) {
    return message.reply({ embeds: [ui.error('who?', 'Mention someone or paste their user ID.', '/ban user reason')] });
  }

  const tm = await message.guild.members.fetch(target.id).catch(() => null);
  const chk = canModerate(message.member, tm || null);
  if (target.id === message.author.id) return message.reply({ embeds: [ui.error("can't ban them", "You can't ban yourself.")] });
  if (!chk.ok) return message.reply({ embeds: [ui.error("can't ban them", chk.why)] });
  if (tm && !tm.bannable) return message.reply({ embeds: [ui.error("can't ban them", 'Their role is above mine. Drag VN Bot higher in Server Settings > Roles.')] });

  const reasonArgs = message.mentions.users.first() ? args.slice(1) : args.slice(1);
  const reason = reasonArgs.join(' ') || null;

  const prompt = ui.confirmPrompt(
    message.client,
    'ban this user?',
    vx.rows([
      ['member', 'user', `<@${target.id}> ${vx.code(target.tag)}`],
      ['note', 'reason', reason || 'none given'],
    ]) + '\n-# this gets logged',
    `mod_confirm_${message.id}`,
    `mod_cancel_${message.id}`,
  );

  const sent = await message.reply(prompt);

  setPending(sent.id, {
    target,
    reason,
    moderator: message.author,
    action: 'ban',
  });
}

module.exports = { name: 'ban', execute, buildBanResultEmbed, getPending, clearPending, setPending };
