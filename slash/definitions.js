'use strict';

// Slash command definitions for VX Bot v2.
// Each one runs the same code as its ! prefix version.
const { SlashCommandBuilder } = require('discord.js');

const user = (b, desc = 'The member', required = true) =>
  b.addUserOption((o) => o.setName('user').setDescription(desc).setRequired(required));
const reason = (b) =>
  b.addStringOption((o) => o.setName('reason').setDescription('Reason').setRequired(false));

// silent: the command posts its own message in the channel, so the slash
// reply is a private "done" note instead of a public message.
const DEFS = [
  { silent: true, data: new SlashCommandBuilder().setName('help').setDescription('Show every VX Bot command') },
  { silent: true, data: new SlashCommandBuilder().setName('rules').setDescription('Post the VX Nation rules (staff)') },
  { silent: true, data: new SlashCommandBuilder().setName('ticket').setDescription('Post the clan application panel (staff)') },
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
  { data: user(new SlashCommandBuilder().setName('warnings').setDescription("See a member's warnings"), 'Member (default: you)', false) },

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
  { data: new SlashCommandBuilder().setName('setup-emojis').setDescription('Upload the VX emoji set to this server (admin)') },
  { silent: true, data: new SlashCommandBuilder().setName('dm').setDescription('DM a member as VX Bot (staff)')
      .addUserOption((o) => o.setName('user').setDescription('Member').setRequired(true))
      .addStringOption((o) => o.setName('message').setDescription('Message').setRequired(true)) },
];

const BY_NAME = new Map(DEFS.map((d) => [d.data.name, d]));

module.exports = { DEFS, BY_NAME, json: () => DEFS.map((d) => d.data.toJSON()) };
