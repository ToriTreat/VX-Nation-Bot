const express = require('express');
const config = require('../config/bot');
const logger = require('../utils/logger');

// Small health server so hosts (Railway, Render, etc.) can keep the bot alive.
function startServer() {
  const app = express();
  app.get('/', (req, res) => res.send('VX Bot v2 is online.'));
  app.get('/health', (req, res) => {
    res.json({ status: 'online', bot: 'VX Bot v2', timestamp: new Date().toISOString() });
  });
  app.listen(config.port, () => logger.info(`Health server running on port ${config.port}`));
}

module.exports = { startServer };
