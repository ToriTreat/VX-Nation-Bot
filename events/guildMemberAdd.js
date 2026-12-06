const User = require('../database/models/User');
const config = require('../config/bot');
const logger = require('../utils/logger');
const banners = require('../utils/banners');
const vx = require('../utils/vx');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member) {
    if (member.user.bot) return;

    // Give the clan role back to people who were already accepted before
    try {
      const user = await User.findOne({ discordId: member.id, verified: true });
      if (user && config.memberRoleId) await member.roles.add(config.memberRoleId).catch(() => {});
    } catch (err) {
      logger.error(`Role restore check failed: ${err.message}`);
    }

    const channelId = config.welcomeChannelId;
    if (!channelId) return;
    const channel = member.guild.channels.cache.get(channelId);
    if (!channel?.isTextBased()) return;

    const apply = config.verifyChannelId ? `<#${config.verifyChannelId}>` : 'the applications channel';
    const rules = config.rulesChannelId ? `<#${config.rulesChannelId}>` : 'the rules';
    const player = String(member.guild.memberCount).padStart(3, '0');

    const embed = vx.card({
      image: banners.url('welcome'),
      client: member.client,
      module: 'welcome', tone: 'pink', icon: 'guard2',
      title: `player ${player} has entered`,
      sub: `welcome to vx nation, ${member.user.username}`,
      thumb: member.user.displayAvatarURL({ size: 256 }),
      body: [
        vx.divider(),
        '',
        vx.rows([
          ['circle', 'read', rules],
          ['triangle', 'apply', `${apply} ・ lvl ${config.minLevel}+ and ${config.minWins}+ wins`],
          ['square', 'proof', 'have a leaderboard screenshot or clip ready'],
        ]),
        '',
        `-# account made ${vx.ts(member.user.createdTimestamp)}`,
      ],
    });

    await channel.send({
      content: `<@${member.id}>`,
      embeds: [embed],
      files: [banners.file('welcome')],
      allowedMentions: { users: [member.id] },
    }).catch((err) => logger.error(`Welcome message failed: ${err.message}`));
  },
};
