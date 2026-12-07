const config = require('./bot');

const ROLES = {
  FOUNDER:          config.founderRoleId,
  DEVELOPER:        config.developerRoleId,
  HEAD_MANAGER:     config.headManagerRoleId,
  LEAD_ADMIN:       config.leadAdminRoleId,
  EXECUTIVE_ADMIN:  config.executiveAdminRoleId,
  HEAD_SUPPORT:     config.headSupportRoleId,
  SUPPORT:          config.supportRoleId,
  CONTENT_CREATOR:  config.contentCreatorRoleId,
  HITTER_1:         config.hitter1RoleId,
  HITTER_2:         config.hitter2RoleId,
  HITTER_3:         config.hitter3RoleId,
  BOT:              config.botRoleId,
  BOOSTER:          config.boosterRoleId,
  MEMBER:           config.memberRoleId,
};

const STAFF_ROLES = [
  ROLES.FOUNDER,
  ROLES.DEVELOPER,
  ROLES.HEAD_MANAGER,
  ROLES.LEAD_ADMIN,
  ROLES.EXECUTIVE_ADMIN,
  ROLES.HEAD_SUPPORT,
  ROLES.SUPPORT,
];

const ADMIN_ROLES = [
  ROLES.FOUNDER,
  ROLES.DEVELOPER,
  ROLES.HEAD_MANAGER,
  ROLES.LEAD_ADMIN,
  ROLES.EXECUTIVE_ADMIN,
];

function hasRole(member, roleId) {
  if (!roleId) return false;
  return member?.roles?.cache?.has(roleId) ?? false;
}

// The server owner, OWNER_ID and anyone with the Administrator permission always
// count as admin, so the bot still works before you fill in the role IDs.
function isOwner(member) {
  if (!member) return false;
  return member.id === member.guild?.ownerId || (!!config.ownerId && member.id === config.ownerId);
}

function hasAnyAdminRole(member) {
  if (!member) return false;
  if (isOwner(member)) return true;
  if (member.permissions?.has?.('Administrator')) return true;
  return ADMIN_ROLES.some(id => hasRole(member, id));
}

function hasAnyStaffRole(member) {
  if (!member) return false;
  return hasAnyAdminRole(member) || STAFF_ROLES.some(id => hasRole(member, id));
}

function getHighestStaffRole(member) {
  for (const roleId of ADMIN_ROLES) {
    if (hasRole(member, roleId)) return roleId;
  }
  for (const roleId of [ROLES.HEAD_SUPPORT, ROLES.SUPPORT]) {
    if (hasRole(member, roleId)) return roleId;
  }
  return null;
}

module.exports = {
  ROLES,
  STAFF_ROLES,
  ADMIN_ROLES,
  hasRole,
  isOwner,
  hasAnyStaffRole,
  hasAnyAdminRole,
  getHighestStaffRole,
};
