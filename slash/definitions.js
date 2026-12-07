'use strict';

// Slash command definitions for VX Bot v2.
// Each one runs the same code as its ! prefix version.
const { SlashCommandBuilder, ChannelType } = require('discord.js');
const { COMMANDS } = require('../utils/perms');
const { KEYS } = require('../utils/settings');

const user = (b, desc = 'The member', required = true) =>
  b.addUserOption((o) => o.setName('user').setDescription(desc).setRequired(required));
const reason = (b) =>
  b.addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(false));

// silent: the command posts its own message in the channel, so the slash
// reply is a private "done" note instead of a public message.
// private: the reply itself is only visible to the person who ran it.
const DEFS = [
  { private: true, data: new SlashCommandBuilder().setName('help').setDescription('Browse VX Bot commands by topic') },
  { silent: true, data: new SlashCommandBuilder().setName('rules').setDescription('Post the VX Nation rules (admin)') },
  { silent: true, data: new SlashCommandBuilder().setName('ticket').setDescription('Post the clan application panel (admin)') },
  { silent: true, data: new SlashCommandBuilder().setName('support').setDescription('Post the support ticket panel (admin)') },
  { data: new SlashCommandBuilder().setName('info').setDescription('VX Nation server info') },
  { data: new SlashCommandBuilder().setName('botinfo').setDescription('Bot status and uptime') },
  { data: new SlashCommandBuilder().setName('serverinfo').setDescription('Server overview and stats') },
  { data: user(new SlashCommandBuilder().setName('userinfo').setDescription("Look up a member's profile"), 'Member to look up (default: you)', false) },
  { data: user(new SlashCommandBuilder().setName('avatar').setDescription("Show a member's avatar"), 'Member (default: you)', false) },

  { data: reason(user(new SlashCommandBuilder().setName('ban').setDescription('Ban a user from VX Nation'), 'User to ban')) },
  { data: reason(new SlashCommandBuilder().setName('unban').setDescription('Unban a user')
      .addStringOption((o) => o.setName('user_id').setDescription('ID of the banned user').setRequired(true))) },
  { data: reason(user(new SlashCommandBuilder().setName('kick').setDescription('Kick a member'), 'Member to kick')) },
  { data: reason(user(new SlashCommandBuilder().setName('timeout').setDescription('Time out a member'), 'Member to time out')
      .addIntegerOption((o) => o.setName('minutes').setDescription('How long, in minutes').setRequired(true).setMinValue(1).setMaxValue(40320))) },
  { data: new SlashCommandBuilder().setName('warn').setDescription('Give a member an official warning')
      .addUserOption((o) => o.setName('user').setDescription('Member to warn').setRequired(true))
      .addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(true)) },
  { private: true, data: user(new SlashCommandBuilder().setName('warnings').setDescription('See your warnings (staff can check anyone)'), 'Member (staff only, default: you)', false) },

  { data: new SlashCommandBuilder().setName('purge').setDescription('Delete recent messages')
      .addIntegerOption((o) => o.setName('amount').setDescription('How many (1-100)').setRequired(true).setMinValue(1).setMaxValue(100)) },
  { data: new SlashCommandBuilder().setName('lock').setDescription('Lock this channel') },
  { data: new SlashCommandBuilder().setName('unlock').setDescription('Unlock this channel') },
  { data: new SlashCommandBuilder().setName('slowmode').setDescription('Set slowmode for this channel')
      .addIntegerOption((o) => o.setName('seconds').setDescription('0 turns it off, max 21600').setRequired(true).setMinValue(0).setMaxValue(21600)) },
  { data: new SlashCommandBuilder().setName('role').setDescription('Add or remove a role')
      .addStringOption((o) => o.setName('action').setDescription('Add or remove').setRequired(true)
        .addChoices({ name: 'add', value: 'add' }, { name: 'remove', value: 'remove' }))
      .addUserOption((o) => o.setName('user').setDescription('Member').setRequired(true))
      .addRoleOption((o) => o.setName('role').setDescription('Role').setRequired(true)) },
  { silent: true, data: new SlashCommandBuilder().setName('say').setDescription('Send a message as VX Bot (staff)')
      .addStringOption((o) => o.setName('message').setDescription('What to say').setRequired(true)) },
  { private: true, data: new SlashCommandBuilder().setName('setup-emojis').setDescription('Upload the VX emoji set to this server (admin)')
      .addBooleanOption((o) => o.setName('refresh').setDescription('Re-upload emojis the bot added before, to get the newest versions').setRequired(false)) },
  { private: true, data: new SlashCommandBuilder().setName('config').setDescription('See or change which channels the bot uses (admin)')
      .addStringOption((o) => o.setName('setting').setDescription('What to change (leave empty to see everything)').setRequired(false)
        .addChoices(...Object.entries(KEYS).map(([value, k]) => ({ name: k.label, value }))))
      .addChannelOption((o) => o.setName('channel').setDescription('The channel or category').setRequired(false)
        .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildCategory)) },
  { private: true, data: user(new SlashCommandBuilder().setName('test-welcome').setDescription('Send a test welcome message (admin)'), 'Who to welcome (default: you)', false) },
  { silent: true, data: new SlashCommandBuilder().setName('dm').setDescription('DM a member as VX Bot (staff)')
      .addUserOption((o) => o.setName('user').setDescription('Member').setRequired(true))
      .addStringOption((o) => o.setName('message').setDescription('Message').setRequired(true)) },
];

// Hide staff/admin commands from the / menu for people without the matching
// Discord permission. Server Settings > Integrations > VX Bot can override this.
for (const d of DEFS) {
  const hide = COMMANDS[d.data.name]?.hide;
  if (hide) d.data.setDefaultMemberPermissions(hide);
}

const BY_NAME = new Map(DEFS.map((d) => [d.data.name, d]));

module.exports = { DEFS, BY_NAME, json: () => DEFS.map((d) => d.data.toJSON()) };
