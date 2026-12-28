
'use strict';

// Runs slash commands through the existing ! command code by giving each
// command a message-like object built from the interaction.
const { Collection, MessageFlags } = require('discord.js');
const { BY_NAME, json } = require('./definitions');
const banners = require('../utils/banners');
const logger = require('../utils/logger');
const vx = require('../utils/vx');
const perms = require('../utils/perms');

// Order of options when rebuilding the "args" a ! command expects.
const ARG_ORDER = {
  ban: ['user', 'reason'], unban: ['user_id', 'reason'], kick: ['user', 'reason'],
  timeout: ['user', 'minutes', 'reason'], warn: ['user', 'reason'], warnings: ['user'],
  userinfo: ['user'], avatar: ['user'], purge: ['amount'], slowmode: ['seconds'],
  role: ['action', 'user', 'role'], say: ['message'], dm: ['user', 'message'],
  config: ['setting', 'channel'], 'setup-emojis': ['refresh'],
};

function buildMessage(interaction, def) {
  const name = interaction.commandName;
  const opts = interaction.options;
  const users = new Collection();
  const members = new Collection();
  const roles = new Collection();
  const channels = new Collection();

  const args = [];

  for (const key of ARG_ORDER[name] || []) {
    const o = opts.get(key);
    if (!o) continue;

    if (o.user) {
      users.set(o.user.id, o.user);
      if (o.member) members.set(o.user.id, o.member);
      args.push(`<@${o.user.id}>`);
    } else if (o.channel) {
      channels.set(o.channel.id, o.channel);
      args.push(`<#${o.channel.id}>`);
    } else if (o.role) {
      roles.set(o.role.id, o.role);
      args.push(`<@&${o.role.id}>`);
    } else if (o.value !== undefined) {
      args.push(...String(o.value).split(/\s+/));
    }
  }

  // Commands that take free text read it from args, so keep it whole.
  if (name === 'say') {
    args.splice(0, args.length, ...String(opts.getString('message')).split(' '));
  }

  let replied = false;

  const send = async (payload) => {
    const p = typeof payload === 'string'
      ? { content: payload }
      : { ...payload };

    if (!replied) {
      replied = true;
      await interaction.editReply(p);
      return interaction.fetchReply();
    }

    return interaction.followUp(p);
  };

  return {
    isInteraction: true,
    id: interaction.id,
    client: interaction.client,
    author: interaction.user,
    member: interaction.member,
    guild: interaction.guild,
    channel: interaction.channel,
    content: `!${name} ${args.join(' ')}`.trim(),
    createdTimestamp: interaction.createdTimestamp,
    mentions: { users, members, roles, channels },
    attachments: new Collection(),
    reference: null,
    reply: send,
    delete: async () => {},
    react: async () => {},
    _state: () => replied,
  };
}

async function handle(interaction) {
  const def = BY_NAME.get(interaction.commandName);
  if (!def) return;

  // Acknowledge the interaction immediately.
  try {
    await interaction.deferReply(
      def.silent || def.private
        ? { flags: MessageFlags.Ephemeral }
        : {}
    );
  } catch (err) {
    logger.error(
      `Could not acknowledge /${interaction.commandName}: ${err.message}`
    );
    return;
  }

  // Check permissions after acknowledging.
  if (!perms.canRun(interaction.member, interaction.commandName)) {
    return interaction.editReply({
      embeds: [vx.noPerm(perms.needName(interaction.commandName))]
    }).catch(() => {});
  }

  global._vxCommandCount = (global._vxCommandCount || 0) + 1;

  const message = buildMessage(interaction, def);
  const args = message.content.split(/\s+/).slice(1);

  try {
    const command = require(`../commands/${interaction.commandName}.js`);

    banners.wrapMessage(message, interaction.commandName);

    await command.execute(message, args, interaction.client);

    if (!message._state()) {
      await interaction.editReply({
        embeds: [vx.ok('done', `/${interaction.commandName} ran.`)]
      }).catch(() => {});
    }
  } catch (err) {
    logger.error(
      `Slash /${interaction.commandName} failed: ${err.stack || err.message}`
    );

    await interaction.editReply({
      embeds: [vx.fail('something broke', err.message)]
    }).catch(() => {});
  }
}

// Registers the commands in a server. Server commands show up right away.
async function register(guild) {
  try {
    await guild.commands.set(json());
    logger.info(`Slash commands registered in ${guild.name}`);
  } catch (err) {
    logger.warn(
      `Could not register slash commands in ${guild.name}: ${err.message}. Re-invite the bot with the applications.commands scope.`
    );
  }
}

module.exports = { handle, register };
