import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import { connectDB } from '../config/db.js';
import User from '../models/User.js';
import AdminSession from '../models/AdminSession.js';
import { seedRolesIfEmpty } from './rbac.js';

dotenv.config();

const parseArgs = (argv) => {
  const args = {
    currentEmail: 'admin@fitzone.com',
    newEmail: 'mauryaman917035@gmail.com',
    fullName: 'Aman Maurya',
    role: 'super_admin',
    dryRun: false,
  };
  for (const arg of argv) {
    if (arg === '--dry-run') args.dryRun = true;
    if (arg.startsWith('--current=')) args.currentEmail = arg.slice('--current='.length);
    if (arg.startsWith('--new=')) args.newEmail = arg.slice('--new='.length);
    if (arg.startsWith('--name=')) args.fullName = arg.slice('--name='.length);
  }
  return args;
};

export const runSuperAdminUpdate = async ({
  currentEmail,
  newEmail,
  fullName,
  role = 'super_admin',
  dryRun = true,
}) => {
  const curNorm = String(currentEmail || '').trim().toLowerCase();
  const newNorm = String(newEmail || '').trim().toLowerCase();

  await seedRolesIfEmpty();

  const existingTarget = await User.findOne({ email: curNorm });
  const conflictUser = await User.findOne({ email: newNorm });

  // Check unique index on users.email
  const indexes = await User.collection.indexes();
  const emailUniqueIndex = indexes.some(
    (idx) => idx.key?.email === 1 && idx.unique === true
  );

  if (conflictUser && (!existingTarget || conflictUser._id.toString() !== existingTarget._id.toString())) {
    return {
      status: 'CONFLICT',
      message: `Target email ${newNorm} is already registered to another account.`,
      conflictAccount: {
        _id: conflictUser._id.toString(),
        role: conflictUser.role,
        isActive: conflictUser.isActive,
        isDeleted: Boolean(conflictUser.isDeleted),
      },
      emailUniqueIndex,
      dryRun,
    };
  }

  if (!existingTarget) {
    return {
      status: 'NOT_FOUND',
      message: `Source account ${curNorm} was not found in MongoDB.`,
      emailUniqueIndex,
      dryRun,
    };
  }

  const activeSessions = await AdminSession.countDocuments({
    user: existingTarget._id,
    isRevoked: false,
  });

  if (dryRun) {
    return {
      status: 'READY_DRY_RUN',
      dryRun: true,
      userId: existingTarget._id.toString(),
      previous: {
        email: existingTarget.email,
        fullName: existingTarget.fullName,
        role: existingTarget.role,
        twoFactorEnabled: Boolean(existingTarget.twoFactorEnabled),
      },
      planned: {
        email: newNorm,
        fullName,
        role,
        preservePasswordHash: true,
        preserveAuditHistory: true,
        preserve2FA: true,
        sessionsToRevoke: activeSessions,
      },
      emailUniqueIndex,
    };
  }

  existingTarget.email = newNorm;
  existingTarget.fullName = fullName;
  existingTarget.role = role;
  await existingTarget.save({ validateBeforeSave: false });

  const revokeRes = await AdminSession.updateMany(
    { user: existingTarget._id, isRevoked: false },
    { $set: { isRevoked: true } }
  );

  // Update ADMIN_EMAIL and ADMIN_NAME in local server/.env if present
  const envPath = path.resolve(process.cwd(), '.env');
  let envUpdated = false;
  if (fs.existsSync(envPath)) {
    let envContent = fs.readFileSync(envPath, 'utf8');
    envContent = envContent.replace(/^ADMIN_EMAIL=.*$/m, `ADMIN_EMAIL=${newNorm}`);
    envContent = envContent.replace(/^ADMIN_NAME=.*$/m, `ADMIN_NAME=${fullName}`);
    fs.writeFileSync(envPath, envContent, 'utf8');
    envUpdated = true;
  }

  return {
    status: 'UPDATED',
    dryRun: false,
    userId: existingTarget._id.toString(),
    email: existingTarget.email,
    fullName: existingTarget.fullName,
    role: existingTarget.role,
    sessionsRevoked: revokeRes.modifiedCount || 0,
    envUpdated,
    emailUniqueIndex,
  };
};

const isDirectRun = process.argv[1] && process.argv[1].endsWith('updateSuperAdminProfile.js');
if (isDirectRun) {
  (async () => {
    const opts = parseArgs(process.argv.slice(2));
    const ok = await connectDB();
    if (!ok) {
      console.error('[SuperAdminMigration] Cannot connect to MongoDB Atlas. Ensure current IP is whitelisted.');
      process.exit(2);
    }
    try {
      const result = await runSuperAdminUpdate(opts);
      console.log(JSON.stringify(result, null, 2));
      process.exit(result.status === 'CONFLICT' || result.status === 'NOT_FOUND' ? 1 : 0);
    } catch (err) {
      console.error('[SuperAdminMigration] Error:', err.message);
      process.exit(1);
    }
  })();
}
