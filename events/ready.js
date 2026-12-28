const logger = require('../utils/logger');
const vx = require('../utils/vx');

module.exports = {
  name: 'ready',
  once: true,
  async execute(client) {
    logger.info(`VN Bot v2 is online as ${client.user.tag}`);
    vx.bind(client);

    client.user.setPresence({
      activities: [{ name: 'Vextor Nation ・ Ink Game', type: 0 }],
      status: 'dnd',
    });

    for (const [, guild] of client.guilds.cache) {
      await guild.emojis.fetch().catch(() => {});
    }

    const slash = require('../slash/handler');
    for (const [, guild] of client.guilds.cache) await slash.register(guild);
  },
};
