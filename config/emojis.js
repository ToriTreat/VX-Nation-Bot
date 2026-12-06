'use strict';

// VX Nation emoji slots.
//
// Every slot looks for a server emoji with the name on the left (e.g. vx_yes).
// Run /setup-emojis once and the bot uploads its own VX set from assets/emojis.
// Want your own? Upload an emoji to the server with the same name and the bot
// uses yours instead. You can also paste a full emoji here, e.g.
//   yes: '<a:mytick:123456789012345678>'
// Until an emoji exists, the plain fallback on the right is shown.

module.exports = {
  logo:     ['vx_logo',           'VX'],
  circle:   ['vx_circle',         '○'],
  triangle: ['vx_triangle',       '△'],
  square:   ['vx_square',         '□'],
  arrow:    ['vx_arrow',          '›'],
  yes:      ['vx_yes',            '✅'],
  no:       ['vx_no',             '❌'],
  warn:     ['vx_warn',           '⚠️'],
  online:   ['vx_online',         '🟢'],
  offline:  ['vx_offline',        '🔴'],
  guard1:   ['vx_guard_circle',   '○'],
  guard2:   ['vx_guard_triangle', '△'],
  guard3:   ['vx_guard_square',   '□'],
  ticket:   ['vx_ticket',         '🎫'],
  lock:     ['vx_lock',           '🔒'],
  member:   ['vx_member',         '👤'],
  staff:    ['vx_staff',          '🛡️'],
  ban:      ['vx_ban',            '🔨'],
  timeout:  ['vx_timeout',        '⏱️'],
  note:     ['vx_note',           '📄'],
  crown:    ['vx_crown',          '👑'],
};
