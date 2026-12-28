
'use strict';

// Uploads the VN emoji set (assets/emojis) to this server.
// Skips any name that already exists, so your own uploads always win.

const fs = require('fs');
const path = require('path');
const vx = require('../utils/vx');

const DIR = path.join(__dirname, '..', 'assets', 'emojis');

async function execute(message, args = []) {
  const guild = message.guild;

  if (!guild) {
    throw new Error('This command can only be used in a server.');
  }

  const refresh = ['true', 'refresh'].includes(
    String(args[0] || '').toLowerCase()
  );

  // Immediately acknowledge the command through the existing handler.
  await message.reply({
    content: '⏳ Starting emoji setup...'
  });

  // Check directory.
  if (!fs.existsSync(DIR)) {
    throw new Error(`Emoji directory not found: ${DIR}`);
  }

  // Check permissions.
  const botMember = guild.members.me;

  if (!botMember?.permissions.has('ManageGuildExpressions')) {
    throw new Error('The bot needs the Manage Emojis and Stickers permission.');
  }

  // Fetch existing emojis.
  await guild.emojis.fetch();

  let refreshed = 0;

  // Refresh emojis previously uploaded by this bot.
  if (refresh) {
    for (const [, em] of guild.emojis.cache) {
      if (!em.name.startsWith('vx_')) continue;

      const author = await em.fetchAuthor().catch(() => null);

      if (author?.id !== message.client.user.id) continue;

      const png = path.join(DIR, `${em.name}.png`);
      const gif = path.join(DIR, `${em.name}.gif`);

      if (!fs.existsSync(png) && !fs.existsSync(gif)) continue;

      try {
        await em.delete('VN emoji refresh');
        refreshed++;
      } catch (err) {
        console.error(`Failed to refresh ${em.name}:`, err.message);
      }
    }

    await guild.emojis.fetch();
  }

  // Read emoji files.
  const files = fs.readdirSync(DIR)
    .filter(f => /\.(png|gif)$/i.test(f))
    .sort((a, b) =>
      Number(a.startsWith('vx_a_')) -
      Number(b.startsWith('vx_a_'))
    );

  if (!files.length) {
    throw new Error('No PNG or GIF files found in the emoji directory.');
  }

  const added = [];
  const skipped = [];
  const failed = [];

  let staticFull = false;
  let animatedFull = false;

  // Upload emojis.
  for (let i = 0; i < files.length; i++) {
    const f = files[i];
    const name = f.replace(/\.(png|gif)$/i, '');
    const animated = /\.gif$/i.test(f);

    // Skip existing emojis.
    if (guild.emojis.cache.some(x => x.name === name)) {
      skipped.push(name);
      continue;
    }

    // Skip if the relevant emoji slots are full.
    if (animated ? animatedFull : staticFull) {
      failed.push(`${name} (no slots)`);
      continue;
    }

    try {
      const emoji = await guild.emojis.create({
        attachment: path.join(DIR, f),
        name
      });

      added.push(emoji.name);

    } catch (err) {
      console.error(`Failed to upload ${name}:`, err);

      failed.push(`${name} (${err.message})`);

      if (/maximum|limit|quota/i.test(err.message)) {
        if (animated) {
          animatedFull = true;
        } else {
          staticFull = true;
        }
      }
    }
  }

  // Build final result.
  const output = [
    vx.rows([
      ['yes', 'added', vx.code(added.length)],
      ['arrow', 'already there', vx.code(skipped.length)],
      refresh ? ['wrench', 'refreshed', vx.code(refreshed)] : null,
      ['no', 'failed', vx.code(failed.length)]
    ]),

    added.length
      ? `\n${added.slice(0, 30).map(name =>
          guild.emojis.cache.find(x => x.name === name)?.toString() || ''
        ).filter(Boolean).join(' ')}`
      : null,

    added.length > 30
      ? `\n-# And ${added.length - 30} more...`
      : null,

    failed.length
      ? `\n-# Failed: ${failed.slice(0, 8).join(', ')}`
      : null,

    failed.some(f => /maximum|no slots|limit|quota/i.test(f))
      ? `\n${vx.e('warn')} Your server may be out of emoji slots.`
      : null
  ].filter(Boolean);

  await message.reply({
    embeds: [
      vx.card({
        module: 'setup',
        tone: failed.length ? 'amber' : 'green',
        icon: failed.length ? 'warn' : 'yes',
        title: 'emoji setup',
        sub: 'the bot uses these right away. no restart needed.',
        body: output
      })
    ]
  });
}

module.exports = { name: 'setup-emojis', execute };
