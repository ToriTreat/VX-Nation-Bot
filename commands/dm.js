'use strict';

const ui = require('../utils/ui');
const { hasAnyStaffRole } = require('../config/roles');

async function execute(message, args) {
  if (!hasAnyStaffRole(message.member)) return message.reply({ embeds: [ui.noPerm('Staff')] });
  const target = message.mentions.users.first();
  const text = args.slice(1).join(' ');
  if (!target || !text) return message.reply({ embeds: [ui.error('missing info', 'Mention a member and write the message.', '/dm user message')] });
  await message.delete().catch(() => {});
  const sent = await target.send(text).then(() => true).catch(() => false);
  if (message.isInteraction) {
    await message.reply({ embeds: [sent ? ui.success('sent', `Message delivered to <@${target.id}>.`) : ui.error("couldn't dm them", 'They have DMs closed.')] });
  }
}

module.exports = { name: 'dm', execute };
