# FitZone — Backend Audit Report

**Scope:** `server/server.js`, `server/config/*`, `server/controllers/*`, `server/middleware/*`, `server/routes/*`, `server/utils/*`, `server/validators/*`

---

## 1. Confirmed Backend Bugs & Findings

### `BUG-002` — No Automatic MongoDB Reconnection / Retry Loop (`HIGH`)
- **File:** `server/config/db.js` (lines 6–34)
- **Root Cause:** `connectDB()` runs once at server startup. If MongoDB Atlas is temporarily unreachable at boot (network blip or IP whitelist delay), `isConnected` remains `false` permanently (`503 Database is not connected`) until the Node process is manually restarted. Additionally, `isConnected` does not listen to Mongoose `'connected'` / `'disconnected'` events.
- **Steps to Reproduce:** Start `server.js` while Atlas is unreachable, then whitelist IP — `/api/health` continues returning `database.connected: false`.
- **Recommended Fix:** Attach `mongoose.connection.on('connected' | 'disconnected')` listeners, derive `getDBStatus().connected` directly from `mongoose.connection.readyState === 1`, and add exponential-backoff retry on startup failure.

### `BUG-003` — Forgot Password Does Not Send Production Emails (`HIGH`)
- **File:** `server/controllers/authController.js` (lines 66–89)
- **Root Cause:** `forgotPassword` generates and hashes the reset token in MongoDB and logs `resetUrl` to stdout (`console.log`), returning `devResetToken` only in `development`. In `NODE_ENV=production`, no email provider (Nodemailer/Resend/SendGrid) is wired, so users cannot receive reset links.
- **Recommended Fix:** Integrate Nodemailer/SMTP (configured via `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` in `.env`) to deliver reset links in production.

### `BUG-004` — Admin `getUsers` / `getMemberships` / `getPayments` Lack Pagination (`MEDIUM`)
- **File:** `server/controllers/adminController.js` (lines 83–140)
- **Root Cause:** Queries return unbounded arrays via `.find(filter)`. Under large datasets, response payloads and memory usage grow linearly.
- **Recommended Fix:** Add optional `page` and `limit` query parameters with sensible defaults (e.g., `limit=50`).

---

## 2. Verified Working Backend Controls
- **Razorpay Order & Verification (`server/controllers/paymentController.js`):**
  - Prices are fetched strictly from `MembershipPlan` in MongoDB and converted to paise (`Math.round(plan.price * 100)`).
  - Signature verification uses `crypto.timingSafeEqual` on HMAC-SHA256 (`order_id|payment_id`).
  - `razorpay.payments.fetch(razorpay_payment_id)` validates `order_id`, `amount`, `currency === 'INR'`, and `status === 'captured'` before activating membership.
  - Webhook (`POST /api/payments/webhook`) uses `express.raw({ type: 'application/json' })` before `express.json()` and verifies `x-razorpay-signature` with `crypto.timingSafeEqual`.
- **RBAC & Validation:** `protect` + `authorize('admin')` protect all `/api/admin/*` routes; `express-validator` validates registration, login, password reset, password change, and enquiries.
