'use strict';

// Sends the welcome message for you (or someone else) so you can check it works.
const ui = require('../utils/ui');
const { sendWelcome } = require('../events/guildMemberAdd');

async function execute(message) {
  const member = message.mentions.members?.first() || message.member;
  const res = await sendWelcome(member);
  if (res.ok) return message.reply({ embeds: [ui.success('welcome sent', `Check ${res.channel}.`)] });
  return message.reply({ embeds: [ui.error("welcome didn't send", res.reason)] });
}

module.exports = { name: 'test-welcome', execute };
