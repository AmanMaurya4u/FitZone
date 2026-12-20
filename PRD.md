# FitZone — Product Requirements Document (PRD)

**Document Version:** 1.0  
**Product Name:** FitZone  
**Last Updated:** 2026-12-18  
**Project Root:** `./` (`client/`, `server/`, `docs/`, `Preferred-Design/`)

---

## 1. Project Overview
FitZone is a full-stack MERN (MongoDB Atlas, Express.js, React + Vite, Node.js) Gym Membership Management Website designed to deliver a modern fitness brand experience alongside real-time membership enrollment, online Razorpay payments, automated membership lifecycle tracking, downloadable PDF payment receipts, a Member Dashboard, and an Admin Analytics & Operations Dashboard.

---

## 2. Project Objectives
- Provide a high-impact public fitness storefront showcasing FitZone's facilities, training programs, certified trainers, gallery, BMI calculator, FAQs, and contact enquiry form.
- Enable seamless user registration, authentication, and password recovery using JWT stored in HTTP-only cookies.
- Automate membership plan selection, online checkout via Razorpay (Test Mode initially), server-side signature/payment verification, and idempotent membership activation.
- Track membership start date, expiry date, remaining days, renewal extensions, and expiry reminders from MongoDB.
- Empower administrators with real-time database analytics (revenue, users, active/expired memberships) and CRUD management for trainers, gallery, users, memberships, payments, and enquiries.

---

## 3. Target Audience
- **Prospective Gym Members:** Fitness enthusiasts looking to explore gym facilities, calculate BMI, compare membership plans, and join online.
- **Active Members:** Existing FitZone members managing their active plan validity, renewing memberships, downloading PDF payment receipts, and updating profile/security settings.
- **Gym Administrators & Staff:** Club managers monitoring revenue trends, managing member accounts, updating trainers/gallery content, and resolving customer enquiries.

---

## 4. User Roles and Permissions

| Role | Capabilities & Permissions |
| --- | --- |
| **Guest (Unauthenticated)** | View public pages (Home, About, Services, Trainers, Plans, Gallery, BMI Calculator, Contact), submit contact enquiries, register, log in, request password reset. Redirected to Login when attempting to purchase a plan. |
| **Member (`user`)** | All guest capabilities plus: checkout & pay for membership plans, view Member Dashboard, track active membership & remaining days, renew memberships, download PDF payment receipts, edit profile, change password, log out. |
| **Administrator (`admin`)** | All member capabilities plus: access Admin Dashboard (`/admin/dashboard`), view real-time KPIs & revenue charts, search/filter/toggle user status, view/filter memberships & payments, export CSV reports, manage trainers & gallery items, update membership plans, and manage contact enquiries. |

---

## 5. Functional Requirements
1. **Public Showcase & Discovery:** Sticky responsive navigation, full-screen hero section (`BUILD YOUR STRONGEST SELF`), animated statistics counters, facilities, programs, trainers, gallery with category filtering, testimonials, FAQ accordion, and contact enquiry submission stored in MongoDB.
2. **BMI Calculator:** Client-side instant BMI computation from height (cm) and weight (kg) with classification (`Underweight`, `Normal Weight`, `Overweight`, `Obese`) and training guidance.
3. **Authentication & Account Management:** Registration (Full Name, Email, 10-digit Mobile, Password, Confirm Password), duplicate email prevention, Login, Logout, Forgot Password, Reset Password, Profile Edit, and Password Change.
4. **Membership Lifecycle:** Automatic calculation of `startDate`, `expiryDate`, `remainingDays`, and `isExpiringSoon` (≤ 7 days). Renewal extends seamlessly from the active `expiryDate` if not yet expired.
5. **Online Payments & Receipts:** Razorpay order creation, client-side checkout modal, server-side HMAC SHA256 signature verification, Razorpay API payment status/amount confirmation, webhook handling, failure recording, and on-the-fly PDF receipt generation (`pdfkit`).
6. **Admin Operations:** Live KPIs, Recharts revenue chart, user activation/deactivation, trainer & gallery management, enquiry status tracking (`new`, `in-progress`, `resolved`), and CSV exports.

---

## 6. Non-Functional Requirements
- **Performance:** Vite-bundled React SPA for fast client rendering; indexed MongoDB queries for users, memberships, payments, trainers, gallery, and enquiries.
- **Reliability & Idempotency:** Unique database constraint on `Membership.payment` and `Payment.razorpayPaymentId` prevents duplicate membership activations or duplicate payment records.
- **Maintainability:** Modular separation across `client/` (`components/`, `pages/`, `context/`, `services/`, `layouts/`) and `server/` (`config/`, `controllers/`, `middleware/`, `models/`, `routes/`, `utils/`, `validators/`, `tests/`).
- **Observability:** HTTP request logging (`morgan`), `/api/health` endpoint reporting database and Razorpay configuration status, and centralized Express error handling.
- **Scalability & Availability:** Cloud-hosted MongoDB Atlas ready; exact production SLA and concurrency targets: **TBD**.

---

## 7. Website Pages and Features

| Page | Route | Key Features |
| --- | --- | --- |
| **Home** | `/` | Hero (`BUILD YOUR STRONGEST SELF`), Join Now & Explore Membership CTAs, animated counters, About, Why Choose Us, Facilities, Programs, Trainers, Pricing, BMI Calculator, Gallery preview, Testimonials, FAQ Accordion, Contact Form, Footer. |
| **About Us** | `/about` | Mission statement, animated club metrics, core value pillars, CTA to plans. |
| **Services** | `/services` | Training programs and facility zones showcase. |
| **Trainers** | `/trainers` | DB-backed trainer cards with specialty, bio, experience, and certifications. |
| **Membership Plans** | `/plans` | DB-backed pricing cards with features and functional Buy Now buttons. |
| **Gallery** | `/gallery` | DB-backed photo gallery with category filter tabs. |
| **BMI Calculator** | `/bmi-calculator` | Interactive BMI widget + standard classification reference cards. |
| **Contact Us** | `/contact` | Club contact details + DB-backed enquiry form. |
| **Login** | `/login` | Email & password login with redirect-back support. |
| **Registration** | `/register` | Full Name, Email, Mobile, Password, Confirm Password with validation. |
| **Forgot Password** | `/forgot-password` | Password reset token request flow. |
| **Reset Password** | `/reset-password/:token` | Token-verified new password submission. |
| **Checkout** | `/checkout/:planId` | Protected route displaying member details, plan summary, and Razorpay checkout trigger. |
| **Payment Success** | `/payment-success` | Confirmation summary, validity date, and PDF receipt download link. |
| **Payment Failed** | `/payment-failed` | Failure reason display with retry and support links. |
| **Payment Pending** | `/payment-pending` | Pending bank/gateway confirmation notice. |
| **User Dashboard** | `/dashboard` | Welcome header, active membership card, remaining days progress bar, expiry reminder banner, renewal CTA, payment history, PDF receipt download, edit profile, change password, logout. |
| **Admin Dashboard** | `/admin/dashboard` | KPIs, Recharts revenue chart, recent transactions, user/membership/payment/trainer/gallery/enquiry management, search/filters, CSV export. |
| **404 Page** | `*` | Branded not-found fallback with Home navigation. |

---

## 8. Preferred Design – Google Stitch

### 1. Design Source
- Design Platform: Google Stitch
- Design Reference Folder: `./Preferred-Design/`
- Google Stitch Project URL: `[I WILL ADD HERE]`
- Additional Design Instructions: `[I WILL ADD HERE]`

### 2. Design References

| Screen Name | Reference File Path | Page Description | Special Instructions | Implementation Status |
| --- | --- | --- | --- | --- |
| **Design System** | `./Preferred-Design/fitzone_design_system.md` | Master design tokens: colors, typography (`Bebas Neue`, `Inter`, `JetBrains Mono`), spacing, shapes, elevation, and motion specs. | Primary source of truth for visual tokens across all pages. | Aligned in Tailwind & CSS |
| **Home Page** | `./Preferred-Design/fitzone_home/code.html` | Full FitZone landing page with hero, stats, facilities, programs, trainers, pricing, BMI calculator, gallery, testimonials, FAQ, contact, and footer. | Match section hierarchy, spacing, and visual styling closely. | Aligned in `HomePage.jsx` |
| **Membership Plans** | `./Preferred-Design/fitzone_membership/code.html` | Dedicated membership pricing & comparison page (₹499 Monthly, ₹2,994 Six-Month Recommended, ₹5,988 Yearly). | Preserve neon highlight on Recommended plan and `tabular-nums` INR pricing. | Aligned in `PlansPage.jsx` |
| **Login** | `./Preferred-Design/fitzone_login/code.html` | Member & Admin sign-in screen. | Match dark elevated card layout (`#151515` / `#1C1B1B`) and input styling. | Aligned in `LoginPage.jsx` |
| **Registration** | `./Preferred-Design/fitzone_registration/code.html` | New member registration form (Full Name, Email, Mobile, Password, Confirm Password). | Match form layout and validation feedback states. | Aligned in `RegisterPage.jsx` |
| **Checkout** | `./Preferred-Design/fitzone_checkout/code.html` | Razorpay membership checkout & order summary screen. | Preserve order summary card, security badges, and primary neon CTA. | Aligned in `CheckoutPage.jsx` |
| **User Dashboard** | `./Preferred-Design/fitzone_user_dashboard/code.html` | Member portal with `260px` desktop sidebar, active membership card, remaining days progress, payment history, and profile settings. | Implement persistent `260px` desktop sidebar collapsing cleanly on mobile. | Aligned in `UserDashboardPage.jsx` |
| **Admin Dashboard** | `./Preferred-Design/fitzone_admin_dashboard/code.html` | Admin analytics & management workspace with `260px` desktop sidebar, KPIs, charts, and management tables. | Implement persistent `260px` desktop sidebar and tabular data styling. | Aligned in `AdminDashboardPage.jsx` |

> *Note: Extracted from `stitch_fitzone_gym_management_platform.zip` into `./Preferred-Design/` on 2026-12-18.*

### 3. Design Implementation Guidelines
- Treat Google Stitch designs as the primary visual reference.
- Carefully analyze every available design reference before implementation.
- Preserve the original design language.
- Match the reference layouts as closely as possible.
- Maintain consistent colors, typography, spacing, icons, borders, shadows and visual hierarchy.
- Preserve the original branding and visual identity.
- Convert static UI designs into fully functional components.
- Reuse exported HTML and CSS wherever appropriate.
- If only screenshots are available, recreate the interface using actual frontend code.
- Never use full-page screenshots as the website interface.
- Ensure responsiveness across mobile, tablet and desktop devices.
- Maintain consistency across all pages.
- Avoid unnecessary redesigns or unrelated visual changes.
- Follow `PRD.md` for business logic and functionality.
- Follow Google Stitch references for visual appearance.
- Document any conflicts or missing design references.

### 4. Custom Design Instructions
- **Preferred Color Palette:** Primary Neon Green `#C6FF00` (hover `#D9FF78`, container `#273500`), Canvas `#0A0A0A`, Secondary Surface `#151515`, Elevated Surface `#1C1B1B`, Outlines `#313030` / `#222222`, Text `#FFFFFF` / `#ADABAA` / `#787776`, Status (`#8FB900` success, `#F59E0B` warning, `#FF5449` error).
- **Typography:** `Bebas Neue` (Display XL 80px desktop / 32px mobile, Display LG 56px, Headline 24–40px), `Inter` (Titles, Body, Labels), `JetBrains Mono` (Transaction IDs & receipt numbers).
- **Website Theme:** High-Voltage Athletic Luxury (Ultra-dark obsidian + electric neon green).
- **Navigation Style:** Marketing pages: `max-w-7xl` centered container with sticky top navbar; Dashboards: persistent `260px` left sidebar on desktop collapsing into a mobile drawer/header below `lg`.
- **Button Design:** Crisp `8px`–`12px` radius, `#C6FF00` background with `#0A0A0A` text and controlled neon glow (`0 0 24px rgba(198, 255, 0, 0.25)`).
- **Card Design:** `#151515` surface over `#0A0A0A` ground with `1px solid #313030` outline and `16px`–`24px` rounded corners; subtle `-translate-y-1` hover lift.
- **Animation Preferences:** Snappy athletic transitions (`150ms` `ease-out` state changes, `250ms` `cubic-bezier(0.2, 0, 0, 1)` surface entrances).
- **Mobile Layout:** `32px` display headings, collapsible sidebar drawer on dashboards, single-column stacked cards.
- **Desktop Layout:** `max-w-7xl` 12-column grid for marketing pages (`64px`–`96px` section rhythm); `260px` left sidebar + fluid workspace for User & Admin dashboards.
- **Additional UI/UX Requirements:** Indian Rupee (`₹`) formatting with `tabular-nums` alignment (`₹499`, `₹2,994`, `₹5,988`).

### 5. Future Design Updates
Whenever new design files are added to the `./Preferred-Design/` folder, analyze them during the next development task and update the design reference section accordingly.

---

## 9. Technology Stack
- **Frontend:** React.js (v18) with Vite, Tailwind CSS, JavaScript (ES Modules), React Router DOM, Framer Motion, Lucide React, Axios, React Hot Toast, Recharts.
- **Backend:** Node.js, Express.js, REST APIs, JWT (`jsonwebtoken`), `bcryptjs`, Mongoose, `helmet`, `cors`, `cookie-parser`, `express-rate-limit`, `express-validator`, `morgan`, `pdfkit`.
- **Database:** MongoDB Atlas (via Mongoose).
- **Payment Gateway:** Razorpay (`razorpay` Node SDK + Razorpay Checkout JS, Test Mode initially).

---

## 10. Authentication and Authorization
- Passwords hashed with `bcryptjs` (12 salt rounds) before persistence.
- JWT signed with `JWT_SECRET` and delivered via `httpOnly`, `SameSite` cookies (`fitzone_token`).
- `protect` middleware verifies JWT and active account status (`isActive`); `authorize('admin')` enforces role-based access control on admin endpoints.
- Forgot/Reset password generates a cryptographically random token stored as a SHA-256 hash with a 15-minute expiration window.
- Email delivery provider for production password resets: **TBD** (currently logged on server / dev token returned only in `development` mode).

---

## 11. Database Architecture
MongoDB collections implemented via Mongoose schemas with timestamps and indexes:
1. **`Users`**: `fullName`, `email` (unique), `mobile`, `password` (hidden by default), `role` (`user` | `admin`), `avatar`, `gender`, `dateOfBirth`, `fitnessGoal`, `isActive`, `resetPasswordToken`, `resetPasswordExpire`.
2. **`MembershipPlans`**: `name`, `slug`, `durationMonths`, `durationDays`, `price`, `description`, `features[]`, `isRecommended`, `isActive`, `displayOrder`.
3. **`Memberships`**: `user` (ref `User`), `plan` (ref `MembershipPlan`), `payment` (ref `Payment`, unique), `startDate`, `expiryDate`, `status` (`active` | `expired` | `cancelled`), `isRenewal`, `reminderSent`.
4. **`Payments`**: `user` (ref `User`), `plan` (ref `MembershipPlan`), `razorpayOrderId` (unique), `razorpayPaymentId` (unique sparse), `razorpaySignature`, `amount`, `currency`, `status` (`created` | `pending` | `captured` | `failed`), `receiptNumber` (unique), `method`, `failureReason`, `paidAt`, `membershipActivated`.
5. **`Trainers`**: `name`, `specialty`, `experienceYears`, `bio`, `certifications[]`, `imageUrl`, `socialLinks`, `isActive`.
6. **`Gallery`**: `title`, `category`, `imageUrl`, `caption`, `isFeatured`.
7. **`Enquiries`**: `name`, `email`, `mobile`, `subject`, `message`, `status` (`new` | `in-progress` | `resolved`), `adminNotes`.

---

## 12. Membership Management
- **Confirmed Plans:**
  - **Monthly Membership:** 1 Month — **₹499**
  - **Six-Month (Half-Yearly) Membership:** 6 Months — **₹2,994** (Recommended Badge)
  - **Yearly Membership:** 12 Months — **₹5,988** *(implemented in `server/utils/seed.js`; additional plan tiers or discounts: TBD)*
- **Lifecycle Logic:**
  - New membership sets `startDate = now` and `expiryDate = now + durationMonths`.
  - Renewal while an active membership exists extends `startDate = current.expiryDate` and `expiryDate = current.expiryDate + durationMonths`.
  - Expired memberships automatically sync to `status: 'expired'` when queried.
  - Expiring-soon banner triggers in the User Dashboard when `remainingDays <= 7`.
  - Automated email/SMS expiry reminder scheduler: **TBD**.

---

## 13. Payment Gateway Integration
- **Mode:** Razorpay Test Mode initially (`rzp_test_...`).
- **Workflow:**
  1. Authenticated user selects a plan -> redirected to `/checkout/:planId` (or `/login` if unauthenticated).
  2. Frontend calls `POST /api/payments/create-order` with `planId`; backend reads authoritative price from `MembershipPlans` and creates a Razorpay order + `Payment` record (`created`).
  3. Frontend opens Razorpay Checkout modal.
  4. On success, frontend calls `POST /api/payments/verify`; backend verifies HMAC SHA256 signature, fetches payment from Razorpay API to confirm `status === 'captured'` and exact `amount`, marks `Payment` as `captured`, and activates `Membership` once.
  5. Webhook `POST /api/payments/webhook` validates `x-razorpay-signature` on raw JSON body for `payment.captured` and `payment.failed`.
  6. `GET /api/payments/:id/receipt` streams a branded PDF receipt.
- **Security:** `RAZORPAY_KEY_SECRET` and `RAZORPAY_WEBHOOK_SECRET` are strictly server-side in `server/.env`.

---

## 14. Admin Dashboard
- **KPIs (from live MongoDB queries):** Total Users, Active Memberships, Expired Memberships, Total Revenue, Monthly Revenue.
- **Charts & Tables:** 6-month revenue bar chart (Recharts) and Recent Transactions table.
- **Management Modules:** Users (search, activate/deactivate), Memberships (status filter), Payments (status filter), Trainers (add/delete), Gallery (add/delete), Contact Enquiries (status updates).
- **Reporting:** One-click CSV export for Users, Memberships, and Payments.

---

## 15. API Requirements
- **Health:** `GET /api/health`
- **Public:** `GET /api/public/plans`, `GET /api/public/plans/:id`, `GET /api/public/trainers`, `GET /api/public/gallery`, `POST /api/public/enquiries`
- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password/:token`
- **User (Protected):** `GET /api/user/dashboard`, `PUT /api/user/profile`, `PUT /api/user/change-password`, `DELETE /api/user/account` (self-service account deletion with password + `"DELETE"` confirmation, admin self-deletion blocked)
- **Payments (Protected + Webhook):** `POST /api/payments/create-order`, `POST /api/payments/verify`, `POST /api/payments/failed`, `GET /api/payments/:id/receipt`, `POST /api/payments/webhook`
- **Admin (`admin` role):** `GET /api/admin/analytics`, `GET /api/admin/users`, `PATCH /api/admin/users/:id/toggle-status`, `GET /api/admin/memberships`, `GET /api/admin/payments`, `PUT /api/admin/plans/:id`, `POST /api/admin/trainers`, `DELETE /api/admin/trainers/:id`, `POST /api/admin/gallery`, `DELETE /api/admin/gallery/:id`, `GET /api/admin/enquiries`, `PATCH /api/admin/enquiries/:id`

---

## 16. Security Requirements
- `helmet` security headers and `cors` restricted to `CLIENT_URL` with `credentials: true`.
- `express-rate-limit` backed by a persistent MongoDB TTL store (`RateLimitRecord`) with endpoint-specific limits (Failed Login: 5/15m IP + account cooldown, Registration: 5/1h, Forgot Password: 3/30m, Change Password: 5/15m, Payment Order: 10/10m, Account Deletion: 5/15m, General API: 300/15m; Razorpay webhook excluded).
- Input validation via `express-validator` and Mongoose schema validation.
- HTTP-only cookies for JWT; no credentials or secrets committed to source control (`.env.example` templates provided).

---

## 17. Responsive Design
- Mobile-first Tailwind CSS breakpoints (`sm`, `md`, `lg`) across all public pages, checkout, and dashboards.
- Collapsible mobile navigation drawer in `Navbar.jsx` and horizontally scrollable data tables in User & Admin dashboards.

---

## 18. Testing Requirements
- **Backend Unit Tests:** `node --test tests/*.test.js` covering membership date/renewal math and Razorpay HMAC verification.
- **Frontend Build Verification:** `npm run build` (`vite build`) ensuring zero bundling or JSX errors.
- **End-to-End & API Integration Tests (with live MongoDB Atlas & Razorpay Test Mode):** **TBD**.

---

## 19. Development Roadmap
- **Phase 1:** Project Setup & Documentation (`TASKS.md`, `PRD.md`, `Preferred-Design/`) — Complete
- **Phase 2–5:** Frontend UI, MongoDB Atlas Schemas, Backend REST APIs, Auth System — Implemented (awaiting `Preferred-Design/` alignment if custom Stitch assets are added)
- **Phase 6–8:** Razorpay Integration, User Dashboard, Admin Dashboard — Implemented
- **Phase 9–10:** Testing, Optimization & Deployment Preparation — Unit tests & build verified; live Atlas/Razorpay E2E & production hosting pending credentials/approval.

---

## 20. Deployment Requirements
- Separate environment configuration for `server/.env` and `client/.env` (see `docs/CONFIGURATION_GUIDE.md`).
- Production hosting targets (e.g., Render/Railway for Node API, Vercel/Netlify for Vite React client): **TBD** (awaiting user approval before deployment).
- Production Razorpay Live Mode switch & custom domain SSL configuration: **TBD**.

---

## 21. Future Enhancements
- Automated email/WhatsApp notifications for welcome emails, password resets, and 7-day membership expiry reminders.
- Attendance & QR-code gym check-in system.
- Workout & diet plan assignment module by trainers.
- Class booking & personal training session scheduler.
- Membership freeze/pause requests and promo/coupon codes.
