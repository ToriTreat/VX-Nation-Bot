'use strict';

const BOT_NAME = 'VX Bot v2';
const BRAND_DOMAIN = 'VX Nation';
const BRAND_URL = process.env.BRAND_URL || ''; // optional: your clan site or invite link

function footerText(moduleName) {
  if (!moduleName) return `${BOT_NAME}  ·  ${BRAND_DOMAIN}`;
  return `${BOT_NAME}  ·  ${BRAND_DOMAIN}  ·  ${String(moduleName).toUpperCase()}`;
}

function requesterTag(user) {
  if (!user) return 'Unknown';
  return user.tag || user.username || `User#${user.discriminator || '0000'}`;
}

module.exports = { BOT_NAME, BRAND_DOMAIN, BRAND_URL, footerText, requesterTag };
