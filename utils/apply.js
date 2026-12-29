'use strict';

// Clan name rule: members must have the clan prefix in their server display
// name before they can apply, e.g. VN_ToriTreat. Change NAME_PREFIX in your env.
const config = require('../config/bot');

function displayName(member, user) {
  return member?.displayName || user?.globalName || user?.username || '';
}

function hasPrefix(member, user) {
  return displayName(member, user).toLowerCase().startsWith(config.namePrefix.toLowerCase());
}

module.exports = { displayName, hasPrefix };
