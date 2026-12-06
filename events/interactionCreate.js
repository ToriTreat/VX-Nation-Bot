'use strict';

const {
  ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  AttachmentBuilder, ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const mongoose = require('mongoose');
const { tryClaim } = require('../utils/dedup');
const Ticket = require('../database/models/Ticket');
const Log = require('../database/models/Log');
const User = require('../database/models/User');
const config = require('../config/bot');
const { hasAnyStaffRole, hasRole, ROLES } = require('../config/roles');
const logger = require('../utils/logger');
const ui = require('../utils/ui');
const vx = require('../utils/vx');
const banners = require('../utils/banners');
const { getPending, clearPending, buildBanResultEmbed } = require('../commands/ban');

if (!global._vxInteractions) global._vxInteractions = new Map();

const ticketClosePending = new Map(); // channelId -> { clickerId, ts }
const pendingClaim = new Map();       // channelId -> { clickerId, panelMsgId, ts }
const claimedTickets = new Map();     // channelId -> { claimerId, userId, includeUser }

setInterval(() => {
  const now = Date.now();
  for (const [id, t] of global._vxInteractions) if (now - t > 30_000) global._vxInteractions.delete(id);
  for (const [id, e] of ticketClosePending) if (now - e.ts > 60_000) ticketClosePending.delete(id);
  for (const [id, e] of pendingClaim) if (now - e.ts > 120_000) pendingClaim.delete(id);
}, 60_000).unref();

const dbOK = () => mongoose.connection.readyState === 1;
const isSnowflake = (v) => typeof v === 'string' && /^\d{17,20}$/.test(v);
const staffRoleIds = (guild) => [...new Set([
  ROLES.FOUNDER, ROLES.DEVELOPER, ROLES.HEAD_MANAGER, ROLES.LEAD_ADMIN,
  ROLES.EXECUTIVE_ADMIN, ROLES.HEAD_SUPPORT, ROLES.SUPPORT,
])].filter((id) => isSnowflake(id) && guild.roles.cache.has(id));

function button(id, label, style, slot) {
  const b = new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(style);
  const em = slot && vx.btnEmoji(slot);
  if (em) b.setEmoji(em);
  return b;
}

// ── ticket helpers ───────────────────────────────────────────────────────────
function ticketRow(type, claimed = false) {
  const row = new ActionRowBuilder();
  if (type === 'application') {
    row.addComponents(
      button('vx_accept_applicant', 'Accept', ButtonStyle.Success, 'yes'),
      button('vx_deny_applicant', 'Deny', ButtonStyle.Danger, 'no'),
    );
  }
  row.addComponents(
    claimed
      ? button('ticket_unclaim', 'Unclaim', ButtonStyle.Secondary, 'staff')
      : button('ticket_claim', 'Claim', ButtonStyle.Secondary, 'staff'),
    button('ticket_close', 'Close', ButtonStyle.Secondary, 'lock'),
  );
  return row;
}

async function findTicket(channelId) {
  if (!dbOK()) return null;
  return Ticket.findOne({ channelId, status: 'open' }).catch(() => null);
}

async function ticketOwnerId(channel, client) {
  const t = await findTicket(channel.id);
  if (t?.userId) return t.userId;
  // Fallback: the one member with a personal overwrite on the channel
  for (const [id, ow] of channel.permissionOverwrites.cache) {
    if (ow.type === 1 && id !== client.user.id) return id;
  }
  return null;
}

async function canManageTicket(interaction) {
  const member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
  if (member && hasAnyStaffRole(member)) return true;
  return (await ticketOwnerId(interaction.channel, interaction.client)) === interaction.user.id;
}

async function openTicketChannel(interaction, name, type, data = {}) {
  const { guild, user, client } = interaction;
  const staff = staffRoleIds(guild);
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
    { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
    ...staff.map((id) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ManageMessages] })),
  ];
  const channel = await guild.channels.create({
    name: name.slice(0, 100),
    type: ChannelType.GuildText,
    parent: config.ticketCategoryId || null,
    topic: `${type === 'application' ? 'Application' : 'Ticket'} for ${user.tag} (${user.id})`,
    permissionOverwrites: overwrites,
  });
  const ticketId = 'VX-' + Date.now().toString(36).toUpperCase().slice(-6);
  if (dbOK()) {
    await Ticket.create({ ticketId, channelId: channel.id, guildId: guild.id, userId: user.id, username: user.username, type, data }).catch(() => {});
  }
  return { channel, ticketId, staffPing: ROLES.SUPPORT || staff[0] };
}

async function existingTicketFor(guild, userId) {
  if (dbOK()) {
    const t = await Ticket.findOne({ guildId: guild.id, userId, status: 'open' }).catch(() => null);
    if (t && guild.channels.cache.has(t.channelId)) return guild.channels.cache.get(t.channelId);
  }
  return guild.channels.cache.find((c) => c.topic?.includes(`(${userId})`) && c.isTextBased()) || null;
}

async function sendTranscript(client, ticket, closer, channelName, msgs) {
  if (!config.transcriptChannelId) return;
  const ch = await client.channels.fetch(config.transcriptChannelId).catch(() => null);
  if (!ch) return;

  const embed = vx.card({
    client, module: 'tickets', icon: 'note',
    title: 'ticket closed', sub: `#${channelName}`,
    body: vx.rows([
      ['circle', 'ticket', vx.code(ticket?.ticketId || 'unknown')],
      ['circle', 'type', vx.code(ticket?.type || 'general')],
      ['triangle', 'opened by', ticket?.userId ? `<@${ticket.userId}>` : 'unknown'],
      ['triangle', 'closed by', `<@${closer.id}>`],
      ['square', 'messages', vx.code(msgs.length)],
    ]),
    banner: false,
  });

  const rule = '-'.repeat(54);
  const fmt = (d) => new Date(d).toISOString().replace('T', ' ').slice(0, 19);
  const text = [
    rule, '  VX NATION  //  TICKET TRANSCRIPT', rule, '',
    `  Ticket    : ${ticket?.ticketId || 'unknown'}`,
    `  Type      : ${ticket?.type || 'general'}`,
    `  Channel   : #${channelName}`,
    `  Opened by : ${ticket?.username || 'unknown'} (${ticket?.userId || '?'})`,
    `  Closed by : ${closer.tag} (${closer.id})`,
    `  Closed at : ${fmt(Date.now())} UTC`, '', rule, '',
    ...(msgs.length ? msgs.map((m) => `  [${fmt(m.timestamp)}] ${m.author}\n  ${m.content}\n`) : ['  (no messages)']),
    rule, '  END', rule,
  ].join('\n');

  const file = new AttachmentBuilder(Buffer.from(text, 'utf-8'), {
    name: `transcript-${(ticket?.ticketId || channelName).replace(/[^a-z0-9-]/gi, '-')}.txt`,
  });
  await ch.send({ embeds: [embed], files: [file] }).catch(() => {});
}

// ── application modal ────────────────────────────────────────────────────────
function applicationModal() {
  const input = (id, label, placeholder, style = TextInputStyle.Short, required = true, max = 30) =>
    new ActionRowBuilder().addComponents(new TextInputBuilder()
      .setCustomId(id).setLabel(label).setPlaceholder(placeholder).setStyle(style).setRequired(required).setMaxLength(max));
  return new ModalBuilder().setCustomId('vx_application_modal').setTitle('VX Nation application').addComponents(
    input('roblox_username', 'Roblox username', 'exact username, not display name'),
    input('ink_level', `Ink Game level (need ${config.minLevel}+)`, 'e.g. 42', TextInputStyle.Short, true, 6),
    input('ink_wins', `Total wins (need ${config.minWins}+)`, 'e.g. 75', TextInputStyle.Short, true, 7),
    input('proof_notes', 'Proof goes in your ticket after this', 'You\'ll need a leaderboard screenshot or clip. Anything else to add?', TextInputStyle.Paragraph, false, 300),
  );
}

function applicationEmbed(user, a) {
  const okLevel = a.level >= config.minLevel;
  const okWins = a.wins >= config.minWins;
  const meets = okLevel && okWins;
  return vx.card({
    module: 'applications', tone: meets ? 'pink' : 'amber', icon: 'guard2',
    title: `application ・ ${a.roblox}`,
    sub: meets ? 'meets the requirements, needs proof' : 'below the requirements, staff call',
    thumb: user.displayAvatarURL({ size: 256 }),
    image: banners.url('application'),
    body: [
      vx.divider(),
      '',
      vx.rows([
        ['member', 'discord', `<@${user.id}> ・ account ${vx.ts(user.createdTimestamp)}`],
        ['circle', 'roblox', `[${a.roblox}](https://www.roblox.com/search/users?keyword=${encodeURIComponent(a.roblox)})`],
        ['triangle', 'level', `${vx.code(a.levelRaw)} ${vx.e(okLevel ? 'yes' : 'no')} ・ need ${config.minLevel}+`],
        ['square', 'wins', `${vx.code(a.winsRaw)} ${vx.e(okWins ? 'yes' : 'no')} ・ need ${config.minWins}+`],
      ]),
      a.notes ? `\n${vx.e('note')} **${vx.sc('notes')}**\n> ${a.notes.replace(/\n/g, '\n> ')}` : null,
      '',
      `${vx.e('warn')} **${vx.sc('proof needed')}**`,
      `> <@${user.id}> post a screenshot or clip of the Ink Game leaderboard here.`,
      '> Your **username**, **level** and **wins** all need to be visible.',
    ],
  });
}

// ─────────────────────────────────────────────────────────────────────────────
module.exports = {
  name: 'interactionCreate',
  async execute(interaction) {
    if (interaction.isChatInputCommand()) {
      if (!interaction.guild) return interaction.reply({ content: 'VX Bot commands only work inside the server.', ephemeral: true }).catch(() => {});
      return require('../slash/handler').handle(interaction);
    }

    try {
      const { customId, user, guild, client } = interaction;
      if (global._vxInteractions.has(interaction.id)) return;
      global._vxInteractions.set(interaction.id, Date.now());
      if (!(await tryClaim(interaction.id))) return;
      if (!guild) return;
      vx.bind(client);

      // ── buttons ────────────────────────────────────────────────────────────
      if (interaction.isButton()) {
        if (customId === 'vx_apply_open_modal') {
          const open = await existingTicketFor(guild, user.id);
          if (open) return interaction.reply({ embeds: [ui.warning('already open', `You already have a ticket: ${open}`)], ephemeral: true });
          return interaction.showModal(applicationModal());
        }

        if (customId === 'vx_general_support') {
          const open = await existingTicketFor(guild, user.id);
          if (open) return interaction.reply({ embeds: [ui.warning('already open', `You already have a ticket: ${open}`)], ephemeral: true });
          await interaction.deferReply({ ephemeral: true });
          const slug = user.username.toLowerCase().replace(/[^a-z0-9]/g, '');
          const { channel, ticketId, staffPing } = await openTicketChannel(interaction, `ticket-${slug}`, 'general');
          await channel.send({
            content: `<@${user.id}>${staffPing ? ` <@&${staffPing}>` : ''}`,
            embeds: [vx.card({
              module: 'tickets', icon: 'ticket',
              title: 'ticket opened', sub: `${ticketId} ・ staff will be with you soon`,
              body: [
                vx.rows([
                  ['circle', 'opened by', `<@${user.id}>`],
                  ['square', 'tip', 'say what you need in one message, it gets answered faster'],
                ]),
              ],
              banner: false,
            })],
            components: [ticketRow('general')],
          });
          return interaction.editReply({ embeds: [ui.success('ticket opened', `Head over to ${channel}.`)] });
        }

        if (customId === 'vx_accept_applicant' || customId === 'vx_deny_applicant') {
          const member = await guild.members.fetch(user.id).catch(() => null);
          if (!member || !hasAnyStaffRole(member)) {
            return interaction.reply({ embeds: [ui.noPerm('Staff')], ephemeral: true });
          }
          if (customId === 'vx_deny_applicant') {
            return interaction.showModal(new ModalBuilder().setCustomId('vx_deny_modal').setTitle('Deny application').addComponents(
              new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('reason').setLabel('Reason (they see this)')
                .setPlaceholder('e.g. wins too low, proof was unclear').setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200)),
            ));
          }

          const applicantId = await ticketOwnerId(interaction.channel, client);
          const applicant = applicantId ? await guild.members.fetch(applicantId).catch(() => null) : null;
          let roleNote = 'no member role set in config';
          if (applicant && config.memberRoleId) {
            roleNote = await applicant.roles.add(config.memberRoleId).then(() => `<@&${config.memberRoleId}> given`).catch((e) => `couldn't give role: ${e.message}`);
          }
          if (applicant && dbOK()) {
            await User.findOneAndUpdate({ discordId: applicant.id }, { discordId: applicant.id, verified: true }, { upsert: true }).catch(() => {});
            await Log.create({ action: 'app_accept', userId: applicant.id, moderatorId: user.id, guildId: guild.id }).catch(() => {});
          }
          await interaction.reply({ embeds: [vx.card({
            module: 'applications', tone: 'green', icon: 'yes',
            title: 'accepted', sub: 'welcome to the clan',
            body: vx.rows([
              ['circle', 'player', applicant ? `<@${applicant.id}>` : 'left the server'],
              ['triangle', 'by', `<@${user.id}>`],
              ['square', 'roles', roleNote],
            ]),
            banner: false,
          })] });
          applicant?.send({ embeds: [vx.card({
            client, module: 'applications', tone: 'green', icon: 'yes',
            title: "you're in", sub: 'your vx nation application was accepted',
            body: '> The rest of the server is open to you now. Rep the tag.',
            banner: false,
          })] }).catch(() => {});
          return;
        }

        if (customId.startsWith('mod_confirm_') || customId.startsWith('mod_cancel_')) {
          const data = getPending(interaction.message.id);
          if (!data) return interaction.reply({ embeds: [ui.error('expired', 'This prompt timed out. Run the command again.')], ephemeral: true });
          if (user.id !== data.moderator.id) return interaction.reply({ embeds: [ui.error('not yours', 'Only the person who ran the command can answer this.')], ephemeral: true });

          await interaction.deferUpdate();
          clearPending(interaction.message.id);
          if (customId.startsWith('mod_cancel_')) {
            return interaction.editReply({ embeds: [ui.info('cancelled', 'Nothing happened.')], components: [] });
          }
          try {
            if (data.action === 'ban') await guild.members.ban(data.target.id, { reason: data.reason ?? undefined });
            else await guild.bans.remove(data.target.id, data.reason ?? undefined);
            if (dbOK()) {
              await Log.create({ action: data.action, userId: data.target.id, moderatorId: data.moderator.id, reason: data.reason || null, details: { userTag: data.target.tag }, guildId: guild.id }).catch(() => {});
            }
            const result = buildBanResultEmbed(data.target, data.moderator, data.reason, data.action);
            await interaction.editReply({ ...banners.apply({ embeds: [result] }, 'moderation'), components: [] });
          } catch (err) {
            await interaction.editReply({ embeds: [ui.error('that failed', err.message, null)], components: [] });
          }
          return;
        }

        if (customId === 'ticket_close') {
          if (!(await canManageTicket(interaction))) return interaction.reply({ embeds: [ui.noPerm('Staff or the ticket owner')], ephemeral: true });
          ticketClosePending.set(interaction.channel.id, { clickerId: user.id, ts: Date.now() });
          return interaction.reply({
            embeds: [vx.card({ module: 'tickets', tone: 'amber', icon: 'lock', title: 'close this ticket?', sub: 'a transcript gets saved to the logs', banner: false })],
            components: [new ActionRowBuilder().addComponents(
              button('ticket_close_confirm', 'Close it', ButtonStyle.Danger),
              button('ticket_close_cancel', 'Keep open', ButtonStyle.Secondary),
            )],
          });
        }

        if (customId === 'ticket_close_cancel') {
          ticketClosePending.delete(interaction.channel.id);
          return interaction.update({ embeds: [ui.info('still open', 'Ticket stays open.')], components: [] });
        }

        if (customId === 'ticket_close_confirm') {
          if (!(await canManageTicket(interaction))) return interaction.reply({ embeds: [ui.noPerm('Staff or the ticket owner')], ephemeral: true });
          ticketClosePending.delete(interaction.channel.id);
          await interaction.update({
            embeds: [vx.card({ module: 'tickets', icon: 'lock', title: 'closing', sub: `deleting this channel ${vx.ts(Date.now() + 5000)}`, banner: false })],
            components: [],
          });

          const ticket = await findTicket(interaction.channel.id);
          const fetched = await interaction.channel.messages.fetch({ limit: 100 }).catch(() => new Map());
          const msgs = [...fetched.values()].filter((m) => !m.system).sort((a, b) => a.createdTimestamp - b.createdTimestamp)
            .map((m) => ({ author: m.author?.tag || 'unknown', content: m.content || (m.attachments.size ? m.attachments.map((x) => x.url).join(' ') : '[embed]'), timestamp: m.createdAt }));

          if (ticket) Object.assign(ticket, { status: 'closed', closedAt: new Date(), closedBy: user.id, transcript: msgs }), await ticket.save().catch(() => {});
          if (dbOK()) await Log.create({ action: 'ticket_close', userId: ticket?.userId ?? user.id, moderatorId: user.id, details: { ticketId: ticket?.ticketId }, guildId: guild.id }).catch(() => {});
          await sendTranscript(client, ticket, user, interaction.channel.name, msgs);
          claimedTickets.delete(interaction.channel.id);
          setTimeout(() => interaction.channel?.delete().catch(() => {}), 5000);
          return;
        }

        if (customId === 'ticket_claim') {
          const member = await guild.members.fetch(user.id).catch(() => null);
          if (!member || !hasAnyStaffRole(member)) return interaction.reply({ embeds: [ui.noPerm('Staff')], ephemeral: true });
          if (claimedTickets.has(interaction.channel.id)) return interaction.reply({ embeds: [ui.error('already claimed', 'Someone has this one.')], ephemeral: true });
          pendingClaim.set(interaction.channel.id, { clickerId: user.id, panelMsgId: interaction.message.id, ts: Date.now() });
          return interaction.reply({
            embeds: [vx.card({ module: 'tickets', icon: 'staff', title: 'claim ticket', sub: 'only founders can talk while it\'s claimed', body: '> Should the ticket owner still be able to **see** the channel?', banner: false })],
            components: [new ActionRowBuilder().addComponents(
              button('ticket_claim_yes', 'Yes, they can see it', ButtonStyle.Success),
              button('ticket_claim_no', 'No, hide it', ButtonStyle.Danger),
            )],
            ephemeral: true,
          });
        }

        if (customId === 'ticket_claim_yes' || customId === 'ticket_claim_no') {
          const includeUser = customId === 'ticket_claim_yes';
          const claim = pendingClaim.get(interaction.channel.id);
          if (!claim || claim.clickerId !== user.id) return interaction.reply({ embeds: [ui.error('expired', 'Press Claim again.')], ephemeral: true });
          pendingClaim.delete(interaction.channel.id);

          const ownerId = await ticketOwnerId(interaction.channel, client);
          const ticket = await findTicket(interaction.channel.id);
          const overwrites = [
            { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageChannels] },
            { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory] },
          ];
          if (isSnowflake(ROLES.FOUNDER)) overwrites.push({ id: ROLES.FOUNDER, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages] });
          if (ownerId) overwrites.push(includeUser ? { id: ownerId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory], deny: [PermissionFlagsBits.SendMessages] } : { id: ownerId, deny: [PermissionFlagsBits.ViewChannel] });
          await interaction.channel.permissionOverwrites.set(overwrites).catch(() => {});
          claimedTickets.set(interaction.channel.id, { claimerId: user.id, userId: ownerId, includeUser });

          const panel = await interaction.channel.messages.fetch(claim.panelMsgId).catch(() => null);
          if (panel) await panel.edit({ components: [ticketRow(ticket?.type, true)] }).catch(() => {});

          await interaction.channel.send({ embeds: [vx.card({
            client, module: 'tickets', tone: 'amber', icon: 'staff',
            title: 'ticket claimed', sub: 'frozen. only founders and the claimer can talk.',
            body: vx.rows([
              ['circle', 'claimed by', `<@${user.id}>`],
              ['square', 'owner', includeUser ? 'can see, can\'t talk' : 'hidden'],
            ]),
            banner: false,
          })] }).catch(() => {});
          return interaction.update({ embeds: [ui.success('claimed', 'This ticket is yours.')], components: [] });
        }

        if (customId === 'ticket_unclaim') {
          const member = await guild.members.fetch(user.id).catch(() => null);
          const state = claimedTickets.get(interaction.channel.id);
          const allowed = member && (hasRole(member, ROLES.FOUNDER) || state?.claimerId === user.id);
          if (!allowed) return interaction.reply({ embeds: [ui.noPerm('Founder or the claimer')], ephemeral: true });
          claimedTickets.delete(interaction.channel.id);

          const ownerId = state?.userId ?? await ticketOwnerId(interaction.channel, client);
          const ticket = await findTicket(interaction.channel.id);
          const overwrites = [
            { id: guild.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageChannels] },
            ...staffRoleIds(guild).map((id) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageMessages] })),
          ];
          if (ownerId) overwrites.push({ id: ownerId, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles] });
          await interaction.channel.permissionOverwrites.set(overwrites).catch(() => {});

          await interaction.update({ components: [ticketRow(ticket?.type, false)] }).catch(() => {});
          await interaction.channel.send({ embeds: [vx.card({
            client, module: 'tickets', tone: 'green', icon: 'yes',
            title: 'ticket unclaimed', sub: 'open to all staff again',
            body: vx.rows([['circle', 'by', `<@${user.id}>`]]),
            banner: false,
          })] }).catch(() => {});
          return;
        }
        return;
      }

      // ── modals ─────────────────────────────────────────────────────────────
      if (interaction.isModalSubmit()) {
        if (customId === 'vx_application_modal') {
          await interaction.deferReply({ ephemeral: true });
          const roblox = interaction.fields.getTextInputValue('roblox_username').trim();
          const levelRaw = interaction.fields.getTextInputValue('ink_level').trim();
          const winsRaw = interaction.fields.getTextInputValue('ink_wins').trim();
          const notes = interaction.fields.getTextInputValue('proof_notes')?.trim() || '';
          const answers = {
            roblox, levelRaw, winsRaw, notes,
            level: parseInt(levelRaw.replace(/[^0-9]/g, ''), 10) || 0,
            wins: parseInt(winsRaw.replace(/[^0-9]/g, ''), 10) || 0,
          };

          const slug = roblox.toLowerCase().replace(/[^a-z0-9_]/g, '');
          const { channel, staffPing } = await openTicketChannel(interaction, `apply-${slug || user.username}`, 'application', answers);
          await channel.send({
            content: `<@${user.id}>${staffPing ? ` <@&${staffPing}>` : ''}`,
            embeds: [applicationEmbed(user, answers)],
            files: [banners.file('application')],
            components: [ticketRow('application')],
          });
          return interaction.editReply({ embeds: [ui.success('application sent', `Go to ${channel} and post your leaderboard proof.`)] });
        }

        if (customId === 'vx_deny_modal') {
          const reason = interaction.fields.getTextInputValue('reason')?.trim() || null;
          const applicantId = await ticketOwnerId(interaction.channel, client);
          if (dbOK() && applicantId) await Log.create({ action: 'app_deny', userId: applicantId, moderatorId: user.id, reason, guildId: guild.id }).catch(() => {});
          await interaction.reply({ embeds: [vx.card({
            module: 'applications', tone: 'red', icon: 'no',
            title: 'denied', sub: `you can apply again once you hit lvl ${config.minLevel}+ and ${config.minWins}+ wins`,
            body: vx.rows([
              ['circle', 'player', applicantId ? `<@${applicantId}>` : 'unknown'],
              ['triangle', 'by', `<@${user.id}>`],
              ['square', 'reason', reason || 'none given'],
            ]),
            banner: false,
          })] });
          return;
        }
      }
    } catch (err) {
      logger.error(`Interaction error: ${err.stack || err.message}`);
      const payload = { embeds: [vx.fail('something broke', err.message)], ephemeral: true };
      if (interaction.deferred || interaction.replied) interaction.followUp(payload).catch(() => {});
      else interaction.reply(payload).catch(() => {});
    }
  },
};
