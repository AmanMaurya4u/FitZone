# FitZone — Database Audit Report

**Scope:** MongoDB Atlas connection (`server/config/db.js`) & 7 Mongoose models (`server/models/*`)

---

## 1. Schema & Index Review

| Collection / Model | Key Fields & Relationships | Indexes Verified |
| --- | --- | --- |
| `User` | `fullName`, `email` (unique), `mobile` (`^[6-9]\d{9}$`), `password` (`select: false`), `role` (`user` \| `admin`), `isActive`, `resetPasswordToken` | `email` (unique), `{ role: 1, createdAt: -1 }` |
| `MembershipPlan` | `name` (unique), `slug` (unique), `durationMonths`, `durationDays`, `price`, `features[]`, `isRecommended`, `isActive` | `{ displayOrder: 1, price: 1 }` |
| `Membership` | `user` (ref `User`), `plan` (ref `MembershipPlan`), `payment` (ref `Payment`, **unique**), `startDate`, `expiryDate`, `status` | `{ user: 1, status: 1, expiryDate: -1 }`, `{ expiryDate: 1 }` |
| `Payment` | `user` (ref `User`), `plan` (ref `MembershipPlan`), `razorpayOrderId` (unique), `razorpayPaymentId` (unique sparse), `amount`, `status`, `receiptNumber` (unique), `membershipActivated` | `{ user: 1, createdAt: -1 }`, `{ status: 1, createdAt: -1 }` |
| `Trainer` | `name`, `specialty`, `experienceYears`, `bio`, `certifications[]`, `imageUrl`, `isActive` | `{ isActive: 1, createdAt: -1 }` |
| `Gallery` | `title`, `category` (enum), `imageUrl`, `caption`, `isFeatured` | `{ category: 1, createdAt: -1 }` |
| `Enquiry` | `name`, `email`, `mobile`, `subject`, `message`, `status` (`new` \| `in-progress` \| `resolved`) | `{ status: 1, createdAt: -1 }` |

---

## 2. Database Findings
- **Duplicate Activation Protection:** `Membership.payment` has `unique: true`, guaranteeing at the database layer that a single payment can never activate more than one membership even under concurrent webhook + client verification requests.
- **Current Connectivity Issue (`BUG-002` / Deployment Config):** Local `GET /api/health` currently reports `database.connected: false` (`readyState: 0`) because the current host IP is not whitelisted in MongoDB Atlas Network Access, and `db.js` does not auto-retry after startup failure.
- **Mobile Regex Limitation (`LOW`):** `User.mobile` enforces `/^[6-9]\d{9}$/` (10-digit Indian mobile numbers). If international members register, this validation will reject non-Indian numbers.
