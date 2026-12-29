'use strict';

// Posting a panel again deletes the old copy the bot posted in that channel
// (found by its button or dropdown), so there's only ever one.
async function replacePanel(channel, botId, customId, payload) {
  const recent = await channel.messages.fetch({ limit: 50 }).catch(() => null);
  if (recent) {
    const old = recent.filter((m) => m.author.id === botId
      && m.components.some((row) => row.components?.some((c) => c.customId === customId)));
    for (const m of old.values()) await m.delete().catch(() => {});
  }
  return channel.send(payload);
}

module.exports = { replacePanel };
