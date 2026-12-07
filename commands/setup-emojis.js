'use strict';

// Uploads the VX emoji set (assets/emojis) to this server.
// Skips any name that already exists, so your own uploads always win.
const fs = require('fs');
const path = require('path');
const ui = require('../utils/ui');
const vx = require('../utils/vx');

const DIR = path.join(__dirname, '..', 'assets', 'emojis');

async function execute(message, args = []) {
  const guild = message.guild;
  const refresh = String(args[0] || '').toLowerCase() === 'true' || String(args[0] || '').toLowerCase() === 'refresh';
  await guild.emojis.fetch().catch(() => {});

  // refresh: swap out emojis the bot uploaded earlier for the newest versions.
  // Emojis you uploaded yourself are never touched.
  let refreshed = 0;
  if (refresh) {
    for (const [, em] of guild.emojis.cache) {
      if (!em.name.startsWith('vx_')) continue;
      const author = await em.fetchAuthor().catch(() => null);
      if (author?.id !== message.client.user.id) continue;
      if (!fs.existsSync(path.join(DIR, `${em.name}.png`))) continue;
      await em.delete('VX emoji refresh').then(() => refreshed++).catch(() => {});
    }
    await guild.emojis.fetch().catch(() => {});
  }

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
        ['yes', 'added', vx.code(added.length)],
        ['arrow', 'already there', vx.code(skipped.length)],
        refresh ? ['wrench', 'refreshed', vx.code(refreshed)] : null,
        ['no', 'failed', vx.code(failed.length)],
      ]),
      added.length ? `\n${added.map((n) => guild.emojis.cache.find((x) => x.name === n)?.toString() || '').join(' ')}` : null,
      failed.length ? `\n-# ${failed.slice(0, 5).join(', ')}` : null,
      failed.some((f) => /maximum/i.test(f)) ? `\n${vx.e('warn')} Your server is out of emoji slots. Delete a few you don't use and run it again.` : null,
    ],
    banner: false,
  })] });
}

module.exports = { name: 'setup-emojis', execute };
