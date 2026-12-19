# FitZone — Deployment & Production Audit Report

**Hosting Architecture:** Frontend on **Vercel** (`client/`) | Backend on **Render** (`server/`) | Database on **MongoDB Atlas**

---

## 1. Critical Deployment Blocker

### `BUG-001` — Placeholder Render URL in `client/vercel.json` (`CRITICAL`)
- **File:** `client/vercel.json` (line 4)
- **Current Value:** `"destination": "https://YOUR-RENDER-BACKEND.onrender.com/api/:path*"`
- **Root Cause:** The `/api/:path*` same-origin rewrite in `client/vercel.json` still contains the placeholder hostname `YOUR-RENDER-BACKEND.onrender.com`. Until replaced with the actual deployed Render backend URL, all production `/api/*` requests from Vercel fail or route to a non-existent host.
- **Expected:** Valid HTTPS Render backend URL (`https://<your-service>.onrender.com/api/:path*`).

---

## 2. Deployment Configuration Checklist

### Vercel (Frontend — Root Directory: `client`)
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Environment Variables:**
  - `VITE_API_URL` = `/api` *(uses same-origin Vercel rewrite)*
  - `VITE_RAZORPAY_KEY_ID` = `rzp_test_...` *(Test Mode public key only)*
- **SPA Routing:** `/(.*) -> /index.html` is configured in `client/vercel.json` (lines 6–9) to prevent 404s on direct route refresh.

### Render (Backend — Root Directory: `server`)
- **Build Command:** `npm install`
- **Start Command:** `npm start` (`node server.js`)
- **Environment Variables:**
  - `NODE_ENV` = `production`
  - `CLIENT_URL` = `https://<your-vercel-domain>.vercel.app`
  - `MONGO_URI` = `mongodb+srv://...` *(URL-encode special characters like `@` → `%40`)*
  - `JWT_SECRET` = `<64-char-random-hex>`
  - `RAZORPAY_KEY_ID` = `rzp_test_...`
  - `RAZORPAY_KEY_SECRET` = `<test-secret>`
  - `RAZORPAY_WEBHOOK_SECRET` = `<webhook-secret>`

### MongoDB Atlas
- **Network Access:** Must allow Render's dynamic outbound IPs (`0.0.0.0/0` or Render static egress IPs) as well as your local IP for development. Currently local `GET /api/health` shows `database.connected: false` due to IP whitelist rejection.

---

## 3. Code-Level vs. Configuration Distinction
- **Configuration Issues:** `client/vercel.json` placeholder URL (`BUG-001`), Atlas IP whitelist blocking current host, missing SMTP credentials for password reset (`BUG-003`).
- **Code-Level Issues:** `server/config/db.js` lack of auto-reconnect/retry (`BUG-002`), `App.jsx` 930 kB single chunk (`BUG-005`), `AdminDashboardPage.jsx` missing `totalPayments` KPI & Plan Edit UI (`BUG-006`).
