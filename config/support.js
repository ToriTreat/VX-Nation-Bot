'use strict';

// Support ticket reasons, used by the support panel dropdown you already posted.
// Edit freely: [value, label, description, emoji slot]
// Keep the values the same so the old panel keeps working.
module.exports = {
  REASONS: [
    ['question', 'General question', 'Anything about the clan or server', 'help'],
    ['report',   'Report a player',  'Someone breaking the rules',         'gavel'],
    ['staff',    'Staff issue',      'A problem with a staff member',      'shield'],
    ['other',    'Something else',   'Anything that doesn\'t fit above',   'note'],
  ],
};
