# FitZone — Full-Stack Gym Membership & Club Management Platform

[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%2B%20Express-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![MongoDB Atlas](https://img.shields.io/badge/Database-MongoDB%20Atlas-47A248?style=for-the-badge&logo=mongodb&logoColor=white)](https://www.mongodb.com/atlas)
[![Tailwind CSS](https://img.shields.io/badge/Styling-Tailwind%20CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Razorpay](https://img.shields.io/badge/Payments-Razorpay%20Test%20Mode-0C2451?style=for-the-badge&logo=razorpay&logoColor=white)](https://razorpay.com/)

A production-ready **MERN** (MongoDB Atlas, Express.js, React 18 + Vite, Node.js) gym membership and club operations platform built with a **Black (`#0A0A0A`) & Neon Green (`#C6FF00`)** athletic aesthetic, `Bebas Neue` + `Inter` typography, **JWT HTTP-only cookie authentication**, **Razorpay Test Mode** checkout with server-side signature & webhook verification, **granular RBAC**, **2FA TOTP security**, **QR-based attendance**, **dynamic Website CMS**, **PDFKit receipts**, and a **full-featured Admin Analytics Dashboard**.

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Database Connection & ER Diagram](#database-connection--er-diagram)
- [End-to-End Workflows](#end-to-end-workflows)
- [Screenshots](#screenshots)
- [Project Directory Structure](#project-directory-structure)
- [Technology Stack](#technology-stack)
- [Membership Plans (INR)](#membership-plans-inr)
- [Core Features](#core-features)
- [Database Architecture (16 Collections)](#database-architecture-16-collections)
- [REST API Reference](#rest-api-reference)
- [Security Controls](#security-controls)
- [Local Setup & Installation](#local-setup--installation)
- [Environment Variables](#environment-variables)
- [Testing & Verification](#testing--verification)
- [Deployment Architecture (Vercel + Render + MongoDB Atlas)](#deployment-architecture-vercel--render--mongodb-atlas)
- [Additional Documentation](#additional-documentation)

---

## Architecture Overview

FitZone uses a **decoupled SPA + REST API** architecture with a **same-origin `/api` proxy** in both development (Vite proxy → `http://localhost:5000`) and production (Vercel rewrite → Render backend), ensuring `HttpOnly` session cookies remain first-party across browsers.

```mermaid
flowchart LR
    User["Member / Staff Browser"] -->|"HTTPS (React 18 SPA)"| Vercel["Vercel Frontend\n(Vite + Tailwind + Recharts)"]
    Vercel -->|"/api/* Same-Origin Rewrite\n(or Vite Proxy in Dev)"| Express["Node.js + Express API\n(Render / localhost:5000)"]

    subgraph Backend["Express Middleware & Services"]
        direction TB
        Sec["Helmet + CORS + Cookie Parser"] --> RL["MongoDB Rate Limiter\n(RateLimitRecord TTL)"]
        RL --> Auth["JWT + AdminSession + RBAC\n(protect / authorize / requirePermission)"]
        Auth --> Ctrl["Controllers\n(Auth, User, Payment, Admin, Attendance, CMS, Refund)"]
    end

    Express --> Backend
    Backend -->|"Mongoose 9 ODM"| Atlas[("MongoDB Atlas\n16 Collections")]
    Backend -->|"Orders, Fetch & Refunds"| Razorpay["Razorpay Gateway\n(Test Mode + Webhook)"]
    Backend -->|"Reset & Notification Emails"| SMTP["Nodemailer SMTP"]
    Backend -->|"On-the-fly PDF"| PDF["PDFKit Receipt Engine"]
    Backend -->|"Signed HMAC Tokens"| QR["QR Code Attendance Engine"]
```

### Key Architectural Principles
- **First-Party Cookie Auth**: JWTs are stored in `HttpOnly`, `SameSite=Lax` cookies (`fitzone_token`), never in `localStorage`.
- **Server-Authoritative Pricing & Coupons**: Membership prices and coupon discounts are calculated exclusively on the backend from MongoDB records; client-supplied totals are never trusted.
- **Idempotent Payment & Coupon Lifecycle**: Atomic coupon reservations (`reservedCount` / `usedCount`), unique `Membership.payment` index, Razorpay `payments.fetch()` validation, and raw-body HMAC webhook verification prevent duplicate activations or race conditions.
- **Granular RBAC + Staff Session Tracking**: Staff access is governed by 6 system roles and 15 fine-grained permissions enforced on every backend route, backed by `AdminSession` idle timeouts and optional TOTP 2FA.

---

## Database Connection & ER Diagram

### How MongoDB Atlas Connects (`server/config/db.js`)
1. `server.js` invokes `connectDB()` on startup using `MONGO_URI` from `server/.env`.
2. `connectDB()` configures Mongoose with automatic **exponential retry/backoff** on transient startup failures and exposes live connection health (`readyState`, `host`, `lastError`) via `GET /api/health`.
3. Once connected, `seedDatabaseIfEmpty()` runs idempotently to:
   - Sync the 6 RBAC system roles (`syncSystemRolePermissions()`)
   - Seed default membership plans (₹499 / ₹2,994 / ₹5,988), trainers, and gallery items if empty
   - Optionally bootstrap the initial admin account if `ADMIN_EMAIL` / `ADMIN_PASSWORD` are set.
4. All `/api/*` routes (except `/api/health`) pass through `requireDatabase`, returning `503` cleanly if Atlas is unreachable instead of crashing the server.

### Entity-Relationship (ER) Diagram

```mermaid
erDiagram
    User ||--o{ Membership : "subscribes to"
    User ||--o{ Payment : "makes"
    User ||--o{ Attendance : "checks in"
    User ||--o{ FitnessLog : "logs workouts/macros"
    User ||--o{ Notification : "receives"
    User ||--o{ AdminSession : "holds staff sessions"
    User ||--o{ AuditLog : "performs admin actions"
    User }o--|| Role : "assigned role"
    User }o--o| Trainer : "assignedTrainer"

    MembershipPlan ||--o{ Membership : "defines"
    MembershipPlan ||--o{ Payment : "priced by"

    Payment ||--|| Membership : "activates (unique)"
    Payment }o--o| Coupon : "applies discount"
    Payment ||--o{ Refund : "refunded via"

    Trainer ||--o{ Attendance : "oversees"
```

---

## End-to-End Workflows

### 1. Authentication, 2FA & Staff Session Workflow
```mermaid
sequenceDiagram
    participant C as React Client
    participant A as AuthController
    participant RL as RateLimiter + User DB
    participant S as AdminSession + RBAC

    C->>A: POST /api/auth/login (email, password)
    A->>RL: Check IP & normalized email lockouts
    RL-->>A: Allowed (or 429 + Retry-After)
    A->>A: Verify bcrypt password hash
    alt Staff has 2FA enabled
        A-->>C: 200 { requiresTwoFactor: true, tempToken }
        C->>A: POST /api/auth/verify-2fa (tempToken, TOTP/recovery code)
    end
    A->>S: Create AdminSession (sid) + load Role permissions
    A-->>C: Set HttpOnly Cookie (fitzone_token) + Safe User JSON
```

### 2. Razorpay Test Mode Checkout, Coupon & Webhook Workflow
```mermaid
sequenceDiagram
    participant U as CheckoutPage
    participant P as PaymentController
    participant DB as MongoDB (Coupon/Payment/Membership)
    participant RZP as Razorpay API

    U->>P: POST /api/payments/create-order (planId, couponCode)
    P->>DB: Fetch plan price & atomically reserve Coupon
    P->>RZP: orders.create(amountInPaise, receipt)
    P->>DB: Create Payment (status: created)
    P-->>U: Return orderId, amount, keyId & normalized +91 mobile
    U->>RZP: Open Razorpay Test Checkout Modal
    RZP-->>U: razorpay_order_id, razorpay_payment_id, signature
    U->>P: POST /api/payments/verify
    P->>P: Verify HMAC SHA256 signature
    P->>RZP: payments.fetch() -> confirm captured & amount
    P->>DB: Mark Payment captured, settle Coupon, activate Membership once
    P-->>U: 200 Membership Activated + PDF Receipt Ready
    RZP-->>P: POST /api/payments/webhook (raw body + x-razorpay-signature)
    P->>DB: Idempotent reconciliation
```

### 3. QR Attendance Check-In & Replay Prevention Workflow
```mermaid
sequenceDiagram
    participant M as Member Dashboard
    participant A as AttendanceController
    participant S as Admin Scanner

    M->>A: GET /api/user/attendance/qr
    A-->>M: Time-limited HMAC-signed QR token (uid + nonce + exp)
    S->>A: POST /api/admin/attendance/qr-scan (qrToken)
    A->>A: Verify HMAC signature & expiry
    A->>A: Verify active Membership & reject replayed nonce / duplicate check-in
    A-->>S: 201 Check-in recorded
```

---

## Screenshots

> **Note:** Add full-page screenshots (`home.png`, `plans.png`, `user-dashboard.png`, `admin-dashboard.png`) inside `docs/screenshots/` to display them automatically below on GitHub.

| Home Page | Membership Plans |
| :---: | :---: |
| ![FitZone Home](docs/screenshots/home.png) | ![FitZone Plans](docs/screenshots/plans.png) |

| Member Dashboard | Admin Dashboard |
| :---: | :---: |
| ![FitZone User Dashboard](docs/screenshots/user-dashboard.png) | ![FitZone Admin Dashboard](docs/screenshots/admin-dashboard.png) |

---

## Project Directory Structure

```text
FitZone/
├── client/                                 # React 18 + Vite + Tailwind CSS Frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── admin/
│   │   │   │   └── AdminExtraPanels.jsx    # Coupons, Refunds, Attendance, CMS, Notifications, Reports, Roles, Audit, 2FA/Sessions
│   │   │   ├── AnimatedCounter.jsx         # Animated KPI counters
│   │   │   ├── BMICalculatorWidget.jsx     # Interactive BMI calculator
│   │   │   ├── ContactFormWidget.jsx       # Enquiry submission form
│   │   │   ├── Footer.jsx                  # CMS-integrated footer with fallback links & club contact info
│   │   │   ├── Navbar.jsx                  # Sticky responsive navigation bar
│   │   │   ├── PlanCard.jsx                # Membership pricing card component
│   │   │   └── ProtectedRoute.jsx          # ProtectedRoute & AdminRoute guards
│   │   ├── context/
│   │   │   └── AuthContext.jsx             # Session hydration (/auth/me), login, 2FA, register, logout
│   │   ├── data/
│   │   │   ├── fitnessData.js              # Workout plans, exercises & nutrition reference data
│   │   │   └── staticContent.js            # Safe fallback CMS content, FAQs & testimonials
│   │   ├── hooks/
│   │   │   └── useWebsiteContent.js        # Public CMS fetch hook (/public/content) with safe defaults
│   │   ├── layouts/
│   │   │   ├── DashboardSidebarLayout.jsx  # Responsive sidebar layout for Member & Admin dashboards
│   │   │   └── MainLayout.jsx              # Public page shell (Navbar + Outlet + Footer)
│   │   ├── pages/                          # Route-level code-split pages (React.lazy + Suspense)
│   │   │   ├── HomePage.jsx
│   │   │   ├── AboutPage.jsx
│   │   │   ├── ServicesPage.jsx
│   │   │   ├── TrainersPage.jsx
│   │   │   ├── PlansPage.jsx
│   │   │   ├── GalleryPage.jsx
│   │   │   ├── BMIPage.jsx
│   │   │   ├── ContactPage.jsx
│   │   │   ├── WorkoutsPage.jsx
│   │   │   ├── ExercisesPage.jsx
│   │   │   ├── NutritionPage.jsx
│   │   │   ├── ProgressPage.jsx
│   │   │   ├── LoginPage.jsx
│   │   │   ├── RegisterPage.jsx
│   │   │   ├── ForgotPasswordPage.jsx
│   │   │   ├── ResetPasswordPage.jsx
│   │   │   ├── CheckoutPage.jsx
│   │   │   ├── PaymentSuccessPage.jsx
│   │   │   ├── PaymentFailedPage.jsx
│   │   │   ├── PaymentPendingPage.jsx
│   │   │   ├── UserDashboardPage.jsx
│   │   │   ├── AdminDashboardPage.jsx
│   │   │   └── NotFoundPage.jsx
│   │   ├── services/
│   │   │   └── api.js                      # Axios instance (withCredentials: true), 401 handler, deduplicated showErrorToast
│   │   ├── utils/
│   │   │   └── phone.js                    # +91XXXXXXXXXX mobile normalization helper
│   │   ├── App.jsx                         # Lazy-loaded routes & layout routing
│   │   ├── index.css                       # Tailwind & custom FitZone theme tokens
│   │   └── main.jsx
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   ├── vercel.json                         # /api/* reverse proxy rewrite & SPA fallback
│   └── vite.config.js                      # Strict port 5173 + /api dev proxy to localhost:5000
│
├── server/                                 # Node.js + Express + Mongoose Backend
│   ├── config/
│   │   ├── db.js                           # MongoDB Atlas connection, retry/backoff & health state
│   │   └── razorpay.js                     # Razorpay SDK initialization & config check
│   ├── controllers/
│   │   ├── adminController.js              # Analytics, users, memberships, plans, gallery, enquiries
│   │   ├── adminOpsController.js           # Advanced analytics, user status, coupons, roles, audit logs
│   │   ├── adminSecurityController.js      # TOTP 2FA setup/enable/disable, AdminSession listing/revocation
│   │   ├── attendanceController.js         # Signed QR pass generation, QR scan check-in, manual check-in/out
│   │   ├── authController.js               # Register, login, 2FA verify, logout, me, forgot/reset password
│   │   ├── cmsAndNotificationController.js # WebsiteContent CMS, notifications, expiry reminders, CSV exports
│   │   ├── fitnessController.js            # User-scoped workout, nutrition & weight progress logs
│   │   ├── paymentController.js            # Razorpay order creation, HMAC verification, webhook, PDF receipt
│   │   ├── publicController.js             # Plans, trainers, gallery, public CMS, enquiries, coupon validation
│   │   ├── refundController.js             # Razorpay Test Mode refunds & payment reconciliation
│   │   ├── trainerOpsController.js         # Trainer CRUD, member assignment & appointments
│   │   └── userController.js               # Dashboard overview, profile, notifications, password, self-delete
│   ├── middleware/
│   │   ├── authMiddleware.js               # requireDatabase, protect (JWT + AdminSession), authorize, requirePermission
│   │   ├── errorMiddleware.js              # AppError, asyncHandler, 404 & global error handler
│   │   ├── rateLimitMiddleware.js          # Persistent MongoRateLimitStore + endpoint-specific limiters
│   │   └── validateMiddleware.js           # express-validator error formatter
│   ├── models/                             # 16 Mongoose Schemas
│   │   ├── AdminSession.js
│   │   ├── Attendance.js
│   │   ├── AuditLog.js
│   │   ├── Coupon.js
│   │   ├── Enquiry.js
│   │   ├── FitnessLog.js
│   │   ├── Gallery.js
│   │   ├── Membership.js
│   │   ├── MembershipPlan.js
│   │   ├── Notification.js
│   │   ├── Payment.js
│   │   ├── RateLimitRecord.js
│   │   ├── Refund.js
│   │   ├── Role.js
│   │   ├── Trainer.js
│   │   ├── User.js
│   │   └── WebsiteContent.js
│   ├── routes/
│   │   ├── adminRoutes.js                  # Staff-protected + permission-gated admin endpoints
│   │   ├── authRoutes.js                   # Auth & password recovery endpoints
│   │   ├── fitnessRoutes.js                # Fitness log CRUD endpoints
│   │   ├── paymentRoutes.js                # Checkout, verification & receipt endpoints
│   │   ├── publicRoutes.js                 # Unauthenticated public & CMS endpoints
│   │   └── userRoutes.js                   # Member dashboard, QR, notifications & account deletion
│   ├── tests/                              # Node built-in test runner suites (node --test)
│   │   ├── accountDeletion.test.js
│   │   ├── adminUpgrade.test.js
│   │   ├── authAndSecurity.test.js
│   │   ├── couponAndMigration.test.js
│   │   ├── membership.test.js
│   │   └── rateLimitAndBruteForce.test.js
│   ├── utils/
│   │   ├── auditLogger.js                  # Persistent sanitized Admin AuditLog writer
│   │   ├── email.js                        # Nodemailer SMTP transport & templates
│   │   ├── jwt.js                          # Token signing & HttpOnly cookie helper
│   │   ├── membershipHelper.js             # Start/expiry/remaining-days calculations
│   │   ├── migrateSuperAdmin.js            # Idempotent Super Admin promotion script
│   │   ├── phone.js                        # Indian mobile number normalizer
│   │   ├── rbac.js                         # 6 default roles, 15 permissions, syncSystemRolePermissions
│   │   ├── receiptGenerator.js             # PDFKit invoice/receipt generator
│   │   ├── seed.js                         # Auto-seed roles, plans, trainers, gallery & bootstrap admin
│   │   ├── totp.js                         # RFC 6238 TOTP, AES-256-GCM secret encryption & recovery codes
│   │   └── updateSuperAdminProfile.js      # Safe Super Admin email/name migration script
│   ├── validators/
│   │   ├── authValidator.js
│   │   └── publicValidator.js
│   ├── .env.example
│   ├── package.json
│   └── server.js                           # Express app bootstrap, webhook raw-body mount & startup
│
├── Preferred-Design/                       # Google Stitch UI/UX references & screenshots
├── docs/
│   ├── CONFIGURATION_GUIDE.md
│   └── audit/                              # Security, database, deployment & verification reports
├── PRD.md                                  # Product Requirements Document
├── TASKS.md                                # Phased development tracker
└── README.md
```

---

## Technology Stack

### Frontend (`client/package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `react` / `react-dom` | `^18.3.1` | Component UI & lazy-loaded SPA |
| `vite` | `^4.3.4` (plugin) / `v7` | Fast dev server (`5173`) & production bundler |
| `tailwindcss` | `^3.4.17` | Dark `#0A0A0A` & Neon `#C6FF00` utility styling |
| `react-router-dom` | `^7.1.1` | Client-side routing & protected route guards |
| `axios` | `^1.7.9` | HTTP client with `withCredentials: true` |
| `framer-motion` | `^11.15.0` | Scroll & UI transitions |
| `lucide-react` | `^0.469.0` | Vector iconography |
| `recharts` | `^2.15.0` | Revenue, registration & attendance charts |
| `react-hot-toast` | `^2.4.1` | Deduplicated toast notifications |

### Backend (`server/package.json`)
| Package | Version | Purpose |
| --- | --- | --- |
| `express` | `^4.21.2` | REST API framework |
| `mongoose` | `^9.13.6` | MongoDB Atlas ODM & schema validation |
| `jsonwebtoken` | `^9.0.2` | JWT signing & verification |
| `bcryptjs` | `^2.4.3` | Password & recovery code hashing |
| `razorpay` | `^2.9.6` | Orders, payment verification & refunds |
| `helmet` | `^8.0.0` | HTTP security headers |
| `cors` | `^2.8.5` | Normalized origin allowlist with credentials |
| `express-rate-limit` | `^7.5.0` | Persistent MongoDB-backed rate limiting |
| `express-validator` | `^7.2.1` | Request body validation |
| `cookie-parser` | `^1.4.7` | `HttpOnly` cookie parsing |
| `nodemailer` | `^10.6.8` | Password reset & notification emails |
| `pdfkit` | `^0.16.0` | Downloadable PDF payment receipts |
| `qrcode` | `^1.5.4` | Member entry QR code generation |
| `morgan` | `^1.10.0` | HTTP request logging |

---

## Membership Plans (INR)

| Plan | Duration | Price | Highlight |
| --- | --- | --- | --- |
| **Monthly Membership** | 1 Month | ₹499 | Flexible monthly access |
| **Half-Yearly Membership** | 6 Months | ₹2,994 | **Recommended** badge |
| **Yearly Membership** | 12 Months | ₹5,988 | Full-year elite pass |

---

## Core Features

### 1. Public Experience & Dynamic CMS
- Full-screen hero, About Us, Services/Training Programs, Trainers, Membership Plans, Gallery, Interactive BMI Calculator, Workouts, Exercise Library, Nutrition, Progress Tracking, Contact Enquiries, and Responsive Footer.
- Admin-editable **Website CMS** (`WebsiteContent`) dynamically powers announcements, hero text, gym address, support email, phone, opening hours, and social links with safe fallback defaults.

### 2. Authentication, Sessions & Account Lifecycle
- Registration, Login, Logout, Forgot Password, and Reset Password (`crypto` hashed reset token + SMTP email or dev link).
- HTTP-only cookie authentication (`fitzone_token`) with `AdminSession` tracking (`sessionId`, IP, user agent, configurable idle timeout `ADMIN_IDLE_TIMEOUT_MINUTES`).
- **TOTP Two-Factor Authentication (2FA)** for staff with QR setup, AES-encrypted secrets at rest (`TOTP_ENCRYPTION_KEY`), and hashed single-use recovery codes.
- **Self-Service Account Deletion (`DELETE /api/user/account`)**: Requires current password + `"DELETE"` confirmation; removes `FitnessLog` records, cancels active memberships, anonymizes `User` PII, clears cookies, blocks admin self-deletion (`403`) and pending-payment deletion (`409`), and preserves financial audit records.

### 3. Razorpay Test Mode Payments & Membership Lifecycle
1. Authenticated member selects a plan (and optional promo coupon) on `/checkout`.
2. Backend validates plan price & atomically reserves coupon usage, then creates a Razorpay order in paise (`amount * 100`).
3. Razorpay Checkout opens with dynamically normalized `+91XXXXXXXXXX` customer details.
4. Backend `/api/payments/verify` checks HMAC SHA256 signature, fetches payment via `razorpay.payments.fetch()`, verifies `captured` status & amount, settles coupon usage, and activates/extends the membership exactly once.
5. Webhook (`/api/payments/webhook`) validates `x-razorpay-signature` on the raw JSON body for idempotent reconciliation.
6. Members can download official PDF receipts (`/api/payments/:id/receipt`).

### 4. Member Dashboard
- Active membership status card, start/expiry dates, remaining days progress bar, and one-click renewal.
- Time-limited **QR Entry Pass** (`/api/user/attendance/qr`) and personal attendance history.
- In-app notification center, workout/nutrition/progress trackers, profile editing, password change, and Danger Zone account deletion.

### 5. Admin Dashboard & Granular RBAC
- **6 Roles**: `super_admin` (15 permissions), `admin` (14), `manager` (10), `trainer` (3), `receptionist` (4), `user` (0).
- **15 Permissions**: `users.read`, `users.update`, `users.suspend`, `memberships.manage`, `memberships.extend`, `payments.read`, `payments.refund`, `trainers.manage`, `attendance.manage`, `content.manage`, `notifications.manage`, `reports.export`, `roles.manage`, `audit.read`, `security.manage`.
- **Admin Modules**:
  - **Analytics**: Live KPIs (users, active/expired/upcoming memberships, gross/net/refunded revenue, monthly & yearly trends, registration growth, attendance trends) via Recharts.
  - **Users & Memberships**: Server-side search/pagination, account status (`active`/`blocked`/`suspended`), manual membership extensions with mandatory reason, user history drill-down.
  - **Plans & Coupons**: Create/edit plans (preserving historical purchase prices), create/manage promotional coupons with expiry & usage limits.
  - **Payments & Refunds**: Transaction search/filters, Razorpay reconciliation, full/partial Test Mode refunds with idempotency & audit logging.
  - **Trainers & Attendance**: Trainer CRUD, member assignment, appointments, QR scan check-in with replay prevention, manual check-in/out.
  - **CMS, Notifications & Reports**: Website content editor, member/broadcast notifications, expiry reminders, formula-safe CSV/report exports.
  - **Roles, Audit Logs & Security**: Role permission matrix, persistent `AuditLog` viewer, 2FA setup, and active `AdminSession` revocation.

---

## Database Architecture (16 Collections)

| Model (`server/models/`) | Purpose |
| --- | --- |
| `User` | Member & staff accounts, bcrypt password hash, RBAC `role`, `accountStatus`, 2FA encrypted secret/recovery hashes, brute-force lockouts, `razorpayCustomerId` |
| `Role` | System & custom role definitions with permission arrays |
| `AdminSession` | Active staff login sessions (`sessionId`, `lastActivityAt`, `isRevoked`, `expiresAt`) |
| `AuditLog` | Immutable administrative action trail (actor, action, target, sanitized before/after values, metadata) |
| `MembershipPlan` | Monthly (₹499), Half-Yearly (₹2,994), Yearly (₹5,988) & custom plans |
| `Membership` | User subscription records (`startDate`, `expiryDate`, `status`, unique `payment` reference) |
| `Coupon` | Promo codes with percentage/flat discounts, `usageLimit`, atomic `reservedCount` & `usedCount` |
| `Payment` | Razorpay order/payment IDs, amount in INR/paise, coupon snapshot, capture status, receipt number |
| `Refund` | Full/partial Razorpay refund records, reason, status & initiator |
| `Trainer` | Trainer profiles, specialization, experience, schedule & active status |
| `Attendance` | Member check-in/check-out records, QR nonce replay tracking & manual audit notes |
| `FitnessLog` | User-scoped workout, nutrition/macro & body weight logs |
| `Notification` | In-app & email notification records with read state & delivery status |
| `WebsiteContent` | Singleton CMS document (hero, announcements, contact info, hours, social links) |
| `Gallery` | Categorized gym facility photos |
| `Enquiry` | Public contact form enquiries & admin resolution status |
| `RateLimitRecord` | Persistent MongoDB TTL-indexed rate-limit counters *(17th utility collection)* |

---

## REST API Reference

| Prefix | Auth / Access | Key Endpoints |
| --- | --- | --- |
| `/api/health` | Public | `GET /api/health` (service, DB readyState, Razorpay status) |
| `/api/auth` | Public / `protect` | `POST /register`, `POST /login`, `POST /verify-2fa`, `POST /logout`, `GET /me`, `POST /forgot-password`, `POST /reset-password/:token` |
| `/api/public` | Public | `GET /plans`, `GET /plans/:id`, `GET /trainers`, `GET /gallery`, `GET /content`, `POST /enquiries`, `POST /validate-coupon` |
| `/api/user` | `protect` | `GET /dashboard`, `PUT /profile`, `PUT /change-password`, `GET /attendance/qr`, `GET /attendance`, `GET /notifications`, `PATCH /notifications/:id/read`, `DELETE /account` |
| `/api/fitness` | `protect` | `GET /logs`, `POST /logs`, `DELETE /logs/:id` |
| `/api/payments` | `protect` / Webhook | `POST /create-order`, `POST /verify`, `POST /failed`, `GET /:id/receipt`, `POST /webhook` *(raw body)* |
| `/api/admin` | `protect` + `STAFF_ROLES` + `requirePermission` | `GET /analytics`, `GET /analytics/advanced`, `/users/*`, `/memberships/*`, `/plans/*`, `/coupons/*`, `/payments/*`, `/refunds`, `/trainers/*`, `/attendance/*`, `/gallery/*`, `PUT /content`, `/enquiries/*`, `/notifications/*`, `GET /reports/export`, `/security/2fa/*`, `/security/sessions/*`, `/roles/*`, `GET /audit-logs` |

---

## Security Controls

- **Rate Limiting (`rateLimitMiddleware.js`)**: Persistent MongoDB store (`RateLimitRecord`) with `TRUST_PROXY_HOPS=1`:
  - Failed Login (IP + normalized email): `5` attempts / `15` min (`429` + `Retry-After`)
  - Registration: `5` / hour
  - Forgot Password: `3` / `30` min
  - Change Password: `5` / `15` min
  - Payment Order Creation: `10` / `10` min
  - Account Deletion: `5` / `15` min
  - General API: `300` / `15` min (Razorpay webhook exempted)
- **RBAC Enforcement**: Backend `authorize(...STAFF_ROLES)` and `requirePermission(...)` on every admin route; `syncSystemRolePermissions()` keeps system role permissions synchronized on startup.
- **Data & Export Safety**: `helmet` headers, strict origin-normalized CORS (`credentials: true`), password hashes & TOTP secrets excluded via `select: false`, and CSV formula-injection escaping on report exports.

---

## Local Setup & Installation

### 1. Prerequisites
- **Node.js 18+**
- **MongoDB Atlas** cluster ([configuration guide](docs/CONFIGURATION_GUIDE.md))
- **Razorpay Test Mode** API keys ([configuration guide](docs/CONFIGURATION_GUIDE.md))

### 2. Install Dependencies
```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Configure Environment Files
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Fill in your MongoDB, JWT, Razorpay Test Mode, and security secrets in `server/.env` and `client/.env`.

### 4. Seed Default Data (Optional — auto-runs on server boot)
```bash
cd server
npm run seed
```

### 5. Run Development Servers
```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev

# Terminal 2 — Frontend App (http://localhost:5173, strictPort + /api proxy)
cd client
npm run dev
```

### Useful Admin Migration Scripts (`server/utils/`)
- **Promote an existing admin to Super Admin (dry-run first)**:
  ```bash
  cd server
  node utils/migrateSuperAdmin.js --dry-run
  ```
- **Update Super Admin email/name safely (dry-run first)**:
  ```bash
  cd server
  node utils/updateSuperAdminProfile.js --dry-run
  ```

---

## Environment Variables

### Backend (`server/.env`)
| Variable | Description |
| --- | --- |
| `NODE_ENV` | `development` or `production` |
| `PORT` | API port (default `5000`) |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | 64+ character random secret for JWT signing |
| `JWT_EXPIRES_IN` | Token lifetime (e.g., `7d`) |
| `COOKIE_EXPIRE_DAYS` | Cookie max-age in days (e.g., `7`) |
| `CLIENT_URL` | Comma-separated allowed frontend origins |
| `RAZORPAY_KEY_ID` | Razorpay Test Key ID (`rzp_test_...`) |
| `RAZORPAY_KEY_SECRET` | Razorpay Test Key Secret *(backend only)* |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay Webhook signing secret |
| `TOTP_ENCRYPTION_KEY` | 32-byte hex key for encrypting staff 2FA TOTP secrets |
| `QR_SIGNING_SECRET` | Random hex secret for signing attendance QR tokens |
| `ADMIN_IDLE_TIMEOUT_MINUTES` | Staff session inactivity timeout (default `60`) |
| `TRUST_PROXY_HOPS` | Reverse proxy hop count (`1` for Vercel/Render) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | Optional SMTP credentials for password reset & notification emails |
| `RATE_LIMIT_*` | Configurable endpoint rate-limit thresholds & windows |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_MOBILE`, `ADMIN_PASSWORD` | Optional bootstrap admin used by `seed.js` |

### Frontend (`client/.env`)
| Variable | Description |
| --- | --- |
| `VITE_API_URL` | `/api` (uses Vite dev proxy locally & `vercel.json` rewrite in production) |
| `VITE_RAZORPAY_KEY_ID` | Public Razorpay Test Key ID (`rzp_test_...`) |

---

## Testing & Verification

```bash
# Run all backend unit & security regression tests (Node test runner)
cd server
npm test

# Verify frontend production bundle
cd client
npm run build
```

Backend test suites in `server/tests/` cover:
- `authAndSecurity.test.js` — Cookie attributes, JWT signing/expiry, Indian mobile normalization
- `adminUpgrade.test.js` — TOTP 2FA encryption/verification, recovery codes, QR token signing/expiry, RBAC `authorize` & `requirePermission`
- `couponAndMigration.test.js` — Atomic coupon concurrency (`usageLimit=1`), idempotent settlement, Super Admin migration dry-run & safety checks
- `membership.test.js` — Start/expiry calculation & active renewal extension
- `accountDeletion.test.js` — Admin block (`403`), pending payment block (`409`), PII anonymization & cleanup
- `rateLimitAndBruteForce.test.js` — MongoDB store fallback, windowing, account lockout & `Retry-After` reset

---

## Deployment Architecture (Vercel + Render + MongoDB Atlas)

1. **Frontend (Vercel)**:
   - Root Directory: `client`
   - Build Command: `npm run build` | Output Directory: `dist`
   - [client/vercel.json](file:///d:/AntyGravity%20Code/Fitness%20Gym/client/vercel.json) rewrites `/api/:path*` → `https://fitzone-2.onrender.com/api/:path*` and falls back SPA routes to `/index.html`.
   - Env: `VITE_API_URL=/api`, `VITE_RAZORPAY_KEY_ID=rzp_test_...`
2. **Backend (Render)**:
   - Root Directory: `server`
   - Build Command: `npm install` | Start Command: `npm start`
   - Env: `NODE_ENV=production`, `CLIENT_URL=https://<your-vercel-domain>.vercel.app`, `TRUST_PROXY_HOPS=1`, plus MongoDB, JWT, Razorpay, TOTP, QR, and SMTP secrets.
3. **Database (MongoDB Atlas)**:
   - Whitelist Render outbound IPs (or configured Atlas network access) and ensure `MONGO_URI` targets your FitZone database.

---

## Additional Documentation

- [Product Requirements Document](file:///d:/AntyGravity%20Code/Fitness%20Gym/PRD.md)
- [Configuration Guide](file:///d:/AntyGravity%20Code/Fitness%20Gym/docs/CONFIGURATION_GUIDE.md)
- [Admin Deployment Checklist](file:///d:/AntyGravity%20Code/Fitness%20Gym/docs/audit/ADMIN_DEPLOYMENT_CHECKLIST.md)
- [Admin Final Verification Report](file:///d:/AntyGravity%20Code/Fitness%20Gym/docs/audit/ADMIN_FINAL_VERIFICATION_REPORT.md)
- [Admin Implementation Report](file:///d:/AntyGravity%20Code/Fitness%20Gym/docs/audit/ADMIN_IMPLEMENTATION_REPORT.md)
