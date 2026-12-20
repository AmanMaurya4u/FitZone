import dotenv from 'dotenv';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import { seedRolesIfEmpty } from './rbac.js';

dotenv.config();

const parseArgs = (argv) => {
  const args = { email: process.env.SUPER_ADMIN_EMAIL || '', dryRun: false };
  for (const arg of argv) {
    if (arg === '--dry-run') args.dryRun = true;
    if (arg.startsWith('--email=')) args.email = arg.slice('--email='.length);
  }
  return args;
};

export const promoteAdminToSuperAdmin = async ({ email, dryRun = false }) => {
  const normalized = String(email || '').trim().toLowerCase();
  if (!normalized) {
    throw new Error('Target admin email is required (--email=<email> or SUPER_ADMIN_EMAIL).');
  }

  await seedRolesIfEmpty();

  const user = await User.findOne({ email: normalized });
  if (!user) {
    throw new Error(`No user found with email: ${normalized}`);
  }
  if (user.isDeleted || !user.isActive) {
    throw new Error(`Cannot promote inactive or deleted account: ${normalized}`);
  }
  if (!['admin', 'super_admin'].includes(user.role)) {
    throw new Error(
      `Refusing privilege escalation: ${normalized} has role '${user.role}', expected 'admin'.`
    );
  }

  if (user.role === 'super_admin') {
    return { changed: false, dryRun, email: normalized, role: 'super_admin' };
  }

  if (dryRun) {
    return { changed: true, dryRun: true, email: normalized, previousRole: user.role, nextRole: 'super_admin' };
  }

  user.role = 'super_admin';
  await user.save({ validateBeforeSave: false });
  return { changed: true, dryRun: false, email: normalized, previousRole: 'admin', nextRole: 'super_admin' };
};

const isDirectRun = process.argv[1] && process.argv[1].endsWith('migrateSuperAdmin.js');
if (isDirectRun) {
  (async () => {
    const { email, dryRun } = parseArgs(process.argv.slice(2));
    const ok = await connectDB();
    if (!ok) {
      console.error('[Migration] Database connection failed. Check MONGO_URI.');
      process.exit(1);
    }
    try {
      const result = await promoteAdminToSuperAdmin({ email, dryRun });
      console.log('[Migration] Result:', JSON.stringify(result));
      process.exit(0);
    } catch (err) {
      console.error('[Migration] Error:', err.message);
      process.exit(1);
    }
  })();
}
