# FitZone — External Credentials & Configuration Guide

FitZone requires **MongoDB Atlas** and **Razorpay (Test Mode)** credentials to run full database and payment flows. Follow these steps to configure them:

## 1. MongoDB Atlas Setup
1. Go to [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) and sign in or create a free account.
2. Create a free **M0 Sandbox** cluster.
3. Under **Database Access**, create a database user with a username and strong password (give it `readWriteAnyDatabase` or `Atlas admin` role).
4. Under **Network Access**, click **Add IP Address** and add your current IP (or `0.0.0.0/0` for local development).
5. Click **Connect** -> **Drivers** -> copy the connection string:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/fitzone?retryWrites=true&w=majority
   ```
6. Paste it as `MONGO_URI` in `server/.env`.

## 2. Razorpay Test Mode Setup
1. Go to [Razorpay Dashboard](https://dashboard.razorpay.com/) and sign in.
2. Switch the toggle at the top to **Test Mode**.
3. Go to **Account & Settings** -> **API Keys** -> **Generate Test Key**.
4. Copy **Key ID** (`rzp_test_...`) and **Key Secret**.
5. Put `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `server/.env`.
6. Put `VITE_RAZORPAY_KEY_ID` (the public Key ID only — NEVER the secret) in `client/.env`.
7. *(Optional for Webhooks)* Under **Webhooks**, add your webhook URL (`https://<your-domain>/api/payments/webhook`), select `payment.captured` and `payment.failed`, and copy the Webhook Secret into `RAZORPAY_WEBHOOK_SECRET` in `server/.env`.
