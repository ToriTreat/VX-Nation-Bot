'use strict';

const {
  ChannelType, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle,
  AttachmentBuilder, ModalBuilder, TextInputBuilder, TextInputStyle,
} = require('discord.js');
const mongoose = require('mongoose');
const { createTranscript } = require('discord-html-transcripts');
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
const applyRules = require('../utils/apply');
const settings = require('../utils/settings');
const { getPending, clearPending, buildBanResultEmbed } = require('../commands/ban');

if (!global._vxInteractions) global._vxInteractions = new Map();

const ticketClosePending = new Map(); // channelId -> { clickerId, ts }
const frozenTickets = new Set();      // channelIds currently frozen

setInterval(() => {
  const now = Date.now();
  for (const [id, t] of global._vxInteractions) if (now - t > 30_000) global._vxInteractions.delete(id);
  for (const [id, e] of ticketClosePending) if (now - e.ts > 60_000) ticketClosePending.delete(id);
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
function ticketRow(type, frozen = false) {
  const row = new ActionRowBuilder();
  if (type === 'application') {
    row.addComponents(
      button('vx_accept_applicant', 'Accept', ButtonStyle.Success, 'yes'),
      button('vx_deny_applicant', 'Deny', ButtonStyle.Danger, 'no'),
    );
  }
  row.addComponents(
    frozen
      ? button('ticket_unfreeze', 'Unfreeze', ButtonStyle.Primary, 'unlock')
      : button('ticket_freeze', 'Freeze', ButtonStyle.Secondary, 'freeze'),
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

const TYPE = {
  application: { category: 'application-category', logs: 'application-logs', topic: 'Application for' },
  general:     { category: 'support-category',     logs: 'ticket-logs',      topic: 'Support ticket for' },
};

async function openTicketChannel(interaction, name, type, data = {}) {
  const { guild, user, client } = interaction;
  const reviewers = type === 'application' && isSnowflake(config.applicationRoleId) && guild.roles.cache.has(config.applicationRoleId)
    ? [config.applicationRoleId] : [];
  const staff = [...new Set([...staffRoleIds(guild), ...reviewers])];
  // Each ticket type has its own category. Old TICKET_CATEGORY_ID still works as a fallback.
  const parentId = (await settings.get(guild.id, TYPE[type].category)) || config.ticketCategoryId || null;
  const parent = parentId ? await guild.channels.fetch(parentId).catch(() => null) : null;
  const overwrites = [
    { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
    { id: user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
    { id: client.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ReadMessageHistory] },
    ...staff.map((id) => ({ id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles, PermissionFlagsBits.ManageMessages] })),
  ];
  const channel = await guild.channels.create({
    name: name.slice(0, 100),
    type: ChannelType.GuildText,
    parent: parent?.id || null,
    // Application tickets also keep the Roblox @username in the topic, so Accept can
    // rename the member even when the database is offline.
    topic: `${TYPE[type].topic} ${user.tag} (${user.id})${type === 'application' && data.roblox ? ` ・ roblox @${data.roblox}` : ''}`,
    permissionOverwrites: overwrites,
  });
  const ticketId = 'VN-' + Date.now().toString(36).toUpperCase().slice(-6);
  if (dbOK()) {
    await Ticket.create({ ticketId, channelId: channel.id, guildId: guild.id, userId: user.id, username: user.username, type, data }).catch(() => {});
  }
  const ping = type === 'application' ? (reviewers[0] || (isSnowflake(ROLES.SUPPORT) ? ROLES.SUPPORT : staff[0]))
    : (isSnowflake(ROLES.SUPPORT) ? ROLES.SUPPORT : staff[0]);
  return { channel, ticketId, staffPing: ping };
}

// One open application and one open support ticket per person, tracked separately.
async function existingTicketFor(guild, userId, type) {
  if (dbOK()) {
    const t = await Ticket.findOne({ guildId: guild.id, userId, type, status: 'open' }).catch(() => null);
    if (t && guild.channels.cache.has(t.channelId)) return guild.channels.cache.get(t.channelId);
    if (t) await Ticket.updateOne({ _id: t._id }, { status: 'closed', closedAt: new Date() }).catch(() => {});
  }
  return guild.channels.cache.find((c) => c.isTextBased() && c.topic?.startsWith(TYPE[type].topic) && c.topic.includes(`(${userId})`)) || null;
}

async function openSupportTicket(interaction, reasonValue) {
  const { guild, user } = interaction;
  const open = await existingTicketFor(guild, user.id, 'general');
  if (open) return interaction.reply({ embeds: [ui.warning('already open', `You already have a support ticket: ${open}`)], ephemeral: true });
  await interaction.deferReply({ ephemeral: true });

  const { REASONS } = require('../config/support');
  const reason = REASONS.find((r) => r[0] === reasonValue) || REASONS[REASONS.length - 1];
  const slug = user.username.toLowerCase().replace(/[^a-z0-9]/g, '') || user.id;
  const { channel, ticketId, staffPing } = await openTicketChannel(interaction, `support-${slug}`, 'general', { reason: reason[0] });
  await channel.send({
    content: `<@${user.id}>${staffPing ? ` <@&${staffPing}>` : ''}`,
    embeds: [vx.card({
      module: 'support', icon: 'headset',
      title: 'support ticket', sub: ticketId,
      body: [`${vx.e('typing')} staff will be with you soon`, '', vx.rows([
        ['member', 'opened by', `<@${user.id}>`],
        [reason[3], 'about', reason[1]],
        ['info', 'tip', reason[0] === 'report'
          ? 'say who, what happened, and post screenshots or clips'
          : 'say what you need in one message, it gets answered faster'],
      ])],
    })],
    components: [ticketRow('general')],
  });
  return interaction.editReply({ embeds: [ui.success('ticket opened', `Head over to ${channel}.`)] });
}

// Builds a Discord-looking HTML transcript (messages, embeds, images, buttons)
// that opens in any browser. Images are saved inside the file so they never
// expire. If that makes the file too big for Discord, it's rebuilt without them.
async function buildHtmlTranscript(channel, ticket) {
  const filename = `transcript-${(ticket?.ticketId || channel.name).replace(/[^a-z0-9-]/gi, '-')}.html`;
  const opts = { limit: -1, filename, poweredBy: false, hydrate: true, footerText: 'Vexor Nation  ・  {number} message{s}' };
  try {
    let file = await createTranscript(channel, { ...opts, saveImages: true });
    if (file.attachment?.length > 9.5 * 1024 * 1024) file = await createTranscript(channel, { ...opts, saveImages: false });
    return file;
  } catch (err) {
    logger.warn(`HTML transcript failed for #${channel.name}: ${err.message}`);
    return null;
  }
}

async function sendTranscript(client, ticket, closer, channelName, msgs, guild, htmlFile) {
  const type = ticket?.type === 'application' ? 'application' : 'general';
  const id = (await settings.get(guild.id, TYPE[type].logs)) || (await settings.get(guild.id, 'ticket-logs'));
  if (!id) return;
  const ch = await client.channels.fetch(id).catch(() => null);
  if (!ch) return;

  // who talked and how much
  const counts = new Map();
  for (const m of msgs) if (!m.bot) counts.set(m.authorId, (counts.get(m.authorId) || 0) + 1);
  const people = [...counts.entries()].sort((x, y) => y[1] - x[1]).slice(0, 8)
    .map(([uid, n]) => `<@${uid}> ${vx.code(n)}`).join('  ');

  const embed = vx.card({
    client, module: 'tickets', icon: 'note',
    title: type === 'application' ? 'application closed' : 'support ticket closed', sub: `#${channelName}`,
    body: [
      vx.rows([
        ['ticket', 'ticket', vx.code(ticket?.ticketId || 'unknown')],
        ['note', 'type', vx.code(type === 'application' ? 'application' : 'support')],
        ['member', 'opened by', ticket?.userId ? `<@${ticket.userId}>` : 'unknown'],
        ['staff', 'closed by', `<@${closer.id}>`],
        ['mail', 'messages', vx.code(msgs.length)],
        people ? ['users', 'talked', people] : null,
      ]),
      '',
      htmlFile
        ? `-# ${vx.e('book')} download the file below and open it in your browser to read the whole ticket, embeds and images included`
        : `-# ${vx.e('warn')} the html transcript couldn't be made, a text copy is attached instead`,
    ],
  });

  let file = htmlFile;
  if (!file) {
    const fmt = (d) => new Date(d).toISOString().replace('T', ' ').slice(0, 19);
    const text = msgs.map((m) => `[${fmt(m.timestamp)}] ${m.author}: ${m.content}`).join('\n') || '(no messages)';
    file = new AttachmentBuilder(Buffer.from(text, 'utf-8'), { name: `transcript-${(ticket?.ticketId || channelName).replace(/[^a-z0-9-]/gi, '-')}.txt` });
  }
  await ch.send({ embeds: [embed], files: [file], allowedMentions: { parse: [] } }).catch((err) => logger.warn(`Transcript not sent: ${err.message}`));
}

// Opens the application form (after checking for an open ticket). The VN name
// rule is checked on the Roblox account once the form comes back.
// Used by the Apply button and by /apply.
async function startApplication(interaction) {
  const { guild, user } = interaction;
  const open = await existingTicketFor(guild, user.id, 'application');
  if (open) return interaction.reply({ embeds: [ui.warning('already applied', `Your application is still open: ${open}`)], ephemeral: true });
  return interaction.showModal(applicationModal());
}

// ── application modal ────────────────────────────────────────────────────────
function applicationModal() {
  const input = (id, label, placeholder, style = TextInputStyle.Short, required = true, max = 30) =>
    new ActionRowBuilder().addComponents(new TextInputBuilder()
      .setCustomId(id).setLabel(label).setPlaceholder(placeholder).setStyle(style).setRequired(required).setMaxLength(max));
  return new ModalBuilder().setCustomId('vx_application_modal').setTitle('Vexor Nation application').addComponents(
    input('roblox_username', `Roblox username (display name needs ${config.namePrefix})`, 'your @username, e.g. ToriTreat', TextInputStyle.Short, true, 20),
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
        ['gamepad', 'roblox', a.robloxId
          ? `[@${a.roblox}](https://www.roblox.com/users/${a.robloxId}/profile)`
          : `[@${a.roblox}](https://www.roblox.com/search/users?keyword=${encodeURIComponent(a.roblox)})`],
        ['id', 'display', a.displayName
          ? `${vx.code(a.displayName)} ${vx.e('yes')} ・ starts with ${config.namePrefix}`
          : `${vx.e('warn')} roblox didn't answer, staff check the display name starts with ${config.namePrefix}`],
        ['level', 'level', `${vx.code(a.levelRaw)} ${vx.e(okLevel ? 'yes' : 'no')} ・ need ${config.minLevel}+`],
        ['trophy', 'wins', `${vx.code(a.winsRaw)} ${vx.e(okWins ? 'yes' : 'no')} ・ need ${config.minWins}+`],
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
      if (!interaction.guild) return interaction.reply({ content: 'VN Bot commands only work inside the server.', ephemeral: true }).catch(() => {});
      // /apply opens a form, so it can't go through the normal (deferred) slash flow
      if (interaction.commandName === 'apply') return startApplication(interaction).catch((err) => logger.warn(`/apply failed: ${err.message}`));
      return require('../slash/handler').handle(interaction);
    }

    try {
      const { customId, user, guild, client } = interaction;
      if (global._vxInteractions.has(interaction.id)) return;
      global._vxInteractions.set(interaction.id, Date.now());
      if (!(await tryClaim(interaction.id))) return;
      if (!guild) return;
      vx.bind(client);

      // ── dropdowns ──────────────────────────────────────────────────────────
      if (interaction.isStringSelectMenu()) {
        if (customId.startsWith('vx_help:')) return require('../commands/help').onSelect(interaction);
        if (customId === 'vx_support_reason') {
          await openSupportTicket(interaction, interaction.values[0]);
          // reset the dropdown so the same option can be picked again
          await interaction.message.edit({ components: interaction.message.components }).catch(() => {});
          return;
        }
        return;
      }

      // ── buttons ────────────────────────────────────────────────────────────
      if (interaction.isButton()) {
        if (customId === 'vx_apply_open_modal') return startApplication(interaction);

        // Button from older panels. New panels use the /support dropdown.
        if (customId === 'vx_general_support') return openSupportTicket(interaction, 'other');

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
          // Rename them in the server to their Roblox @username (not their display name)
          const ticketDoc = await findTicket(interaction.channel.id);
          const robloxUser = ticketDoc?.data?.roblox
            || interaction.channel.topic?.match(/roblox @([A-Za-z0-9_]{3,20})/)?.[1] || null;
          let nickNote = 'no roblox username saved on this ticket';
          if (applicant && robloxUser) {
            nickNote = applicant.nickname === robloxUser ? `already ${vx.code(robloxUser)}`
              : await applicant.setNickname(robloxUser, `Application accepted by ${user.tag}`)
                .then(() => `set to ${vx.code(robloxUser)}`)
                .catch((e) => (applicant.id === guild.ownerId
                  ? `couldn't rename: Discord doesn't let bots rename the server owner`
                  : `couldn't rename: ${e.message}. Give VN Bot **Manage Nicknames** and put its role above theirs.`));
          }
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
              ['member', 'player', applicant ? `<@${applicant.id}>` : 'left the server'],
              ['staff', 'by', `<@${user.id}>`],
              ['shield', 'roles', roleNote],
              ['id', 'nickname', nickNote],
            ]),
          })] });
          applicant?.send({ embeds: [vx.card({
            client, module: 'applications', tone: 'green', icon: 'yes',
            title: "you're in", sub: 'your vexor nation application was accepted',
            body: '> The rest of the server is open to you now. Rep the tag.',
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
            embeds: [vx.card({ module: 'tickets', tone: 'amber', icon: 'lock', title: 'close this ticket?', sub: 'a transcript gets saved to the logs' })],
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
            embeds: [vx.card({ module: 'tickets', icon: 'loading', title: 'closing', sub: `deleting this channel ${vx.ts(Date.now() + 5000)}` })],
            components: [],
          });

          const ticket = await findTicket(interaction.channel.id);
          const htmlFile = await buildHtmlTranscript(interaction.channel, ticket);
          const all = [];
          let before;
          for (let i = 0; i < 20; i++) { // up to 2000 messages
            const page = await interaction.channel.messages.fetch({ limit: 100, before }).catch(() => null);
            if (!page?.size) break;
            all.push(...page.values());
            before = page.last().id;
            if (page.size < 100) break;
          }
          const msgs = all.filter((m) => !m.system).sort((a, b) => a.createdTimestamp - b.createdTimestamp)
            .map((m) => ({ author: m.author?.tag || 'unknown', authorId: m.author?.id, bot: !!m.author?.bot, content: m.content || (m.attachments.size ? m.attachments.map((x) => x.url).join(' ') : '[embed]'), timestamp: m.createdAt }));

          if (ticket) Object.assign(ticket, { status: 'closed', closedAt: new Date(), closedBy: user.id, transcript: msgs }), await ticket.save().catch(() => {});
          if (dbOK()) await Log.create({ action: 'ticket_close', userId: ticket?.userId ?? user.id, moderatorId: user.id, details: { ticketId: ticket?.ticketId }, guildId: guild.id }).catch(() => {});
          await sendTranscript(client, ticket, user, interaction.channel.name, msgs, guild, htmlFile);
          frozenTickets.delete(interaction.channel.id);
          setTimeout(() => interaction.channel?.delete().catch(() => {}), 5000);
          return;
        }

        // Freeze: the ticket owner can still read the channel but can't type.
        // Staff keep talking. ticket_claim/unclaim are the old button ids, kept
        // so tickets opened before this update still work.
        if (['ticket_freeze', 'ticket_unfreeze', 'ticket_claim', 'ticket_unclaim'].includes(customId)) {
          const freeze = customId === 'ticket_freeze' || customId === 'ticket_claim';
          const member = await guild.members.fetch(user.id).catch(() => null);
          if (!member || !hasAnyStaffRole(member)) return interaction.reply({ embeds: [ui.noPerm('Staff')], ephemeral: true });

          const ownerId = await ticketOwnerId(interaction.channel, client);
          if (!ownerId) return interaction.reply({ embeds: [ui.error('no owner found', 'I can\'t tell who opened this ticket.')], ephemeral: true });
          const isFrozen = frozenTickets.has(interaction.channel.id)
            || interaction.channel.permissionOverwrites.cache.get(ownerId)?.deny.has(PermissionFlagsBits.SendMessages);
          if (freeze && isFrozen) return interaction.reply({ embeds: [ui.info('already frozen', 'Press Unfreeze to let them talk again.')], ephemeral: true });
          if (!freeze && !isFrozen) return interaction.reply({ embeds: [ui.info('not frozen', 'This ticket is already open.')], ephemeral: true });

          try {
            await interaction.channel.permissionOverwrites.edit(ownerId, freeze
              ? { ViewChannel: true, ReadMessageHistory: true, SendMessages: false, AttachFiles: false, AddReactions: false }
              : { ViewChannel: true, ReadMessageHistory: true, SendMessages: true, AttachFiles: true, AddReactions: null });
          } catch (err) {
            return interaction.reply({ embeds: [ui.error('couldn\'t change permissions', `${err.message}. Give VN Bot **Manage Channels** and **Manage Roles** in the ticket category.`)], ephemeral: true });
          }
          if (freeze) frozenTickets.add(interaction.channel.id); else frozenTickets.delete(interaction.channel.id);

          const ticket = await findTicket(interaction.channel.id);
          await interaction.update({ components: [ticketRow(ticket?.type, freeze)] }).catch(() => {});
          await interaction.channel.send({ embeds: [vx.card({
            client, module: 'tickets', tone: freeze ? 'base' : 'green', icon: freeze ? 'freeze' : 'unlock',
            title: freeze ? 'ticket frozen' : 'ticket unfrozen',
            sub: freeze ? 'the owner can read this but can\'t type. staff can still talk.' : 'the owner can talk again',
            body: vx.rows([
              ['staff', freeze ? 'frozen by' : 'unfrozen by', `<@${user.id}>`],
              ['member', 'owner', `<@${ownerId}>`],
            ]),
          })], allowedMentions: { parse: [] } }).catch(() => {});
          return;
        }
        return;
      }

      // ── modals ─────────────────────────────────────────────────────────────
      if (interaction.isModalSubmit()) {
        if (customId === 'vx_application_modal') {
          await interaction.deferReply({ ephemeral: true });
          const typed = interaction.fields.getTextInputValue('roblox_username').trim().replace(/^@/, '');
          const p = config.namePrefix;
          const rbx = await applyRules.lookupRoblox(typed);
          if (rbx.status === 'not_found') {
            return interaction.editReply({ embeds: [ui.warning('roblox account not found', `I couldn't find a Roblox user called **${typed}**. Use your @username (not your display name) and apply again.`)] });
          }
          if (rbx.status === 'found' && !applyRules.hasPrefix(rbx.displayName)) {
            return interaction.editReply({ embeds: [vx.card({
              module: 'applications', tone: 'red', icon: 'no',
              title: 'application denied',
              sub: `your roblox display name needs ${p} at the start`,
              body: [
                vx.rows([
                  ['gamepad', 'roblox', `@${rbx.name}`],
                  ['id', 'now', vx.code(rbx.displayName)],
                  ['yes', 'needed', vx.code(`${p}${rbx.name}`)],
                ]),
                '',
                '> On Roblox go to **Settings > Account Info > Display Name**, change it, then apply again.',
              ],
            })] });
          }
          const roblox = rbx.status === 'found' ? rbx.name : typed;
          const robloxId = rbx.status === 'found' ? rbx.id : null;
          const displayName = rbx.status === 'found' ? rbx.displayName : null;
          const levelRaw = interaction.fields.getTextInputValue('ink_level').trim();
          const winsRaw = interaction.fields.getTextInputValue('ink_wins').trim();
          const notes = interaction.fields.getTextInputValue('proof_notes')?.trim() || '';
          const answers = {
            roblox, robloxId, levelRaw, winsRaw, notes, displayName,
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
              ['member', 'player', applicantId ? `<@${applicantId}>` : 'unknown'],
              ['staff', 'by', `<@${user.id}>`],
              ['note', 'reason', reason || 'none given'],
            ]),
          })] });
          const applicant = applicantId ? await client.users.fetch(applicantId).catch(() => null) : null;
          applicant?.send({ embeds: [vx.card({
            client, module: 'applications', tone: 'red', icon: 'no',
            title: 'application denied', sub: 'your vexor nation application didn\'t go through this time',
            body: [
              vx.rows([['note', 'reason', reason || 'none given']]),
              '',
              `> You can apply again once you hit lvl **${config.minLevel}+** and **${config.minWins}+** wins.`,
            ],
          })] }).catch(() => {});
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
