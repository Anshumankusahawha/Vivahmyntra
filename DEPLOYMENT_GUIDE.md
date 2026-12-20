# VivahMyntra – Production Deployment Guide

This guide walks through deploying the **VivahMyntra** monorepo (`client/` React + Vite frontend and `server/` Node.js + Express + MongoDB backend) to production safely without breaking authentication, CORS, uploads, or webhook integrations.

---

## 1. Architecture & Required Services

| Layer | Recommended Providers | Purpose |
| :--- | :--- | :--- |
| **Frontend Hosting** | Vercel, Netlify, or Cloudflare Pages | Serves static `client/dist` SPA over global CDN with automatic HTTPS |
| **Backend Hosting** | Render, Railway, DigitalOcean App Platform, or Ubuntu VPS (PM2 + Nginx) | Runs the Express API (`node server.js` in `server/`) |
| **Database** | MongoDB Atlas (M0+ / M10+ for production) | Stores Users, Vendors, Services, Bookings, Payments, Reviews, Notifications |
| **Image CDN** | Cloudinary | Stores service gallery images, profile photos, and category banners |
| **Transactional Email** | Gmail App Password (SMTP) or dedicated SMTP relay (Brevo / Resend / SES) | Sends welcome emails, booking alerts, payment receipts, and password reset links |
| **WhatsApp Notifications** | Meta WhatsApp Cloud API (optional / when enabled) | Sends vendor booking alerts and processes webhook `ACCEPT` / `REJECT` button replies |
| **Payments** | Manual UPI QR + UTR + Screenshot Verification | Built-in server-side verification workflow (`server/controllers/paymentController.js`) |

> **Important Note on Payment Proof Storage:**  
> Service photos use Cloudinary, while uploaded UPI payment proof screenshots are stored on local disk at `server/uploads/payment-proofs/`. On PaaS hosts with ephemeral containers (e.g., Render Web Services or Railway), attach a **persistent disk/volume** mounted at `server/uploads` so uploaded payment screenshots survive restarts and redeployments.

---

## 2. MongoDB Atlas Configuration

1. Log in to **MongoDB Atlas** and open your project cluster.
2. **Database Access:** Create a dedicated least-privilege database user with `readWrite` permissions on the `vivahmyntra` database. Avoid special URI characters or URL-encode them properly.
3. **Network Access (IP Whitelist):**
   - **Recommended:** Add the static outbound IP addresses of your backend host (Render/Railway static egress IPs or your VPS IP).
   - **Temporary fallback (dynamic IPs):** If your PaaS plan uses dynamic outbound IPs without static egress, you may temporarily allow `0.0.0.0/0` **only** together with strong username/password credentials and TLS enforced.
4. **Connection String (`MONGODB_URI`):**
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/vivahmyntra?retryWrites=true&w=majority
   ```
5. **Indexes:** Mongoose initializes the partial unique `utrNumber` index (`utrNumber_1`) cleanly at startup (`server/models/Payment.js`). Ensure the database user has index creation permissions on first deploy.

---

## 3. Environment Variables Setup

Never commit real `.env` files to Git (`.gitignore` excludes `.env` and `.env.*` while tracking `.env.example` templates). Set these directly in your hosting dashboard's **Environment Variables** settings.

### A. Backend Variables (`server`)

Refer to `server/.env.example`:

| Variable | Required in Production | Example / Notes |
| :--- | :--- | :--- |
| `NODE_ENV` | **Yes** | `production` (enables fail-closed `JWT_SECRET`, fail-closed WhatsApp HMAC, strict CORS, and hides error stack traces) |
| `PORT` | Platform-provided | Usually injected by host (defaults to `5000`) |
| `CLIENT_URL` | **Yes** | Primary frontend URL without trailing slash, e.g., `https://vivahmyntra.com` |
| `CORS_ORIGINS` | Recommended | Comma-separated additional allowed origins, e.g., `https://www.vivahmyntra.com` |
| `MONGODB_URI` | **Yes** | MongoDB Atlas SRV connection string |
| `JWT_SECRET` | **Yes** | Cryptographically random string (min 32–64 chars). Server refuses to start in `production` if missing |
| `CLOUD_NAME`, `API_KEY`, `API_SECRET` | **Yes** | Cloudinary credentials for uploading service/profile media |
| `ADMIN_EMAIL` | **Yes** | Initial superadmin login email seeded by `server/config/initAdmin.js` |
| `ADMIN_PASSWORD` | **Yes** | Strong superadmin password (use high-entropy passphrase; update regularly) |
| `UPI_ID`, `BUSINESS_UPI_ID` | **Yes** | Merchant UPI VPA used in payment config responses |
| `UPI_DISPLAY_NAME` | **Yes** | Display name shown on the payment screen (e.g., `VivahMyntra`) |
| `UPI_QR_IMAGE` | **Yes** | Public QR image path or URL (`/assets/payment/upi-qr.png`) |
| `ADVANCE_PAYMENT_AMOUNT` | **Yes** | Server-enforced advance booking amount (e.g., `1000`) |
| `EMAIL_SERVICE`, `EMAIL_USER`, `EMAIL_PASS` | Recommended | SMTP credentials (`nodemailer`); if omitted, emails fall back to console simulation mode |
| `WHATSAPP_APP_SECRET` | **Yes** (if webhook enabled) | Real Meta App Secret from App Settings → Basic used for `X-Hub-Signature-256` HMAC verification. In `production`, missing secret fails closed (returns `401`) |
| `WHATSAPP_VERIFY_TOKEN` | **Yes** (if webhook enabled) | Custom high-entropy token matching Meta App Dashboard webhook verification (server fails closed if missing) |
| `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_API_VERSION` | Required for outbound WhatsApp | Meta Graph API credentials (`v21.0`, permanent System User token in production). When absent, bookings succeed and generate `wa.me` fallback links |
| `WHATSAPP_USE_TEMPLATES`, `WHATSAPP_TEMPLATE_LANGUAGE`, `WHATSAPP_ADMIN_PHONE` | **Yes** (`WHATSAPP_USE_TEMPLATES=true` in prod) | Set `WHATSAPP_USE_TEMPLATES=true` once all VivahMyntra templates in `WHATSAPP_INTEGRATION_AUDIT.md` are approved in Meta WhatsApp Manager. `WHATSAPP_ADMIN_PHONE` optionally enables admin WhatsApp alerts |

### B. Frontend Variables (`client`)

Refer to `client/.env.example`. Configure these in Vercel / Netlify **before triggering the build** (Vite bakes `VITE_*` variables into the bundle at build time):

| Variable | Required | Example / Notes |
| :--- | :--- | :--- |
| `VITE_API_URL` | **Yes** | Full backend API URL including `/api` (e.g., `https://api.vivahmyntra.com/api`). All calls via `client/src/services/api.js` use this base URL |
| `VITE_UPI_ID` | Recommended | Non-secret merchant UPI ID display fallback |
| `VITE_UPI_DISPLAY_NAME` | Recommended | Display name (`VivahMyntra`) |
| `VITE_UPI_QR_IMAGE` | Recommended | Path to QR asset (`/assets/payment/upi-qr.png`) |

> **Security Check:** Never place `JWT_SECRET`, `MONGODB_URI`, `API_SECRET`, `EMAIL_PASS`, or `WHATSAPP_ACCESS_TOKEN` in any `VITE_*` variable.

---

## 4. Backend Deployment Steps (e.g., Render / Railway / VPS)

### Option A: Managed PaaS (Render / Railway)

1. Push your repository to GitHub/GitLab (`git status` should contain zero `.env` files).
2. Create a new **Web Service** pointing to the repository:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start` (runs `node server.js`)
   - **Health Check Path:** `/` (returns HTTP `200` with `VivahMyntra Backend Running`)
3. Attach a **Persistent Disk** mounted at `/opt/render/project/src/server/uploads` (or your host's `server/uploads` path) so `server/uploads/payment-proofs/` persists across deploys.
4. Add all required backend environment variables (including `NODE_ENV=production`).
5. Deploy and inspect runtime logs to confirm:
   - `MongoDB Connected Successfully`
   - `Admin account '...' is active and verified`
   - `Server running on port ...`
   - **Zero** Mongoose duplicate index warnings.

### Option B: Ubuntu VPS (PM2 + Nginx)

1. Install Node.js (v20+ LTS), PM2 (`npm install -g pm2`), and Nginx.
2. Clone repo, run `npm install --prefix server`, and populate `server/.env` with `chmod 600 server/.env`.
3. Start backend with PM2:
   ```bash
   cd server
   NODE_ENV=production pm2 start server.js --name vivahmyntra-api
   pm2 save
   ```
4. Configure Nginx reverse proxy (`api.vivahmyntra.com` -> `http://127.0.0.1:5000`) with `client_max_body_size 15M;` for multi-image uploads.

---

## 5. Frontend Deployment Steps (e.g., Vercel / Netlify)

### Vercel

1. Import the Git repository into Vercel.
2. Configure project settings:
   - **Root Directory:** `client`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add frontend environment variables (`VITE_API_URL=https://api.vivahmyntra.com/api`, etc.).
4. Configure SPA routing rewrites so React Router deep links (`/services`, `/vendor/dashboard`, `/admin/dashboard`) do not return HTTP 404 on page reload:
   Create `client/vercel.json`:
   ```json
   {
     "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }]
   }
   ```
5. Deploy and verify `VITE_API_URL` resolves to your live API in Network DevTools.

### Netlify

1. Configure **Base directory:** `client`, **Build command:** `npm run build`, **Publish directory:** `client/dist`.
2. Add SPA fallback rule in `client/public/_redirects`:
   ```text
   /* /index.html 200
   ```
3. Set `VITE_API_URL` and other `VITE_*` variables in Netlify Site Configuration, then trigger a fresh build.

---

## 6. Custom Domain & HTTPS Configuration

1. **DNS Setup:**
   - **Frontend (`vivahmyntra.com`, `www.vivahmyntra.com`):** Point `A`/`ALIAS` record (`@`) and `CNAME` (`www`) as instructed by Vercel or Netlify.
   - **Backend (`api.vivahmyntra.com`):** Add a `CNAME` record pointing `api` to your Render/Railway service domain (or `A` record to your VPS IP).
2. **HTTPS / TLS Certificates:**
   - Vercel, Netlify, Render, and Railway automatically provision and renew Let's Encrypt TLS certificates once DNS propagates.
   - On a custom VPS, install Certbot (`sudo certbot --nginx -d api.vivahmyntra.com`) to enforce HTTPS and auto-renew certificates.
3. **Sync CORS & Webhook URLs:**
   - Update backend `CLIENT_URL=https://vivahmyntra.com` and `CORS_ORIGINS=https://vivahmyntra.com,https://www.vivahmyntra.com`.
   - Update frontend `VITE_API_URL=https://api.vivahmyntra.com/api` and redeploy frontend so the new URL is compiled into `dist/`.
   - In Meta App Dashboard (WhatsApp Cloud API), configure the webhook callback URL to `https://api.vivahmyntra.com/api/whatsapp/webhook` and verify with your `WHATSAPP_VERIFY_TOKEN`.

---

## 7. Post-Deployment Verification Checklist

Run these checks right after production rollout:

1. **Health & CORS:**
   - Open `https://api.vivahmyntra.com/` -> confirm `200 OK`.
   - Open `https://vivahmyntra.com` -> open Browser DevTools (Console + Network) and verify services and categories load from `https://api.vivahmyntra.com/api/...` with zero CORS errors.
2. **Authentication & Role Separation:**
   - Test Client registration & login -> check welcome email delivery if SMTP is configured.
   - Test Vendor registration -> confirm login stays blocked (`403`) until Admin verifies the vendor, then test Vendor login after Admin approval.
   - Test Admin login at `/admin/login` and verify `/admin/dashboard` analytics load cleanly.
3. **Deep Link Refresh:**
   - Refresh directly on `/services`, `/vendor/dashboard`, and `/admin/dashboard` to confirm SPA fallback rewrites return `index.html` instead of 404.
4. **End-to-End Booking & Payment Proof Verification:**
   - Create a test service (with image upload to Cloudinary), place a test booking as a client, accept as vendor, and confirm availability blocks the booked date (`409` on duplicate).
   - Submit a test UPI UTR + PNG/JPG proof screenshot (or verify payment screen loads QR), verify Admin can view `/api/payments/:paymentId/screenshot`, approve/reject, and generate receipt ID. Clean up test data afterwards.
5. **WhatsApp & SMTP Delivery (if configured):**
   - Trigger Forgot Password email and verify receipt in inbox (not spam).
   - Confirm `GET /api/admin/whatsapp/status` reports `configured: true`, `appSecret: "Configured"`, `verifyToken: "Configured"`, and `useTemplates: true` (for production).
   - Send a Meta Webhook test ping to `https://api.vivahmyntra.com/api/whatsapp/webhook` (subscribed to `messages`) and verify `200 OK` HMAC verification in server logs.
   - Verify all required Meta templates (`vivah_vendor_booking_alert`, `vivah_booking_submitted`, `vivah_booking_accepted`, `vivah_booking_rejected`, `vivah_payment_submitted`, `vivah_payment_verified`, `vivah_payment_rejected`, `vivah_vendor_booking_cancelled`) show **Approved** status in Meta WhatsApp Manager (see `WHATSAPP_INTEGRATION_AUDIT.md`).
6. **Responsive Mobile Check:**
   - Open the live domain on a real phone (iOS Safari / Android Chrome) and test navigation drawer, booking modal, and vendor/admin card layouts.
