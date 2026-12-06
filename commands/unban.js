'use strict';

const ui    = require('../utils/ui');
const vx    = require('../utils/vx');
const { hasAnyStaffRole } = require('../config/roles');

// Share the pending Map with ban.js so interactionCreate.js can find entries
// regardless of whether !ban or !unban triggered the confirmation prompt.
const { setPending } = require('./ban');

async function execute(message, args) {
  if (!hasAnyStaffRole(message.member)) {
    return message.reply({ embeds: [ui.noPerm(message.client, 'Staff')] });
  }

  // Support both @mention and raw user ID
  let targetUser = message.mentions.users.first();

  if (!targetUser) {
    const rawId = (args[0] || '').replace(/[<@!>]/g, '');
    if (!rawId) {
      return message.reply({
        embeds: [ui.error('who?', 'Paste the user ID of the banned user.', '/unban user_id reason')],
      });
    }
    try {
      targetUser = await message.client.users.fetch(rawId);
    } catch {
      return message.reply({
        embeds: [ui.error('user not found', `No user with ID ${vx.code(rawId)}.`, '/unban user_id reason')],
      });
    }
  }

  const reasonArgs = args.slice(1);
  const reason = reasonArgs.join(' ') || null;

  const prompt = ui.confirmPrompt(
    message.client,
    'lift this ban?',
    vx.rows([
      ['circle', 'user', `<@${targetUser.id}> ${vx.code(targetUser.tag)}`],
      ['square', 'reason', reason || 'none given'],
    ]) + '\n-# this gets logged',
    `mod_confirm_${message.id}`,
    `mod_cancel_${message.id}`,
  );

  const sent = await message.reply(prompt);

  // Store in ban.js's shared pending Map so interactionCreate.js can resolve it
  setPending(sent.id, {
    target: targetUser,
    reason,
    moderator: message.author,
    action: 'unban',
  });
}

module.exports = { name: 'unban', execute };
