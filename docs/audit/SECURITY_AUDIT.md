# FitZone — Security Audit Report

**Scope:** Authentication, Cookies, CORS, Injection/XSS, Payment Tampering, Secrets, Dependencies

---

## 1. Security Controls Verified
- **Password Hashing:** `bcryptjs` with 12 salt rounds (`User.js:56-59`); `password` field has `select: false`.
- **JWT & HTTP-Only Cookies:** `fitzone_token` cookie is `httpOnly: true`, `path: '/'`, `sameSite: 'lax'` (for same-origin Vercel proxy), `secure: true` on HTTPS (`jwt.js:14-26`). No JWT is stored in `localStorage`.
- **NoSQL Injection / ReDoS Protections:** `mongoose.set('strictQuery', true)`, `adminController.js` escapes `$regex` search input (`line 88`), `userController.js` coerces profile fields with `String(...)`.
- **Payment Tampering Protections:** Server computes order amount in paise from MongoDB `MembershipPlan`, verifies HMAC SHA256 with `crypto.timingSafeEqual`, and confirms `captured` status + amount via `razorpay.payments.fetch()`.
- **Headers & Rate Limiting:** `helmet()` enabled; `express-rate-limit` set to 300 req / 15 min on `/api`; `trust proxy` set to `1`.
- **Secrets & `.gitignore`:** `.env`, `client/.env`, `server/.env` are excluded in `.gitignore`. Scan of `client/src/` confirmed zero exposed `RAZORPAY_KEY_SECRET`, `MONGO_URI`, or `JWT_SECRET`.

---

## 2. Security Risks & Dependency Vulnerabilities

### `BUG-009` — 2 Critical Dependency Advisories in `mongodb` Driver (`HIGH` / Dependency)
- **Source:** `server/package.json` (`mongoose@^8.9.5` → transitive `mongodb` driver).
- **Observed `npm audit --omit=dev` Output (`server/`):**
  - `GHSA-qmhq-mh7j-xr7c` (SRV validation redirect)
  - `GHSA-77w5-j825-v4qm` (Driver timeout reply exposure)
  - `GHSA-c5cf-gf4q-92vj` (OIDC `ALLOWED_HOSTS` bypass)
- **Client (`client/`):** `npm audit --omit=dev` reported **0 vulnerabilities**.
- **Remediation:** Requires breaking major upgrade to `mongoose@9.13.6` (`npm audit fix --force`) — **held pending explicit user approval**.

### CSRF Consideration
- With `SameSite=Lax` + Vercel same-origin `/api/*` proxy, state-changing `POST`/`PUT`/`PATCH`/`DELETE` requests from third-party sites do not carry the `fitzone_token` cookie. If cross-site cookies (`COOKIE_SAME_SITE=none`) are ever enabled without the proxy, an explicit CSRF token header would be required.
