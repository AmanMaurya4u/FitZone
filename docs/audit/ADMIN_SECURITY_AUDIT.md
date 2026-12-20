# FitZone — Admin Security Audit

**Audit Date:** 2026-12-20

## 1. Access Control & Privilege Escalation Prevention
- **Granular RBAC (`server/utils/rbac.js`, `server/middleware/authMiddleware.js`):** All admin endpoints are protected by `protect` + `authorize(...STAFF_ROLES)` + `requirePermission(...)`.
- **Super Admin Safeguards (`adminSecurityController.js`):** Only `super_admin` can manage roles/permissions; `super_admin` permissions cannot be stripped; at least 1 active `super_admin` is preserved.
- **Account Deletion & Status Safeguards:** Deleted accounts (`isDeleted: true`) cannot be reactivated; admin self-lockout is blocked.

## 2. Admin 2FA, Sessions & Encryption
- **TOTP 2FA (`server/utils/totp.js`):** RFC-6238 6-digit TOTP with QR enrollment (`qrcode`). Secrets are encrypted at rest via **AES-256-GCM** (`TOTP_ENCRYPTION_KEY` or `JWT_SECRET`-derived key).
- **Recovery Codes:** 8 single-use recovery codes stored as SHA-256 hashes (`twoFactorRecoveryHashes`).
- **2FA Bypass Prevention:** `login` issues a short-lived `twoFactorPending: true` `tempToken` (5m) when 2FA is enabled; `protect` middleware explicitly rejects `twoFactorPending` tokens.
- **Admin Sessions (`AdminSession.js`):** Tracks `sessionId`, IP, user-agent, `lastActivityAt`, and `isRevoked`; enforces configurable `ADMIN_IDLE_TIMEOUT_MINUTES` (default 60m) and supports individual or "Revoke All" logout.

## 3. Financial, QR & CMS Security
- **Razorpay Refunds:** Server-side `payments.refund()` in Test Mode, idempotency key, explicit `confirm: true` + `reason`, balance cap validation, and `refund.processed`/`refund.failed` webhook reconciliation.
- **QR Attendance:** HMAC-SHA256 signed payload (`uid`, `nonce`, `exp` — no PII), 120s TTL, `qrNonce` unique index for replay prevention, active membership check, and duplicate check-in prevention.
- **CMS & Exports:** `WebsiteContent` strips HTML tags and blocks non-`http(s)` URLs; CSV/Excel exports neutralize spreadsheet formula prefixes (`=`, `+`, `-`, `@`).

## 4. Dependency Audit (`npm audit --omit=dev`)
- **Server:** **0 vulnerabilities** (`found 0 vulnerabilities`).
