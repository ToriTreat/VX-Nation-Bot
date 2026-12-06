'use strict';

// Uploads the VX emoji set (assets/emojis) to this server.
// Skips any name that already exists, so your own uploads always win.
const fs = require('fs');
const path = require('path');
const { PermissionFlagsBits } = require('discord.js');
const ui = require('../utils/ui');
const vx = require('../utils/vx');

const DIR = path.join(__dirname, '..', 'assets', 'emojis');

async function execute(message) {
  if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    return message.reply({ embeds: [ui.noPerm('Administrator')] });
  }
  const guild = message.guild;
  await guild.emojis.fetch().catch(() => {});

  const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.png'));
  const added = [], skipped = [], failed = [];
  for (const f of files) {
    const name = f.replace(/\.png$/, '');
    if (guild.emojis.cache.some((x) => x.name === name)) { skipped.push(name); continue; }
    try {
      await guild.emojis.create({ attachment: path.join(DIR, f), name });
      added.push(name);
    } catch (err) {
      failed.push(`${name} (${err.message})`);
      if (/maximum/i.test(err.message)) break;
    }
  }

  await message.reply({ embeds: [vx.card({
    module: 'setup', tone: failed.length ? 'amber' : 'green', icon: failed.length ? 'warn' : 'yes',
    title: 'emoji setup', sub: 'the bot uses these right away. no restart needed.',
    body: [
      vx.rows([
        ['circle', 'added', vx.code(added.length)],
        ['triangle', 'already there', vx.code(skipped.length)],
        ['square', 'failed', vx.code(failed.length)],
      ]),
      added.length ? `\n${added.map((n) => guild.emojis.cache.find((x) => x.name === n)?.toString() || '').join(' ')}` : null,
      failed.length ? `\n-# ${failed.slice(0, 5).join(', ')}` : null,
    ],
    banner: false,
  })] });
}

module.exports = { name: 'setup-emojis', execute };
