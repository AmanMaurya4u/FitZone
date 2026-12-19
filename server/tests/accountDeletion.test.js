import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import Membership from '../models/Membership.js';
import Payment from '../models/Payment.js';
import FitnessLog from '../models/FitnessLog.js';
import { deleteMyAccount } from '../controllers/userController.js';

const createMockRes = () => {
  const res = {
    statusCode: 200,
    body: null,
    cookies: {},
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    cookie(name, val, opts) {
      this.cookies[name] = { val, opts };
      return this;
    },
  };
  return res;
};

describe('Self-Service Account Deletion Controller', () => {
  it('blocks administrator accounts from self-deletion (403)', async () => {
    const origFindById = User.findById;
    User.findById = () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439011',
        role: 'admin',
        isDeleted: false,
      }),
    });

    let caughtErr = null;
    try {
      await deleteMyAccount(
        { user: { _id: '507f1f77bcf86cd799439011' }, body: { currentPassword: 'pass' } },
        createMockRes(),
        (err) => {
          caughtErr = err;
        }
      );
      assert.equal(caughtErr.statusCode, 403);
      assert.match(caughtErr.message, /Administrator accounts/i);
    } finally {
      User.findById = origFindById;
    }
  });

  it('blocks deletion when user has a pending payment (409)', async () => {
    const origFindById = User.findById;
    const origExists = Payment.exists;
    User.findById = () => ({
      select: async () => ({
        _id: '507f1f77bcf86cd799439012',
        role: 'user',
        isDeleted: false,
        comparePassword: async () => true,
      }),
    });
    Payment.exists = async () => ({ _id: 'pay1' });

    let caughtErr = null;
    try {
      await deleteMyAccount(
        { user: { _id: '507f1f77bcf86cd799439012' }, body: { currentPassword: 'pass' } },
        createMockRes(),
        (err) => {
          caughtErr = err;
        }
      );
      assert.equal(caughtErr.statusCode, 409);
      assert.match(caughtErr.message, /pending payment/i);
    } finally {
      User.findById = origFindById;
      Payment.exists = origExists;
    }
  });

  it('anonymizes user PII, clears fitness logs, cancels active memberships, and clears cookie', async () => {
    const origFindById = User.findById;
    const origExists = Payment.exists;
    const origMUpdate = Membership.updateMany;
    const origFDelete = FitnessLog.deleteMany;

    let savedOpts = null;
    let fitnessDeleted = false;
    let membershipCancelled = false;

    const fakeUser = {
      _id: '507f1f77bcf86cd799439013',
      role: 'user',
      fullName: 'Test Member',
      email: 'member@fitzone.in',
      mobile: '9876543210',
      razorpayCustomerId: 'cust_123',
      isActive: true,
      isDeleted: false,
      comparePassword: async () => true,
      save: async (opts) => {
        savedOpts = opts;
      },
    };

    User.findById = () => ({ select: async () => fakeUser });
    Payment.exists = async () => null;
    Membership.updateMany = async (_filter, update) => {
      if (update?.$set?.status === 'cancelled') membershipCancelled = true;
    };
    FitnessLog.deleteMany = async () => {
      fitnessDeleted = true;
    };

    const res = createMockRes();
    try {
      await deleteMyAccount(
        {
          user: { _id: fakeUser._id },
          body: { currentPassword: 'Password123', confirmation: 'DELETE' },
          headers: {},
        },
        res,
        (err) => {
          if (err) throw err;
        }
      );

      assert.equal(res.statusCode, 200);
      assert.equal(res.body.success, true);
      assert.equal(fakeUser.isActive, false);
      assert.equal(fakeUser.isDeleted, true);
      assert.equal(fakeUser.fullName, 'Deleted Member');
      assert.equal(fakeUser.razorpayCustomerId, '');
      assert.match(fakeUser.email, /@deleted\.fitzone\.local$/);
      assert.equal(savedOpts?.validateBeforeSave, false);
      assert.equal(fitnessDeleted, true);
      assert.equal(membershipCancelled, true);
      assert.equal(res.cookies.fitzone_token.val, '');
    } finally {
      User.findById = origFindById;
      Payment.exists = origExists;
      Membership.updateMany = origMUpdate;
      FitnessLog.deleteMany = origFDelete;
    }
  });
});
