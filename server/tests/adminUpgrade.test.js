import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateBase32Secret,
  generateTotpToken,
  verifyTotpToken,
  encryptSecret,
  decryptSecret,
  generateRecoveryCodes,
  hashRecoveryCode,
} from '../utils/totp.js';
import {
  signAttendanceQrPayload,
  verifyAttendanceQrToken,
} from '../controllers/attendanceController.js';
import { authorize, requirePermission } from '../middleware/authMiddleware.js';
import { ALL_PERMISSIONS, STAFF_ROLES, getPermissionsForRole } from '../utils/rbac.js';

describe('Admin 2FA TOTP & Encryption', () => {
  it('encrypts/decrypts TOTP secret and verifies current TOTP token', () => {
    process.env.JWT_SECRET = 'admin_upgrade_test_secret_64_chars';
    const secret = generateBase32Secret();
    const encrypted = encryptSecret(secret);
    assert.notEqual(encrypted, secret);
    assert.equal(decryptSecret(encrypted), secret);

    const code = generateTotpToken(secret);
    assert.equal(verifyTotpToken(secret, code), true);
    assert.equal(verifyTotpToken(secret, '000000'), false);
  });

  it('generates and hashes single-use recovery codes', () => {
    const { plainCodes, hashedCodes } = generateRecoveryCodes(4);
    assert.equal(plainCodes.length, 4);
    assert.equal(hashedCodes.length, 4);
    assert.equal(hashRecoveryCode(plainCodes[0]), hashedCodes[0]);
  });
});

describe('QR Attendance Token Security', () => {
  it('signs and verifies QR token and rejects tampered or expired tokens', () => {
    process.env.JWT_SECRET = 'admin_upgrade_test_secret_64_chars';
    const token = signAttendanceQrPayload('507f1f77bcf86cd799439011', 120);
    const payload = verifyAttendanceQrToken(token);
    assert.equal(payload.uid, '507f1f77bcf86cd799439011');
    assert.ok(payload.nonce);

    assert.throws(() => verifyAttendanceQrToken(`${token}tampered`), {
      message: /Invalid QR code signature/i,
    });

    const expired = signAttendanceQrPayload('507f1f77bcf86cd799439011', -10);
    assert.throws(() => verifyAttendanceQrToken(expired), {
      message: /expired/i,
    });
  });
});

describe('Granular RBAC requirePermission Middleware', () => {
  it('blocks staff lacking required permission and allows super_admin', () => {
    let err1 = null;
    requirePermission('payments.refund')(
      { user: { role: 'receptionist' }, userPermissions: ['users.read'] },
      {},
      (e) => {
        err1 = e;
      }
    );
    assert.equal(err1.statusCode, 403);

    let err2 = 'unset';
    requirePermission('payments.refund')(
      { user: { role: 'super_admin' }, userPermissions: [] },
      {},
      (e) => {
        err2 = e;
      }
    );
    assert.equal(err2, undefined);
  });

  it('allows all STAFF_ROLES including super_admin in authorize() and blocks normal users (403)', () => {
    for (const role of STAFF_ROLES) {
      let err = 'unset';
      authorize(...STAFF_ROLES)({ user: { role } }, {}, (e) => {
        err = e;
      });
      assert.equal(err, undefined, `Expected ${role} to pass authorize(...STAFF_ROLES)`);
    }

    let memberErr = null;
    authorize(...STAFF_ROLES)({ user: { role: 'user' } }, {}, (e) => {
      memberErr = e;
    });
    assert.equal(memberErr.statusCode, 403);
    assert.equal(memberErr.message, 'You do not have permission to perform this action.');
  });

  it('returns all permissions for super_admin and restricts lower-level roles', async () => {
    const superPerms = await getPermissionsForRole('super_admin');
    assert.equal(superPerms.length, ALL_PERMISSIONS.length);
    for (const perm of ALL_PERMISSIONS) {
      assert.ok(superPerms.includes(perm), `Missing ${perm} for super_admin`);
    }

    let trainerAllowErr = 'unset';
    requirePermission('attendance.manage')(
      { user: { role: 'trainer' }, userPermissions: ['users.read', 'trainers.manage', 'attendance.manage'] },
      {},
      (e) => {
        trainerAllowErr = e;
      }
    );
    assert.equal(trainerAllowErr, undefined);

    let trainerDenyErr = null;
    requirePermission('roles.manage')(
      { user: { role: 'trainer' }, userPermissions: ['users.read', 'trainers.manage', 'attendance.manage'] },
      {},
      (e) => {
        trainerDenyErr = e;
      }
    );
    assert.equal(trainerDenyErr.statusCode, 403);
  });
});
