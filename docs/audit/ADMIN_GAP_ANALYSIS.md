# FitZone — Admin Dashboard Gap Analysis

**Date:** 2026-12-20  
**Scope:** Full-stack comparison of existing FitZone codebase against Advanced Gym Management & Admin Dashboard Upgrade requirements.

---

## 1. Existing Features (Available Today)
- **Auth & Security:** JWT HTTP-only cookies (`fitzone_token`), bcrypt password hashing, MongoDB-backed rate limiting (`RateLimitRecord`), account lockout (`failedLoginAttempts`, `lockUntil`), self-service account deletion (`DELETE /api/user/account`).
- **Basic Admin Analytics (`GET /api/admin/analytics`):** Total Users, Active/Expired Memberships, Total Payments, Total & Monthly Revenue, 6-month revenue bar chart, 8 recent transactions.
- **Basic Admin CRUD:** Users list + search + toggle active/inactive, Memberships list + status filter, Payments list + status filter, Plans edit (`PUT /api/admin/plans/:id`), Trainers add/delete, Gallery add/delete, Enquiries list + status update, CSV export.
- **Razorpay Test Mode:** Order creation, HMAC SHA256 verification, `payments.fetch()` confirmation, webhook (`payment.captured`, `payment.failed`), PDF receipt (`pdfkit`).

---

## 2. Partially Implemented Features
- **RBAC:** Only binary `user` vs `admin` roles exist; no granular permissions (`users.read`, `payments.refund`, `roles.manage`, etc.), no Super Admin protection, no staff roles (`manager`, `trainer`, `receptionist`).
- **Admin Dashboard UI:** Only 8 tabs; missing dedicated views for Refunds, Attendance, Coupons, CMS, Notifications, Reports, Roles & Permissions, Activity Logs, and Admin Security.
- **Trainer Management:** Supports add/delete only; missing edit, activate/deactivate, availability/schedules, member assignment, and appointments.
- **Membership Plans:** Supports editing existing plans only; missing plan creation, activation/deactivation, custom plans, manual extensions with reason, and coupons.

---

## 3. Missing Features (To Be Implemented)
1. **Granular RBAC & Role Management:** `Role` model + permission matrix (`super_admin`, `admin`, `manager`, `trainer`, `receptionist`, `member`), `requirePermission(...)` middleware, safe migration of existing `admin` accounts.
2. **Admin Security & Sessions:** RFC-6238 TOTP 2FA (encrypted secret at rest, QR enrollment, hashed single-use recovery codes), `AdminSession` tracking (revoke individual / logout all devices, inactivity timeout), login history, CSRF origin/header guard for sensitive admin mutations.
3. **Audit Logs:** Persistent `AuditLog` collection recording admin/staff actions with sanitized before/after snapshots, search, pagination, and export.
4. **Expanded Analytics & User Management:** Active/blocked/deleted user counts, upcoming expirations, today/monthly registrations, gross/refunded/net revenue, multi-chart analytics + date-range filters, member profile edits, extensions with mandatory reason.
5. **Coupons & Plan Lifecycle:** `Coupon` model (percentage/flat, expiry, usage limits, server-side discount validation on checkout), plan creation/activation, upgrade/downgrade.
6. **Razorpay Refunds & Reconciliation:** `Refund` model, full/partial Test Mode refunds (`razorpay.payments.refund()`), idempotency key, mandatory reason + confirmation, `refund.processed` webhook reconciliation, gross vs. net revenue.
7. **QR Attendance System:** `Attendance` model, signed time-limited QR tokens (replay-protected, membership-verified), check-in/check-out, manual staff entry with audit, daily/monthly reports.
8. **Website CMS & Notifications:** `WebsiteContent` model (hero, announcements, contact, hours, social links, FAQs, testimonials, banners with XSS sanitization + safe defaults), `Notification` model (in-app + email support, read/unread, preferences, duplicate prevention).
9. **Reports & Exports:** CSV, Excel-safe (formula-injection-protected), and PDF reports across all modules.
