import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import Role from '../models/Role.js';
import Coupon from '../models/Coupon.js';
import Payment from '../models/Payment.js';
import { promoteAdminToSuperAdmin } from '../utils/migrateSuperAdmin.js';
import {
  reserveCouponSlot,
  settleCouponOnCapture,
  releaseCouponReservation,
} from '../controllers/paymentController.js';

describe('Super Admin Idempotent Migration', () => {
  it('supports dry-run, rejects non-admin escalation, and is idempotent', async () => {
    const origRoleUpdate = Role.updateOne;
    const origFindOne = User.findOne;
    Role.updateOne = async () => ({ acknowledged: true });

    try {
      // 1. Refuse promoting a regular member
      User.findOne = async () => ({
        email: 'member@fitzone.in',
        role: 'user',
        isActive: true,
        isDeleted: false,
      });
      await assert.rejects(
        () => promoteAdminToSuperAdmin({ email: 'member@fitzone.in', dryRun: false }),
        /Refusing privilege escalation/i
      );

      // 2. Dry-run for existing admin does not call save()
      let saved = false;
      const adminDoc = {
        email: 'admin@fitzone.com',
        role: 'admin',
        isActive: true,
        isDeleted: false,
        save: async () => {
          saved = true;
        },
      };
      User.findOne = async () => adminDoc;

      const dry = await promoteAdminToSuperAdmin({
        email: 'Admin@FitZone.com',
        dryRun: true,
      });
      assert.equal(dry.changed, true);
      assert.equal(dry.dryRun, true);
      assert.equal(saved, false);

      // 3. Apply promotion, then re-run idempotently
      const applied = await promoteAdminToSuperAdmin({
        email: 'admin@fitzone.com',
        dryRun: false,
      });
      assert.equal(applied.changed, true);
      assert.equal(adminDoc.role, 'super_admin');
      assert.equal(saved, true);

      const second = await promoteAdminToSuperAdmin({
        email: 'admin@fitzone.com',
        dryRun: false,
      });
      assert.equal(second.changed, false);
      assert.equal(second.role, 'super_admin');
    } finally {
      Role.updateOne = origRoleUpdate;
      User.findOne = origFindOne;
    }
  });
});

describe('Concurrent Coupon Reservation & Idempotent Settlement', () => {
  it('allows only 1 reservation under concurrent requests for usageLimit=1', async () => {
    const origCouponFindAndUpdate = Coupon.findOneAndUpdate;
    const state = { usedCount: 0, reservedCount: 0, usageLimit: 1 };

    Coupon.findOneAndUpdate = async () => {
      if (state.usedCount + state.reservedCount >= state.usageLimit) {
        return null;
      }
      state.reservedCount += 1;
      return { code: 'ONEONLY', ...state };
    };

    try {
      const results = await Promise.allSettled([
        reserveCouponSlot('ONEONLY'),
        reserveCouponSlot('ONEONLY'),
      ]);
      const fulfilled = results.filter((r) => r.status === 'fulfilled');
      const rejected = results.filter((r) => r.status === 'rejected');
      assert.equal(fulfilled.length, 1);
      assert.equal(rejected.length, 1);
      assert.equal(state.reservedCount, 1);
    } finally {
      Coupon.findOneAndUpdate = origCouponFindAndUpdate;
    }
  });

  it('settles coupon once across concurrent verify + webhook and releases on failure', async () => {
    const origPayFindUpdate = Payment.findOneAndUpdate;
    const origCouponUpdate = Coupon.updateOne;

    const payState = { _id: 'p1', couponCode: 'FIT10', couponReserved: true, couponSettled: false };
    const couponState = { usedCount: 0, reservedCount: 1 };

    Payment.findOneAndUpdate = async (filter, update) => {
      if (filter.couponSettled?.$ne === true && payState.couponSettled) return null;
      Object.assign(payState, update.$set);
      return { ...payState };
    };
    Coupon.updateOne = async (_filter, update) => {
      if (update.$inc?.usedCount) couponState.usedCount += update.$inc.usedCount;
      if (update.$inc?.reservedCount) couponState.reservedCount += update.$inc.reservedCount;
    };

    try {
      // Simulate concurrent verifyPayment + webhook capture
      const [s1, s2] = await Promise.all([
        settleCouponOnCapture({ ...payState }),
        settleCouponOnCapture({ ...payState }),
      ]);
      assert.equal(Number(s1) + Number(s2), 1);
      assert.equal(couponState.usedCount, 1);
      assert.equal(couponState.reservedCount, 0);

      // Simulate failed order releasing reservation
      payState.couponReserved = true;
      payState.couponSettled = false;
      couponState.reservedCount = 1;
      const rel = await releaseCouponReservation({ ...payState });
      assert.equal(rel, true);
      assert.equal(couponState.reservedCount, 0);
    } finally {
      Payment.findOneAndUpdate = origPayFindUpdate;
      Coupon.updateOne = origCouponUpdate;
    }
  });
});
