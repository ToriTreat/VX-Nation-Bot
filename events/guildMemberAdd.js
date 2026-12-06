const User = require('../database/models/User');
const config = require('../config/bot');
const logger = require('../utils/logger');
const { EmbedBuilder } = require('discord.js');
const banners = require('../utils/banners');

module.exports = {
  name: 'guildMemberAdd',
  async execute(member) {
    if (member.user.bot) return;

    try {
      // 1. Auto-restore role if verified in DB
      try {
        const user = await User.findOne({ discordId: member.id, verified: true });
        if (user && config.memberRoleId) {
          const role = member.guild.roles.cache.get(config.memberRoleId);
          if (role) {
            await member.roles.add(role);
            logger.info(`Auto-restored role for ${member.user.tag}`);
          }
        }
      } catch (err) {
        logger.error(`Role auto-restore check error: ${err.message}`);
      }

      // 2. Configurable Welcome Message with Ink Game embed styling
      const welcomeChannelId = config.welcomeChannelId || process.env.WELCOME_CHANNEL_ID;
      if (welcomeChannelId) {
        const channel = member.guild.channels.cache.get(welcomeChannelId);
        if (channel && channel.isTextBased()) {
          const welcomeEmbed = new EmbedBuilder()
            .setColor(0xe6145f) // Ink Game signature hot pink
            .setAuthor({
              name: 'VX NATION  •  OFFICIAL CLAN SYSTEM',
              iconURL: member.guild.iconURL({ dynamic: true }) || member.user.displayAvatarURL({ dynamic: true }),
            })
            .setTitle(`Welcome to VX Nation, ${member.user.username}!`)
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 256 }))
            .setDescription(
              `Greetings <@${member.id}>, welcome to **VX Nation** — the official Ink Game competitive clan.\n\n` +
              `> 🎮 **Game:** Roblox Ink Game\n` +
              `> 📜 **Requirements:** Level **35+** & **50+ Wins**\n` +
              `> 🎫 **Clan Tryouts / Access:** Open an application ticket in ${config.verifyChannelId ? `<#${config.verifyChannelId}>` : 'the applications channel'}\n\n` +
              `Make sure to read the clan rules and have screenshot/video proof of your leaderboard stats ready.`
            )
            .addFields(
              { name: '👥 Member Count', value: `\`${member.guild.memberCount}\` members`, inline: true },
              { name: '📅 Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true }
            )
            .setImage(banners.url('welcome'))
            .setFooter({ text: 'VX Bot v2  •  VX Nation', iconURL: member.client.user.displayAvatarURL() })
            .setTimestamp();

          await channel.send({
            content: `Welcome <@${member.id}> to **VX Nation**!`,
            embeds: [welcomeEmbed],
            files: [banners.file('welcome')],
          }).catch(err => logger.error(`Failed to send welcome message: ${err.message}`));
        }
      }
    } catch (err) {
      logger.error(`guildMemberAdd error: ${err.message}`);
    }
  },
};
