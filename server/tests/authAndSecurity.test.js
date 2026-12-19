import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { getCookieOptions, signToken } from '../utils/jwt.js';
import { normalizeIndianMobile } from '../utils/phone.js';

describe('Cookie & JWT Regression Tests', () => {
  it('sets httpOnly, path=/, and lax sameSite for same-origin proxy over HTTPS', () => {
    const opts = getCookieOptions({
      secure: false,
      headers: { 'x-forwarded-proto': 'https' },
    });
    assert.equal(opts.httpOnly, true);
    assert.equal(opts.path, '/');
    assert.equal(opts.secure, true);
    assert.equal(opts.sameSite, 'lax');
  });

  it('signs and verifies JWT and rejects expired tokens', () => {
    process.env.JWT_SECRET = 'regression_test_secret_64_chars_long_1234567890';
    const token = signToken('507f1f77bcf86cd799439011');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    assert.equal(decoded.id, '507f1f77bcf86cd799439011');

    const expired = jwt.sign({ id: '507f1f77bcf86cd799439011' }, process.env.JWT_SECRET, {
      expiresIn: -10,
    });
    assert.throws(() => jwt.verify(expired, process.env.JWT_SECRET), {
      name: 'TokenExpiredError',
    });
  });

  it('normalizes Indian mobile numbers to +91XXXXXXXXXX without duplicate prefixes', () => {
    assert.equal(normalizeIndianMobile('9876543210'), '+919876543210');
    assert.equal(normalizeIndianMobile('+919876543210'), '+919876543210');
    assert.equal(normalizeIndianMobile('919876543210'), '+919876543210');
    assert.equal(normalizeIndianMobile('09876543210'), '+919876543210');
    assert.equal(normalizeIndianMobile('+91 98765 43210'), '+919876543210');
  });
});
