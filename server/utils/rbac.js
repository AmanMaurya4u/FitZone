import Role from '../models/Role.js';

export const ALL_PERMISSIONS = [
  'users.read',
  'users.update',
  'users.suspend',
  'memberships.manage',
  'memberships.extend',
  'payments.read',
  'payments.refund',
  'trainers.manage',
  'attendance.manage',
  'content.manage',
  'notifications.manage',
  'reports.export',
  'roles.manage',
  'audit.read',
  'security.manage',
];

export const STAFF_ROLES = ['super_admin', 'admin', 'manager', 'trainer', 'receptionist'];

export const DEFAULT_ROLES = [
  {
    name: 'super_admin',
    label: 'Super Admin',
    description: 'Full unrestricted platform, role, and security control.',
    permissions: [...ALL_PERMISSIONS],
    isSystem: true,
  },
  {
    name: 'admin',
    label: 'Admin',
    description: 'Full operational, financial, refund, and club management access.',
    permissions: ALL_PERMISSIONS.filter((p) => p !== 'roles.manage'),
    isSystem: true,
  },
  {
    name: 'manager',
    label: 'Club Manager',
    description: 'Manage members, plans, trainers, attendance, CMS, and reports.',
    permissions: [
      'users.read',
      'users.update',
      'memberships.manage',
      'memberships.extend',
      'payments.read',
      'trainers.manage',
      'attendance.manage',
      'content.manage',
      'notifications.manage',
      'reports.export',
    ],
    isSystem: true,
  },
  {
    name: 'trainer',
    label: 'Trainer',
    description: 'View assigned members and manage schedules & attendance.',
    permissions: ['users.read', 'trainers.manage', 'attendance.manage'],
    isSystem: true,
  },
  {
    name: 'receptionist',
    label: 'Receptionist',
    description: 'Front-desk check-in attendance, member lookup, and enquiries.',
    permissions: ['users.read', 'memberships.manage', 'attendance.manage', 'payments.read'],
    isSystem: true,
  },
  {
    name: 'user',
    label: 'Member',
    description: 'Standard FitZone gym member.',
    permissions: [],
    isSystem: true,
  },
];

export const getPermissionsForRole = async (roleName) => {
  const normalized = String(roleName || 'user').toLowerCase();
  if (normalized === 'super_admin') {
    return [...ALL_PERMISSIONS];
  }
  const dbRole = await Role.findOne({ name: normalized }).lean().catch(() => null);
  if (dbRole) return dbRole.permissions || [];
  const fallback = DEFAULT_ROLES.find((r) => r.name === normalized);
  return fallback ? fallback.permissions : [];
};

/**
 * Safely seeds missing system roles and ensures existing system roles
 * receive any newly added default permissions without overwriting custom edits.
 */
export const syncSystemRolePermissions = async () => {
  for (const r of DEFAULT_ROLES) {
    await Role.updateOne(
      { name: r.name },
      { $setOnInsert: r },
      { upsert: true }
    );
    if (r.name === 'super_admin') {
      await Role.updateOne(
        { name: 'super_admin' },
        { $addToSet: { permissions: { $each: ALL_PERMISSIONS } } }
      );
    }
  }
};

export const seedRolesIfEmpty = async () => {
  await syncSystemRolePermissions();
};
