require('dotenv').config();
const { z } = require('zod');

const envSchema = z.object({
  DISCORD_TOKEN: z.string().min(1),
  DISCORD_CLIENT_ID: z.string().min(1),
  DISCORD_CLIENT_SECRET: z.string().optional().default(''),
  DISCORD_REDIRECT_URI: z.string().optional().default(''),
  MONGO_URI: z.string().optional().default(''),
  OWNER_ID: z.string().optional().default(''),
  SUPPORT_ROLE_ID: z.string().optional().default(''),
  MEMBER_ROLE_ID: z.string().optional().default(''),
  FOUNDER_ROLE_ID: z.string().optional().default(''),
  DEVELOPER_ROLE_ID: z.string().optional().default(''),
  HEAD_MANAGER_ROLE_ID: z.string().optional().default(''),
  LEAD_ADMIN_ROLE_ID: z.string().optional().default(''),
  EXECUTIVE_ADMIN_ROLE_ID: z.string().optional().default(''),
  HEAD_SUPPORT_ROLE_ID: z.string().optional().default(''),
  CONTENT_CREATOR_ROLE_ID: z.string().optional().default(''),
  HITTER_1_ROLE_ID: z.string().optional().default(''),
  HITTER_2_ROLE_ID: z.string().optional().default(''),
  HITTER_3_ROLE_ID: z.string().optional().default(''),
  BOT_ROLE_ID: z.string().optional().default(''),
  BOOSTER_ROLE_ID: z.string().optional().default(''),
  VERIFY_CHANNEL_ID: z.string().optional().default(''),
  WELCOME_CHANNEL_ID: z.string().optional().default(''),
  RULES_CHANNEL_ID: z.string().optional().default(''),
  TICKET_CATEGORY_ID: z.string().optional().default(''),
  APPLICATION_ROLE_ID: z.string().optional().default(''),
  SUPPORT_CHANNEL_ID: z.string().optional().default(''),
  GUILD_ID: z.string().optional().default(''),
  APPLICATION_CATEGORY_ID: z.string().optional().default(''),
  SUPPORT_CATEGORY_ID: z.string().optional().default(''),
  APPLICATION_LOG_CHANNEL_ID: z.string().optional().default(''),
  TRANSCRIPT_CHANNEL_ID: z.string().optional().default(''),
  MIN_LEVEL: z.string().optional().default('35'),
  MIN_WINS: z.string().optional().default('50'),
  NAME_PREFIX: z.string().optional().default('VN_'),
  PORT: z.string().optional().default('3000'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:', parsed.error.format());
  process.exit(1);
}

// Hosting panels often keep comments or spaces pasted after an ID
// (e.g. "123456789012345678   # #welcome"). Keep only the ID itself.
for (const key of Object.keys(parsed.data)) {
  if (key.endsWith('_ID') && key !== 'DISCORD_CLIENT_ID') {
    parsed.data[key] = (String(parsed.data[key]).match(/\d{17,20}/) || [''])[0];
  }
}
parsed.data.DISCORD_CLIENT_ID = (String(parsed.data.DISCORD_CLIENT_ID).match(/\d{17,20}/) || [parsed.data.DISCORD_CLIENT_ID.trim()])[0];
parsed.data.DISCORD_TOKEN = parsed.data.DISCORD_TOKEN.trim().split(/\s+/)[0];

const config = {
  token: parsed.data.DISCORD_TOKEN,
  clientId: parsed.data.DISCORD_CLIENT_ID,
  clientSecret: parsed.data.DISCORD_CLIENT_SECRET,
  redirectUri: parsed.data.DISCORD_REDIRECT_URI,
  mongoUri: parsed.data.MONGO_URI,
  ownerId: parsed.data.OWNER_ID,
  transcriptChannelId: parsed.data.TRANSCRIPT_CHANNEL_ID,
  applicationLogChannelId: parsed.data.APPLICATION_LOG_CHANNEL_ID,
  applicationCategoryId: parsed.data.APPLICATION_CATEGORY_ID,
  supportCategoryId: parsed.data.SUPPORT_CATEGORY_ID,
  supportRoleId: parsed.data.SUPPORT_ROLE_ID,
  memberRoleId: parsed.data.MEMBER_ROLE_ID,
  founderRoleId: parsed.data.FOUNDER_ROLE_ID,
  developerRoleId: parsed.data.DEVELOPER_ROLE_ID,
  headManagerRoleId: parsed.data.HEAD_MANAGER_ROLE_ID,
  leadAdminRoleId: parsed.data.LEAD_ADMIN_ROLE_ID,
  executiveAdminRoleId: parsed.data.EXECUTIVE_ADMIN_ROLE_ID,
  headSupportRoleId: parsed.data.HEAD_SUPPORT_ROLE_ID,
  contentCreatorRoleId: parsed.data.CONTENT_CREATOR_ROLE_ID,
  hitter1RoleId: parsed.data.HITTER_1_ROLE_ID,
  hitter2RoleId: parsed.data.HITTER_2_ROLE_ID,
  hitter3RoleId: parsed.data.HITTER_3_ROLE_ID,
  botRoleId: parsed.data.BOT_ROLE_ID,
  boosterRoleId: parsed.data.BOOSTER_ROLE_ID,
  verifyChannelId: parsed.data.VERIFY_CHANNEL_ID,
  welcomeChannelId: parsed.data.WELCOME_CHANNEL_ID,
  rulesChannelId: parsed.data.RULES_CHANNEL_ID,
  ticketCategoryId: parsed.data.TICKET_CATEGORY_ID,
  applicationRoleId: parsed.data.APPLICATION_ROLE_ID,
  supportChannelId: parsed.data.SUPPORT_CHANNEL_ID,
  guildId: parsed.data.GUILD_ID,
  // Application requirements. Change MIN_LEVEL / MIN_WINS in your env, then re-post the panel with /application.
  minLevel: parseInt(String(parsed.data.MIN_LEVEL).replace(/[^0-9]/g, ''), 10) || 35,
  minWins: parseInt(String(parsed.data.MIN_WINS).replace(/[^0-9]/g, ''), 10) || 50,
  // Applicants need this at the start of their Roblox display name, e.g. VN_ToriTreat
  namePrefix: String(parsed.data.NAME_PREFIX || 'VN_').trim() || 'VN_',
  port: parseInt(parsed.data.PORT, 10) || 3000,


  prefix: '!',
  embedColor: 0x07060f,
  accentColor: 0xe6145f, // Ink Game Hot Pink
  glowColor: '#e6145f',
  footerText: 'VN Bot v2 • Vexor Nation System',
  footerIcon: '',
};

module.exports = config;
