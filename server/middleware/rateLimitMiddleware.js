import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import RateLimitRecord from '../models/RateLimitRecord.js';

/**
 * Persistent MongoDB store for express-rate-limit with safe in-memory fallback
 * if MongoDB is temporarily disconnected.
 */
export class MongoRateLimitStore {
  constructor(prefix = 'rl') {
    this.prefix = prefix;
    this.windowMs = 15 * 60 * 1000;
    this.memoryFallback = new Map();
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  _scopedKey(key) {
    return `${this.prefix}:${key}`;
  }

  async increment(key) {
    const scoped = this._scopedKey(key);
    const now = new Date();
    const nextReset = new Date(now.getTime() + this.windowMs);

    if (mongoose.connection.readyState !== 1) {
      const existing = this.memoryFallback.get(scoped);
      if (!existing || existing.resetTime <= now) {
        const entry = { totalHits: 1, resetTime: nextReset };
        this.memoryFallback.set(scoped, entry);
        return { ...entry };
      }
      existing.totalHits += 1;
      return { ...existing };
    }

    try {
      // Reset expired record first if needed, then atomically increment
      await RateLimitRecord.deleteOne({ key: scoped, resetTime: { $lte: now } });
      const doc = await RateLimitRecord.findOneAndUpdate(
        { key: scoped },
        {
          $inc: { totalHits: 1 },
          $setOnInsert: { resetTime: nextReset },
        },
        { upsert: true, new: true }
      );
      return {
        totalHits: doc.totalHits,
        resetTime: doc.resetTime,
      };
    } catch {
      return { totalHits: 1, resetTime: nextReset };
    }
  }

  async decrement(key) {
    const scoped = this._scopedKey(key);
    if (mongoose.connection.readyState !== 1) {
      const existing = this.memoryFallback.get(scoped);
      if (existing && existing.totalHits > 0) existing.totalHits -= 1;
      return;
    }
    await RateLimitRecord.updateOne(
      { key: scoped, totalHits: { $gt: 0 } },
      { $inc: { totalHits: -1 } }
    ).catch(() => {});
  }

  async resetKey(key) {
    const scoped = this._scopedKey(key);
    this.memoryFallback.delete(scoped);
    if (mongoose.connection.readyState === 1) {
      await RateLimitRecord.deleteOne({ key: scoped }).catch(() => {});
    }
  }
}

const createLimiter = ({
  prefix,
  windowMs,
  max,
  message,
  skipSuccessfulRequests = false,
  skip,
  keyGenerator,
}) =>
  rateLimit({
    windowMs,
    max,
    skipSuccessfulRequests,
    skip,
    keyGenerator,
    standardHeaders: true,
    legacyHeaders: false,
    store: new MongoRateLimitStore(prefix),
    handler: (req, res, _next, options) => {
      const resetTime = req.rateLimit?.resetTime
        ? new Date(req.rateLimit.resetTime).getTime()
        : Date.now() + options.windowMs;
      const retryAfterSeconds = Math.max(
        1,
        Math.ceil((resetTime - Date.now()) / 1000)
      );

      res.set('Retry-After', String(retryAfterSeconds));
      console.warn(
        `[Security][RateLimit] Limit exceeded on ${req.method} ${req.originalUrl} from IP ${req.ip} (retryAfter=${retryAfterSeconds}s)`
      );

      res.status(429).json({
        success: false,
        message,
        retryAfterSeconds,
      });
    },
  });

const envNum = (name, fallback) => {
  const val = Number(process.env[name]);
  return Number.isFinite(val) && val > 0 ? val : fallback;
};

// 1. General API: 300 requests per 15 minutes (skips Razorpay webhook)
export const generalApiLimiter = createLimiter({
  prefix: 'api',
  windowMs: envNum('RATE_LIMIT_API_WINDOW_MS', 15 * 60 * 1000),
  max: envNum('RATE_LIMIT_API_MAX', 300),
  message: 'Too many requests from this IP. Please slow down and try again shortly.',
  skip: (req) => req.originalUrl.startsWith('/api/payments/webhook'),
});

// 2. Failed Login (IP-based): 5 failed attempts per 15 minutes
export const loginIpLimiter = createLimiter({
  prefix: 'login_ip',
  windowMs: envNum('RATE_LIMIT_LOGIN_WINDOW_MS', 15 * 60 * 1000),
  max: envNum('RATE_LIMIT_LOGIN_MAX', 5),
  skipSuccessfulRequests: true,
  message: 'Too many failed login attempts from this IP. Please wait before trying again.',
});

// 3. Registration: 5 requests per hour
export const registerLimiter = createLimiter({
  prefix: 'register',
  windowMs: envNum('RATE_LIMIT_REGISTER_WINDOW_MS', 60 * 60 * 1000),
  max: envNum('RATE_LIMIT_REGISTER_MAX', 5),
  message: 'Too many registration attempts from this IP. Please try again in an hour.',
});

// 4. Forgot Password: 3 requests per 30 minutes
export const forgotPasswordLimiter = createLimiter({
  prefix: 'forgot_pw',
  windowMs: envNum('RATE_LIMIT_FORGOT_WINDOW_MS', 30 * 60 * 1000),
  max: envNum('RATE_LIMIT_FORGOT_MAX', 3),
  message: 'Too many password reset requests. Please try again after 30 minutes.',
});

// 5. Change Password: 5 attempts per 15 minutes
export const changePasswordLimiter = createLimiter({
  prefix: 'change_pw',
  windowMs: envNum('RATE_LIMIT_CHANGE_PW_WINDOW_MS', 15 * 60 * 1000),
  max: envNum('RATE_LIMIT_CHANGE_PW_MAX', 5),
  skipSuccessfulRequests: true,
  message: 'Too many password change attempts. Please try again in 15 minutes.',
});

// 6. Payment Order Creation: 10 requests per 10 minutes
export const paymentOrderLimiter = createLimiter({
  prefix: 'pay_order',
  windowMs: envNum('RATE_LIMIT_PAYMENT_WINDOW_MS', 10 * 60 * 1000),
  max: envNum('RATE_LIMIT_PAYMENT_MAX', 10),
  message: 'Too many payment order requests. Please wait a few minutes before retrying.',
});

// 7. Account Deletion: 5 attempts per 15 minutes
export const deleteAccountLimiter = createLimiter({
  prefix: 'del_acct',
  windowMs: envNum('RATE_LIMIT_DELETE_WINDOW_MS', 15 * 60 * 1000),
  max: envNum('RATE_LIMIT_DELETE_MAX', 5),
  message: 'Too many account deletion attempts. Please try again in 15 minutes.',
});
