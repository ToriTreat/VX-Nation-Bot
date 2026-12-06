'use strict';

const config = require('../config/bot');
const logger = require('../utils/logger');
const banners = require('../utils/banners');

// Active clean command set for VX Bot v2
const COMMANDS = new Set([
  'help', 'rules', 'ticket', 'info', 'botinfo', 'serverinfo', 'userinfo', 'avatar',
  'ban', 'unban', 'kick', 'timeout', 'warn', 'warnings',
  'purge', 'lock', 'unlock', 'slowmode', 'say', 'role', 'dm', 'support', 'setup-emojis'
]);

module.exports = {
  name: 'messageCreate',
  async execute(message) {
    if (message.author.bot || !message.guild) return;

    const prefix = config.prefix || '!';
    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/\s+/);
    const commandName = args.shift().toLowerCase();

    if (!COMMANDS.has(commandName)) return;

    try {
      const command = require(`../commands/${commandName}.js`);
      if (command && typeof command.execute === 'function') {
        banners.wrapMessage(message, commandName);
        await command.execute(message, args, message.client);
      }
    } catch (err) {
      logger.error(`Error executing ${commandName}: ${err.stack || err.message}`);
      message.channel.send({ embeds: [require('../utils/vx').fail('something broke', err.message)] }).catch(() => {});
    }
  },
};
