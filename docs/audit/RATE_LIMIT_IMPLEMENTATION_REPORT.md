# FitZone — Advanced Rate Limiting & Brute-Force Protection Report

**Implementation Date:** 2026-12-20

---

## 1. Modified & Created Files
- [server/models/RateLimitRecord.js](../../server/models/RateLimitRecord.js) — Persistent MongoDB rate-limit counter schema with TTL auto-expiry (`resetTime`, `expires: 0`).
- [server/middleware/rateLimitMiddleware.js](../../server/middleware/rateLimitMiddleware.js) — `MongoRateLimitStore` (atomic `$inc` + safe in-memory fallback) and 7 configurable endpoint limiters returning `HTTP 429` + `Retry-After` + `retryAfterSeconds`.
- [server/models/User.js](../../server/models/User.js) — Added `failedLoginAttempts` and `lockUntil` fields.
- [server/controllers/authController.js](../../server/controllers/authController.js) — Email case/whitespace normalization (`trim().toLowerCase()`), account-based failure counter, temporary cooldown enforcement (`429` + `Retry-After`), automatic reset on successful login, and masked `[Security]` audit logs.
- [server/server.js](../../server/server.js) — Configured `trust proxy` (`TRUST_PROXY_HOPS=1`) and `generalApiLimiter` (exempting `/api/payments/webhook`).
- [server/routes/authRoutes.js](../../server/routes/authRoutes.js), [userRoutes.js](../../server/routes/userRoutes.js), [paymentRoutes.js](../../server/routes/paymentRoutes.js) — Wired endpoint-specific limiters.
- [client/src/pages/LoginPage.jsx](../../client/src/pages/LoginPage.jsx) — Added `429` / `Retry-After` countdown banner (`MM:SS`) and button lock.
- [server/.env.example](../../server/.env.example), [PRD.md](../../PRD.md), [README.md](../../README.md) — Documented all configurable environment variables and controls.
- [server/tests/rateLimitAndBruteForce.test.js](../../server/tests/rateLimitAndBruteForce.test.js) — Added regression tests.

---

## 2. Endpoint Rate Limits (Configurable via `server/.env`)

| Limiter | Endpoint | Default Window & Limit | Env Variables |
| --- | --- | --- | --- |
| `loginIpLimiter` + Account Lockout | `POST /api/auth/login` | `5` failed attempts / `15` min | `RATE_LIMIT_LOGIN_MAX`, `RATE_LIMIT_LOGIN_WINDOW_MS` |
| `registerLimiter` | `POST /api/auth/register` | `5` requests / `60` min | `RATE_LIMIT_REGISTER_MAX`, `RATE_LIMIT_REGISTER_WINDOW_MS` |
| `forgotPasswordLimiter` | `POST /api/auth/forgot-password` | `3` requests / `30` min | `RATE_LIMIT_FORGOT_MAX`, `RATE_LIMIT_FORGOT_WINDOW_MS` |
| `changePasswordLimiter` | `PUT /api/user/change-password` | `5` failed attempts / `15` min | `RATE_LIMIT_CHANGE_PW_MAX`, `RATE_LIMIT_CHANGE_PW_WINDOW_MS` |
| `paymentOrderLimiter` | `POST /api/payments/create-order` | `10` requests / `10` min | `RATE_LIMIT_PAYMENT_MAX`, `RATE_LIMIT_PAYMENT_WINDOW_MS` |
| `deleteAccountLimiter` | `DELETE /api/user/account` | `5` requests / `15` min | `RATE_LIMIT_DELETE_MAX`, `RATE_LIMIT_DELETE_WINDOW_MS` |
| `generalApiLimiter` | `/api/*` (skips `/api/payments/webhook`) | `300` requests / `15` min | `RATE_LIMIT_API_MAX`, `RATE_LIMIT_API_WINDOW_MS` |

---

## 3. Security Controls
- **Trusted Proxy Hop (`TRUST_PROXY_HOPS=1`):** Trusts only the Vercel/Render reverse proxy hop; arbitrary client `X-Forwarded-For` spoofing cannot bypass IP limits.
- **Dual IP + Account Lockout:** Prevents attackers from rotating IPs to brute-force one account, and prevents email capitalization tricks (`Admin@FitZone.IN` vs `admin@fitzone.in`).
- **Anti-Enumeration:** Early failed login attempts (`< 5`) return uniform `401 Invalid email or password.`.
- **Safe Logging:** `[Security]` logs mask emails (`ad***@fitzone.in`) and never log passwords, JWTs, or secrets.
- **Webhook Exemption:** `generalApiLimiter` skips `/api/payments/webhook` so Razorpay webhook retries are never throttled.

---

## 4. Test Results
- **Backend Unit & Regression Tests (`cd server; npm test`):** **11/11 passed** (6 suites, `4873.5 ms`), including `MongoRateLimitStore` increment/decrement/reset and `authController.login` brute-force lockout, case normalization, `Retry-After`, cooldown expiry, and counter reset on valid admin login.
- **Frontend Production Build (`cd client; npm run build`):** **Passed** (`2459` modules transformed, `38.43 s`, exit code `0`).
- **Live MongoDB Atlas Rate-Limit Persistence:** Not executed live against Atlas in this pass (local Atlas IP whitelist pending); verified via unit/regression tests and schema TTL design.

---

## 5. Deployment Instructions
1. On **Render**, add `TRUST_PROXY_HOPS=1` (and optionally override any `RATE_LIMIT_*` env vars from `server/.env.example`), then redeploy.
2. On **Vercel**, redeploy `client/` to ship the updated `LoginPage.jsx` countdown UI.
