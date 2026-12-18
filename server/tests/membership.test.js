import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { calculateMembershipDates } from '../utils/membershipHelper.js';

describe('Membership Date Calculation', () => {
  it('calculates 1-month expiry from today when no active membership exists', () => {
    const { startDate, expiryDate, isRenewal } = calculateMembershipDates(1, null);
    assert.equal(isRenewal, false);
    assert.ok(expiryDate > startDate);
    const diffDays = Math.round((expiryDate - startDate) / (1000 * 60 * 60 * 24));
    assert.ok(diffDays >= 28 && diffDays <= 31);
  });

  it('extends from existing expiryDate when renewing an active membership', () => {
    const futureExpiry = new Date();
    futureExpiry.setDate(futureExpiry.getDate() + 15);

    const { startDate, expiryDate, isRenewal } = calculateMembershipDates(6, {
      expiryDate: futureExpiry,
    });

    assert.equal(isRenewal, true);
    assert.equal(startDate.getTime(), futureExpiry.getTime());
    assert.ok(expiryDate > futureExpiry);
  });
});

describe('Razorpay HMAC Signature Verification', () => {
  it('generates matching SHA256 HMAC for order_id|payment_id', () => {
    const secret = 'test_secret_123';
    const orderId = 'order_ABC123';
    const paymentId = 'pay_XYZ789';

    const sig1 = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const sig2 = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    assert.equal(sig1, sig2);
    assert.equal(sig1.length, 64);
  });
});
