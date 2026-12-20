import crypto from 'crypto';
import QRCode from 'qrcode';

const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export const generateBase32Secret = (byteLength = 20) => {
  const bytes = crypto.randomBytes(byteLength);
  let secret = '';
  let bits = 0;
  let value = 0;
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      secret += BASE32_CHARS[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    secret += BASE32_CHARS[(value << (5 - bits)) & 31];
  }
  return secret;
};

const base32ToBuffer = (base32) => {
  const clean = String(base32 || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out = [];
  for (const ch of clean) {
    const idx = BASE32_CHARS.indexOf(ch);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return Buffer.from(out);
};

export const generateTotpToken = (secret, timeStepOffset = 0, stepSeconds = 30) => {
  const key = base32ToBuffer(secret);
  const counter = Math.floor(Date.now() / 1000 / stepSeconds) + timeStepOffset;
  const buf = Buffer.alloc(8);
  buf.writeBigUInt64BE(BigInt(counter));
  const hmac = crypto.createHmac('sha1', key).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return String(code % 1000000).padStart(6, '0');
};

export const verifyTotpToken = (secret, token, window = 1) => {
  const clean = String(token || '').trim();
  if (!/^\d{6}$/.test(clean)) return false;
  for (let offset = -window; offset <= window; offset++) {
    const expected = generateTotpToken(secret, offset);
    if (crypto.timingSafeEqual(Buffer.from(clean), Buffer.from(expected))) {
      return true;
    }
  }
  return false;
};

const getEncryptionKey = () => {
  const raw = process.env.TOTP_ENCRYPTION_KEY || process.env.JWT_SECRET || 'fitzone-fallback-dev-key';
  return crypto.createHash('sha256').update(raw).digest();
};

export const encryptSecret = (plainText) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plainText, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString('hex')}:${tag.toString('hex')}:${encrypted.toString('hex')}`;
};

export const decryptSecret = (payload) => {
  const [ivHex, tagHex, encHex] = String(payload || '').split(':');
  if (!ivHex || !tagHex || !encHex) return '';
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(ivHex, 'hex')
  );
  decipher.setAuthTag(Buffer.from(tagHex, 'hex'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(encHex, 'hex')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
};

export const generateRecoveryCodes = (count = 8) => {
  const plainCodes = [];
  const hashedCodes = [];
  for (let i = 0; i < count; i++) {
    const code = `${crypto.randomBytes(2).toString('hex').toUpperCase()}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;
    plainCodes.push(code);
    hashedCodes.push(crypto.createHash('sha256').update(code).digest('hex'));
  }
  return { plainCodes, hashedCodes };
};

export const hashRecoveryCode = (code) =>
  crypto.createHash('sha256').update(String(code || '').trim().toUpperCase()).digest('hex');

export const buildTotpQrDataUrl = async ({ email, secret }) => {
  const otpauth = `otpauth://totp/FitZone:${encodeURIComponent(
    email
  )}?secret=${secret}&issuer=FitZone&algorithm=SHA1&digits=6&period=30`;
  return QRCode.toDataURL(otpauth);
};
