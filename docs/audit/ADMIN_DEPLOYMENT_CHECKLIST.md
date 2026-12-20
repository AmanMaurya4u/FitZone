# FitZone — Admin Deployment Checklist

1. **GitHub:** Review `git status` (confirm `.env` files are excluded) and push changes.
2. **Render (Backend):**
   - Set `NODE_ENV=production`, `TRUST_PROXY_HOPS=1`, `CLIENT_URL=https://<your-vercel-domain>.vercel.app`.
   - Add `TOTP_ENCRYPTION_KEY`, `QR_SIGNING_SECRET`, and `ADMIN_IDLE_TIMEOUT_MINUTES=60`.
   - Ensure Razorpay Test Mode keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) and `MONGO_URI` are set.
   - Redeploy Render (`npm install` && `npm start`). `seedDatabaseIfEmpty()` will automatically seed the 6 `Role` documents idempotently on startup without touching existing users.
3. **Vercel (Frontend):**
   - Confirm `client/vercel.json` points `/api/:path*` to `https://fitzone-2.onrender.com/api/:path*`.
   - Confirm `VITE_API_URL=/api` and `VITE_RAZORPAY_KEY_ID=rzp_test_...`.
   - Redeploy Vercel.
4. **Post-Deploy Verification:**
   - Check `https://<your-vercel-domain>.vercel.app/api/health`.
   - Log in as Admin → enable 2FA in **Security** tab → verify **Dashboard**, **Plans & Coupons**, **Attendance**, **Website Content**, **Reports**, **Roles & Permissions**, and **Activity Logs**.
