# FitZone — Prioritized Bug-Fix Roadmap

**Status:** Awaiting User Approval before modifying application code.

---

## Prioritized Issue Register

| Bug ID | Title | Severity | Module | File & Line |
| --- | --- | --- | --- | --- |
| `BUG-001` | Placeholder Render URL in `vercel.json` | **CRITICAL** | Deployment | `client/vercel.json:4` |
| `BUG-009` | 2 Critical `mongodb` driver advisories (`mongoose@8.x`) | **CRITICAL** | Security / Deps | `server/package.json:18` |
| `BUG-002` | No MongoDB auto-reconnect or startup retry loop | **HIGH** | Database / Backend | `server/config/db.js:6-34` |
| `BUG-003` | Forgot Password lacks production email transport | **HIGH** | Auth / Backend | `server/controllers/authController.js:66-89` |
| `BUG-005` | 930.76 kB single JS bundle (no route code splitting) | **MEDIUM** | Performance / Frontend | `client/src/App.jsx:6-28` |
| `BUG-006` | Admin Dashboard missing `totalPayments` KPI & Plan Edit UI | **MEDIUM** | Admin / Frontend | `client/src/pages/AdminDashboardPage.jsx:31-54` |
| `BUG-004` | Unbounded queries (no pagination) on Admin lists | **MEDIUM** | Backend / Admin | `server/controllers/adminController.js:83-140` |
| `BUG-007` | Admin tables lack pagination UI | **MEDIUM** | Frontend / Admin | `client/src/pages/AdminDashboardPage.jsx:110-140` |
| `BUG-008` | Workouts/Nutrition/Progress pages use local state only | **MEDIUM** | Full-Stack | `client/src/pages/NutritionPage.jsx`, `ProgressPage.jsx`, `WorkoutsPage.jsx` |
| `BUG-010` | Stray 90-byte `package-lock.json` in project root | **LOW** | Structure | `package-lock.json` |

---

## Recommended Fix Phases (Pending Approval)

### Phase A — Production Unblockers (Immediate)
1. **`BUG-001`:** Replace `https://YOUR-RENDER-BACKEND.onrender.com` in `client/vercel.json` with your actual Render backend URL and redeploy Vercel + Render; whitelist `0.0.0.0/0` in MongoDB Atlas Network Access.
2. **`BUG-002`:** Update `server/config/db.js` to derive `connected` from `mongoose.connection.readyState === 1`, attach connection event listeners, and retry connection automatically on transient startup failures.

### Phase B — Security & Core Reliability
3. **`BUG-003`:** Integrate Nodemailer SMTP in `authController.js` (`forgotPassword`) with env vars (`SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`).
4. **`BUG-009`:** *(Requires explicit approval)* Upgrade `mongoose` from `^8.9.5` to `^9.13.6` and re-run all backend & DB integration tests.

### Phase C — Performance & Admin Completeness
5. **`BUG-005`:** Add `React.lazy()` + `Suspense` route-level code splitting in `client/src/App.jsx` to bring initial JS bundle well under `500 kB`.
6. **`BUG-006` / `BUG-004` / `BUG-007`:** Add `Total Payments` KPI card and a `Plans` edit tab in `AdminDashboardPage.jsx`, plus pagination (`page`, `limit`) on admin list endpoints and tables.

### Phase D — Cleanup & Optional Persistence
7. **`BUG-010`:** Remove stray root `package-lock.json` (`90` bytes) after approval.
8. **`BUG-008`:** Optionally add MongoDB models/APIs for `WorkoutLog`, `NutritionLog`, and `WeightLog` if cross-device persistence is required.
