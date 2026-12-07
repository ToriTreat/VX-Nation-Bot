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
  // brand + ink game (used for the divider and application stuff only)
  logo:      ['vx_logo',           'VX'],
  circle:    ['vx_circle',         '○'],
  triangle:  ['vx_triangle',       '△'],
  square:    ['vx_square',         '□'],
  guard1:    ['vx_guard_circle',   '○'],
  guard2:    ['vx_guard_triangle', '△'],
  guard3:    ['vx_guard_square',   '□'],
  gamepad:   ['vx_gamepad',        '🎮'],

  // status
  yes:       ['vx_yes',            '✅'],
  no:        ['vx_no',             '❌'],
  warn:      ['vx_warn',           '⚠️'],
  online:    ['vx_online',         '🟢'],
  offline:   ['vx_offline',        '🔴'],
  arrow:     ['vx_arrow',          '›'],

  // general icons
  member:    ['vx_member',         '👤'],
  users:     ['vx_users',          '👥'],
  join:      ['vx_join',           '➕'],
  staff:     ['vx_staff',          '🛡️'],
  shield:    ['vx_shield',         '🛡️'],
  crown:     ['vx_crown',          '👑'],
  info:      ['vx_info',           'ℹ️'],
  help:      ['vx_help',           '❔'],
  settings:  ['vx_settings',       '⚙️'],
  wrench:    ['vx_wrench',         '🔧'],
  book:      ['vx_book',           '📖'],
  note:      ['vx_note',           '📄'],
  id:        ['vx_id',             '🪪'],
  image:     ['vx_image',          '🖼️'],
  hash:      ['vx_hash',           '#'],
  calendar:  ['vx_calendar',       '📅'],
  timeout:   ['vx_timeout',        '⏱️'],
  stats:     ['vx_stats',          '📊'],
  trophy:    ['vx_trophy',         '🏆'],
  level:     ['vx_level',          '⚡'],
  bell:      ['vx_bell',           '🔔'],
  mail:      ['vx_mail',           '✉️'],
  megaphone: ['vx_megaphone',      '📣'],
  headset:   ['vx_headset',        '🎧'],
  ticket:    ['vx_ticket',         '🎫'],
  lock:      ['vx_lock',           '🔒'],
  unlock:    ['vx_unlock',         '🔓'],
  trash:     ['vx_trash',          '🗑️'],

  // moderation
  gavel:     ['vx_gavel',          '⚖️'],
  ban:       ['vx_ban',            '🔨'],
  kick:      ['vx_kick',           '👢'],
};
