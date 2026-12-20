import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import User from '../models/User.js';
import AdminSession from '../models/AdminSession.js';
import { login } from '../controllers/authController.js';
import { MongoRateLimitStore } from '../middleware/rateLimitMiddleware.js';

const createMockRes = () => ({
  statusCode: 200,
  headers: {},
  cookies: {},
  body: null,
  req: { secure: false, headers: {} },
  set(k, v) {
    this.headers[k] = v;
  },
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
});

describe('MongoRateLimitStore Fallback & Windowing', () => {
  it('increments, decrements, and resets keys cleanly', async () => {
    const store = new MongoRateLimitStore('test');
    store.init({ windowMs: 60000 });

    const r1 = await store.increment('1.2.3.4');
    const r2 = await store.increment('1.2.3.4');
    assert.equal(r1.totalHits, 1);
    assert.equal(r2.totalHits, 2);

    await store.decrement('1.2.3.4');
    const r3 = await store.increment('1.2.3.4');
    assert.equal(r3.totalHits, 2);

    await store.resetKey('1.2.3.4');
    const r4 = await store.increment('1.2.3.4');
    assert.equal(r4.totalHits, 1);
  });
});

describe('Account-Based Login Brute-Force Protection', () => {
  it('normalizes email case, locks after 5 failures with Retry-After, and resets on success', async () => {
    process.env.JWT_SECRET = 'test_jwt_secret_for_bruteforce_tests_64_chars';
    const origFindOne = User.findOne;
    const origCreateSession = AdminSession.create;
    AdminSession.create = async () => ({});

    let queriedEmail = '';
    const fakeUser = {
      _id: '507f1f77bcf86cd799439021',
      fullName: 'Test Admin',
      email: 'admin@fitzone.in',
      mobile: '9876543210',
      role: 'admin',
      isActive: true,
      isDeleted: false,
      failedLoginAttempts: 0,
      lockUntil: null,
      comparePassword: async (pw) => pw === 'CorrectPass123',
      save: async () => {},
    };

    User.findOne = (q) => {
      queriedEmail = q.email;
      return { select: async () => fakeUser };
    };

    try {
      // 4 wrong attempts with mixed-case email -> 401
      for (let i = 1; i <= 4; i++) {
        let errObj = null;
        await login(
          { body: { email: '  Admin@FitZone.IN ', password: 'wrong' }, ip: '10.0.0.1' },
          createMockRes(),
          (e) => {
            errObj = e;
          }
        );
        assert.equal(queriedEmail, 'admin@fitzone.in');
        assert.equal(errObj.statusCode, 401);
        assert.equal(fakeUser.failedLoginAttempts, i);
      }

      // 5th wrong attempt -> 429 + Retry-After + lockUntil set
      const res5 = createMockRes();
      await login(
        { body: { email: 'ADMIN@FITZONE.IN', password: 'wrong' }, ip: '10.0.0.2' },
        res5,
        (e) => {
          if (e) throw e;
        }
      );
      assert.equal(res5.statusCode, 429);
      assert.ok(Number(res5.headers['Retry-After']) > 0);
      assert.ok(fakeUser.lockUntil instanceof Date);

      // Even with correct password during active cooldown -> 429
      const resLocked = createMockRes();
      await login(
        { body: { email: 'admin@fitzone.in', password: 'CorrectPass123' }, ip: '10.0.0.3' },
        resLocked,
        (e) => {
          if (e) throw e;
        }
      );
      assert.equal(resLocked.statusCode, 429);

      // Simulate cooldown expiry -> correct password succeeds & resets counter
      fakeUser.lockUntil = new Date(Date.now() - 1000);
      const resOk = createMockRes();
      await login(
        { body: { email: 'admin@fitzone.in', password: 'CorrectPass123' }, ip: '10.0.0.3' },
        resOk,
        (e) => {
          if (e) throw e;
        }
      );
      assert.equal(resOk.statusCode, 200);
      assert.equal(resOk.body.success, true);
      assert.equal(fakeUser.failedLoginAttempts, 0);
      assert.equal(fakeUser.lockUntil, null);
    } finally {
      User.findOne = origFindOne;
      AdminSession.create = origCreateSession;
    }
  });
});
