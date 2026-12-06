const logger = require('../utils/logger');
const emojiInit = require('../utils/externalEmojis').init;
const customEmojis = require('../utils/customEmojis');
const emojis = require('../utils/emojis');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    logger.info(`VX Bot v2 is ONLINE (VX Nation) as ${client.user.tag}`);

    client.user.setPresence({
      activities: [{ name: 'VX Nation • Ink Game', type: 0 }],
      status: 'dnd',
    });

    try {
      for (const [, guild] of client.guilds.cache) {
        try { await guild.emojis.fetch(); } catch (_) {}
      }
      customEmojis.reResolve();
      emojis.reResolve();
    } catch (err) {
      logger.warn(`Custom emoji reResolve failed: ${err.message}`);
    }

    await emojiInit();

    const slash = require('../slash/handler');
    for (const [, guild] of client.guilds.cache) await slash.register(guild);
  },
};
