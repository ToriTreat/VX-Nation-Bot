const mongoose = require('mongoose');

// Per-server settings set with /config. Anything left empty falls back to .env.
const guildConfigSchema = new mongoose.Schema({
  guildId: { type: String, unique: true, required: true },
  settings: { type: Object, default: {} },
});

module.exports = mongoose.model('GuildConfig', guildConfigSchema);
