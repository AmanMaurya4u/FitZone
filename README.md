# FitZone — Gym Membership Management Platform

A full-stack MERN (MongoDB Atlas, Express, React + Vite, Node.js) gym membership management platform with a Black (`#0A0A0A`) & Neon Green (`#C6FF00`) athletic aesthetic, JWT HTTP-only cookie authentication, Razorpay Test Mode checkout & signature verification, automated membership lifecycle tracking, PDF payment receipts, and an Admin Analytics Dashboard.

---

## Project Structure

```
FitZone/
├── client/                 # React + Vite + Tailwind CSS frontend
│   ├── src/
│   │   ├── components/     # Navbar, Footer, PlanCard, BMICalculatorWidget, ProtectedRoute
│   │   ├── context/        # AuthContext (HTTP-only cookie session)
│   │   ├── data/           # Static marketing content & FAQs
│   │   ├── layouts/        # MainLayout
│   │   ├── pages/          # 18+ pages (Public, Auth, Checkout, Payment Status, User & Admin Dashboards)
│   │   └── services/       # Axios API client
│   └── .env.example
├── server/                 # Node.js + Express + Mongoose backend
│   ├── config/             # db.js, razorpay.js
│   ├── controllers/        # auth, public, user, payment, admin
│   ├── middleware/         # authMiddleware, errorMiddleware, validateMiddleware
│   ├── models/             # User, MembershipPlan, Membership, Payment, Trainer, Gallery, Enquiry
│   ├── routes/             # REST API routes
│   ├── tests/              # Node test suite
│   ├── utils/              # jwt, seed, membershipHelper, receiptGenerator (PDFKit)
│   ├── validators/         # express-validator rules
│   └── .env.example
├── docs/
│   └── CONFIGURATION_GUIDE.md
├── TASKS.md
└── README.md
```

---

## Membership Plans (INR)

| Plan | Duration | Price | Notes |
| --- | --- | --- | --- |
| Monthly Membership | 1 Month | ₹499 | Flexible 1-month pass |
| Half-Yearly Membership | 6 Months | ₹2,994 | **Recommended** badge |
| Yearly Membership | 12 Months | ₹5,988 | Full-year elite pass |

---

## Local Setup & Installation

### 1. Prerequisites
- Node.js 18+ (tested on v24.15.0)
- MongoDB Atlas account ([setup guide](docs/CONFIGURATION_GUIDE.md))
- Razorpay Test Mode API keys ([setup guide](docs/CONFIGURATION_GUIDE.md))

### 2. Configure Environment Variables

**Backend (`server/.env`):**
Copy `server/.env.example` to `server/.env` and fill in your credentials:
```bash
cp server/.env.example server/.env
```
Required values:
- `MONGO_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — Strong random string (64+ chars)
- `RAZORPAY_KEY_ID` — Razorpay Test Key ID (`rzp_test_...`)
- `RAZORPAY_KEY_SECRET` — Razorpay Test Key Secret (never exposed to frontend)
- `RAZORPAY_WEBHOOK_SECRET` — Razorpay Webhook Secret

**Frontend (`client/.env`):**
Copy `client/.env.example` to `client/.env`:
```bash
cp client/.env.example client/.env
```
Required values:
- `VITE_API_URL=/api` *(uses Vite dev proxy locally and `client/vercel.json` same-origin rewrite on Vercel)*
- `VITE_RAZORPAY_KEY_ID=rzp_test_...`

**Production Deployment (Vercel + Render):**
- `client/vercel.json` proxies `/api/:path*` to `https://fitzone-2.onrender.com/api/:path*` so `HttpOnly` session cookies remain first-party.
- On Render, set `NODE_ENV=production`, `CLIENT_URL=https://<your-vercel-domain>.vercel.app`, and optional `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` for password reset emails.

### 3. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 4. Seed Default Data (Optional — also auto-seeds on server boot)
```bash
cd server
npm run seed
```

### 5. Run Locally

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend App (http://localhost:5173)
cd client
npm run dev
```

---

## Running Tests

```bash
# Backend unit tests
cd server
npm test

# Frontend production build check
cd client
npm run build
```

---

## Key Security & Payment Features
- **JWT + HTTP-Only Cookies**: Tokens are stored in `httpOnly`, `SameSite` cookies—never in `localStorage`.
- **Server-Side Razorpay Verification**:
  1. Order created on backend using plan price from MongoDB.
  2. HMAC SHA256 signature verified on `/api/payments/verify`.
  3. Payment status (`captured`) and amount verified directly via `razorpay.payments.fetch()`.
  4. Unique index on `Membership.payment` prevents duplicate membership activation.
  5. Webhook endpoint (`/api/payments/webhook`) validates `x-razorpay-signature` against raw request body.
- **PDF Receipts**: Authenticated members can download official FitZone PDF receipts generated on-the-fly with `pdfkit`.
- **Self-Service Account Deletion (`DELETE /api/user/account`)**: Rate-limited endpoint requiring current password + `"DELETE"` confirmation. Deletes personal `FitnessLog` entries, cancels active memberships, anonymizes `User` PII (blocking future logins), clears `fitzone_token` cookie, blocks admin self-deletion (`403`) and pending-payment deletion (`409`), and preserves anonymized `Payment` / invoice records for financial audit compliance.
- **Advanced Rate Limiting & Brute-Force Protection**: MongoDB-backed persistent `RateLimitRecord` store with TTL expiration, dual IP + account-based login lockout (`5` failed attempts / `15` min with `429` + `Retry-After` countdown UI), email case normalization, trusted proxy hop configuration (`TRUST_PROXY_HOPS=1`), and webhook exemption.
