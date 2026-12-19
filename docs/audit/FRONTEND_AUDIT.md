# FitZone — Frontend Audit Report

**Scope:** `client/index.html`, `client/tailwind.config.js`, `client/vercel.json`, `client/src/**/*`

---

## 1. Architecture & UI Alignment
- All 21 routes in [App.jsx](../../client/src/App.jsx) are wired: Home, About, Services, Trainers, Plans, Gallery, BMI Calculator, Contact, Workouts, Exercises, Nutrition, Progress, Login, Register, Forgot Password, Reset Password, Checkout, Payment Success/Failed/Pending, User Dashboard, Admin Dashboard, and 404.
- Google Stitch tokens (`#0A0A0A`, `#151515`, `#1C1B1B`, `#C6FF00`, `Bebas Neue`, `Inter`, `JetBrains Mono`, `260px` sidebar) are preserved across `DashboardSidebarLayout.jsx`, `MainLayout.jsx`, and pages.

---

## 2. Confirmed Frontend Bugs & Findings

### `BUG-005` — Large Single JS Bundle (930.76 kB) Without Code Splitting (`MEDIUM`)
- **File:** `client/src/App.jsx` (lines 6–28)
- **Root Cause:** All 21 page components (including heavy libraries like `recharts` and `framer-motion`) are eagerly imported in `App.jsx`, producing a `930.76 kB` (`270.01 kB` gzip) main JS chunk that triggers Vite's `>500 kB` warning.
- **Expected:** Route-level lazy loading (`React.lazy` + `Suspense`) so public visitors do not download Admin/Recharts code on initial load.
- **Fix:** Convert page imports in `App.jsx` to `lazy(() => import(...))` wrapped in `<Suspense>`.

### `BUG-006` — Admin Dashboard Missing Plan Management UI & `totalPayments` KPI (`MEDIUM`)
- **File:** `client/src/pages/AdminDashboardPage.jsx` (lines 31–54, 240–275)
- **Root Cause:** Backend provides `stats.totalPayments` (`adminController.js:73`) and `PUT /api/admin/plans/:id` (`adminRoutes.js:24`), but `AdminDashboardPage.jsx` only renders 5 KPI cards (omitting `totalPayments`) and has no tab/form to edit membership plans.
- **Expected:** Admin can view Total Payments KPI and edit plan prices/features/recommended status from the Admin Dashboard.
- **Fix:** Add `Total Payments` KPI card and a `Plans` management tab in `AdminDashboardPage.jsx`.

### `BUG-007` — Missing Pagination on Admin Tables (`MEDIUM`)
- **File:** `client/src/pages/AdminDashboardPage.jsx` (lines 110–140)
- **Root Cause:** Users, Memberships, and Payments tabs fetch and render all MongoDB documents in a single unpaginated table.
- **Expected:** Server-side or client-side pagination (`page`, `limit`) for scalability as records grow.

### `BUG-008` — Fitness Hub Pages Use Local State Instead of MongoDB Persistence (`MEDIUM`)
- **Files:** `client/src/pages/WorkoutsPage.jsx`, `client/src/pages/NutritionPage.jsx`, `client/src/pages/ProgressPage.jsx`
- **Root Cause:** Meal logs, weight entries, and workout timer completions are stored in component `useState` and reset on page refresh.
- **Expected:** Optional backend models/endpoints if persistent fitness tracking across devices is desired (post-PRD enhancement).

---

## 3. Positive Checks
- Password visibility toggles exist on both `LoginPage.jsx` and `RegisterPage.jsx`.
- PDF receipt URLs in `UserDashboardPage.jsx` and `PaymentSuccessPage.jsx` use `API_BASE_URL` (`/api`) rather than hardcoded `localhost`.
- Axios `fitzone:unauthorized` interceptor clears `AuthContext` state on `401`.
