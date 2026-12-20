# VivahMyntra – WhatsApp Business Cloud API Integration Audit & Verification

**Audit Date:** December 12, 2026  
**Scope:** End-to-end backend, webhook, security, business workflow, message template, and frontend audit of the Meta WhatsApp Business Cloud API integration in **VivahMyntra**.  
**Important:** No real WhatsApp messages were dispatched during this audit; all automated tests used mocks and controlled payloads. Actual secret values are intentionally omitted from this document.

---

## 1. Existing Integration Architecture

VivahMyntra integrates directly with the official **Meta WhatsApp Business Cloud API** (`https://graph.facebook.com/<WHATSAPP_API_VERSION>/<WHATSAPP_PHONE_NUMBER_ID>/messages`) from the Node.js/Express backend (`server/`). No unofficial WhatsApp automation libraries are used.

- **Outbound Notifications:** Business controllers (`bookingController.js`, `paymentController.js`, `adminController.js`, `authController.js`, `whatsappController.js`) invoke non-blocking notification helpers in `server/utils/whatsappService.js`. Outbound delivery supports:
  - **Template Mode (`WHATSAPP_USE_TEMPLATES=true`):** Sends approved Meta template payloads (`type: "template"`) with validated, sanitized body parameters (and optional quick-reply button payloads). Required for business-initiated notifications outside the 24-hour customer service window in production.
  - **Session / Test Number Mode (`WHATSAPP_USE_TEMPLATES=false`, default for Step 1 testing):** Sends interactive reply-button messages (`type: "interactive"`) for vendor booking alerts (`Accept Booking` / `Reject Booking`) and formatted text messages (`type: "text"`) within an open 24-hour customer service window.
- **Inbound Webhooks & Interactive Actions:** `server/routes/whatsappRoutes.js` exposes `/api/whatsapp/webhook`:
  - `GET /api/whatsapp/webhook` handles Meta's subscription verification handshake (`hub.mode`, `hub.verify_token`, `hub.challenge`).
  - `POST /api/whatsapp/webhook` validates `X-Hub-Signature-256` against the raw request buffer (`req.rawBody` captured in `server/server.js`), deduplicates inbound message IDs, updates delivery status callbacks (`sent`, `delivered`, `read`, `failed`), and processes vendor `ACCEPT` / `REJECT` actions (from interactive reply buttons, template quick-reply buttons, or text fallback).
- **Tracking & Admin Visibility:** `server/models/Booking.js` persists `whatsappTracking` (`vendorNotification`, `vendorResponse`, `customerNotification`, `paymentNotification`, and `history[]`). Admins inspect tracking and retry failed vendor alerts via `client/src/pages/Admin/ManageBookings.jsx` and `/api/admin/bookings/:id/retry-whatsapp`.
- **Frontend Integration:** The React + Vite frontend (`client/`) contains **zero** WhatsApp API secrets or direct Graph API calls. Customer-facing pages (`Home.jsx`, `ServiceDetails.jsx`, `VendorProfile.jsx`) generate safe public `https://wa.me/<phone>?text=...` click-to-chat links, while vendor forms (`VendorAuth.jsx`, `EditVendorProfile.jsx`) collect `whatsappNumber` and admin UI (`ManageBookings.jsx`) displays tracking metadata and triggers authenticated retries.

---

## 2. Files and Routes Involved

### Backend Files
- [server/server.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/server.js) — Captures `req.rawBody` via `express.json({ verify })` and mounts `/api/whatsapp`.
- [server/routes/whatsappRoutes.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/routes/whatsappRoutes.js) — Registers `GET /api/whatsapp/webhook` and `POST /api/whatsapp/webhook`.
- [server/controllers/whatsappController.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/controllers/whatsappController.js) — `verifyWebhook`, `handleWebhook`, and `processVendorAction`.
- [server/utils/whatsappService.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/utils/whatsappService.js) — Core Graph API client, phone normalization, HMAC verification, template catalog/validator, retry/timeout logic, and workflow dispatchers.
- [server/controllers/bookingController.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/controllers/bookingController.js) — Triggers vendor booking alert, customer booking submission alert, vendor dashboard acceptance/rejection customer alerts, and vendor cancellation alert.
- [server/controllers/paymentController.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/controllers/paymentController.js) — Triggers customer payment submission acknowledgment and optional admin payment pending alert.
- [server/controllers/adminController.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/controllers/adminController.js) — Triggers customer payment verification/rejection/screenshot-request alerts, `retryVendorWhatsAppNotification`, and `getWhatsAppConfigStatus`.
- [server/controllers/authController.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/controllers/authController.js) — Triggers optional admin alert on vendor registration.
- [server/routes/adminRoutes.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/routes/adminRoutes.js) — Admin-protected `POST /api/admin/bookings/:id/retry-whatsapp` and `GET /api/admin/whatsapp/status`.
- [server/models/Booking.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/models/Booking.js) — `vendorResponseSource` and `whatsappTracking` schema.
- [server/models/User.js](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/models/User.js) — `whatsappNumber`, `whatsappConsent`, and `whatsappOptedOut` fields.
- [server/.env.example](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/server/.env.example) — Placeholder environment variable documentation.

### Frontend Files
- [client/src/pages/Admin/ManageBookings.jsx](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/client/src/pages/Admin/ManageBookings.jsx) — Displays WhatsApp tracking cards and admin retry button.
- [client/src/components/Vendor/BookingDetailsModal.jsx](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/client/src/components/Vendor/BookingDetailsModal.jsx) — Shows `via WhatsApp` response badge.
- [client/src/pages/Vendor/VendorAuth.jsx](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/client/src/pages/Vendor/VendorAuth.jsx) & [client/src/pages/Vendor/EditVendorProfile.jsx](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/client/src/pages/Vendor/EditVendorProfile.jsx) — Vendor `whatsappNumber` input.
- [client/src/pages/Home.jsx](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/client/src/pages/Home.jsx), [client/src/pages/ServiceDetails.jsx](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/client/src/pages/ServiceDetails.jsx), [client/src/pages/VendorProfile.jsx](file:///c:/Users/Anshuman%20Kushwaha/OneDrive/Desktop/react/Vivah/client/src/pages/VendorProfile.jsx) — Public `wa.me` chat links.

### API Routes
| Method & Path | Auth | Purpose |
| :--- | :--- | :--- |
| `GET /api/whatsapp/webhook` | `hub.verify_token` | Meta webhook URL verification challenge |
| `POST /api/whatsapp/webhook` | `X-Hub-Signature-256` HMAC | Inbound messages, button clicks, and status callbacks |
| `POST /api/admin/bookings/:id/retry-whatsapp` | JWT + Admin | Retry failed/skipped vendor booking notification |
| `GET /api/admin/whatsapp/status` | JWT + Admin | Non-secret WhatsApp config & template catalog status |

---

## 3. Environment Variables and Their Purpose

All WhatsApp credentials reside exclusively in `server/.env` (excluded from Git via `.gitignore`).

| Variable | Purpose | Current State in Audit |
| :--- | :--- | :--- |
| `WHATSAPP_PHONE_NUMBER_ID` | Meta Phone Number ID used in `POST /{version}/{phoneNumberId}/messages` | Present in `server/.env`; numeric validation enforced in code |
| `WHATSAPP_BUSINESS_ACCOUNT_ID` | Meta WABA ID (`waba_id`) for account identification and template management | Present in `server/.env`; reported in `/api/admin/whatsapp/status` |
| `WHATSAPP_ACCESS_TOKEN` | Bearer token for Meta Graph API authorization header | Present in `server/.env`; verify if 24h temporary vs permanent System User token |
| `WHATSAPP_VERIFY_TOKEN` | Shared secret verified against `hub.verify_token` on `GET /api/whatsapp/webhook` | Present in `server/.env`; hardcoded code fallback removed |
| `WHATSAPP_APP_SECRET` | Meta App Secret used for `X-Hub-Signature-256` HMAC-SHA256 validation | **Attention:** `server/.env` currently holds a custom placeholder string rather than the real Meta App Dashboard App Secret |
| `WHATSAPP_API_VERSION` | Configurable Meta Graph API version (e.g., `v21.0`) | Present (`v21.0`); normalized by `getWhatsAppApiVersion()` |
| `CLIENT_URL` | Base frontend URL used to build `/payment/:id`, `/services`, `/my-bookings` links | Present in `server/.env` |
| `WHATSAPP_USE_TEMPLATES` | `"true"` sends Meta template messages (`type: "template"`); `"false"` uses interactive/text session messages | Optional (recommended `"true"` in production once templates are approved) |
| `WHATSAPP_TEMPLATE_LANGUAGE` | Default template language code (defaults to `en`) | Optional |
| `WHATSAPP_ADMIN_PHONE` | Optional admin phone (E.164) for optional admin WhatsApp alerts | Optional (not set = admin alerts cleanly skipped) |

---

## 4. Meta Dashboard Configuration Required

1. **Meta App Dashboard → App Settings → Basic:** Copy the real **App Secret** into `WHATSAPP_APP_SECRET` on your backend host (never expose it in frontend or Git).
2. **WhatsApp → API Setup (Step 1 vs Step 2):**
   - Step 1 provides a test phone number, temporary 24-hour token, Phone Number ID, and WABA ID.
   - Step 2 requires adding a real business phone number, completing Meta Business Verification, and generating a permanent **System User** access token with `whatsapp_business_messaging` and `whatsapp_business_management` permissions.
3. **WhatsApp → Configuration → Webhook:** Register your public HTTPS callback URL (`/api/whatsapp/webhook`), verify token (`WHATSAPP_VERIFY_TOKEN`), and subscribe to the `messages` field.
4. **WhatsApp Manager → Message Templates:** Create and get approval for all required `UTILITY` templates before enabling `WHATSAPP_USE_TEMPLATES=true` in production.

---

## 5. Test Number Setup Instructions (Meta Step 1: Try it out)

The codebase is verified to work with Meta's **Step 1 Test Number** without hardcoding test IDs:

1. **Whitelist Test Recipients:** In Meta Developer Dashboard → **WhatsApp → API Setup**, add up to 5 recipient mobile numbers (your vendor test phone and customer test phone) under the **To** dropdown and verify them via OTP.
2. **Configure Backend Environment (Development):**
   - Set `WHATSAPP_PHONE_NUMBER_ID` to Meta's test Phone Number ID.
   - Set `WHATSAPP_BUSINESS_ACCOUNT_ID` to Meta's test WABA ID.
   - Set `WHATSAPP_ACCESS_TOKEN` to the generated temporary 24h access token.
   - Set `WHATSAPP_APP_SECRET` to your Meta App's real **App Secret** (from **App Settings → Basic**).
   - Keep `WHATSAPP_USE_TEMPLATES=false` for interactive/text testing.
3. **Open the 24-Hour Customer Service Window:** Because custom templates are not approved yet in Step 1, send a `"Hi"` WhatsApp message from your whitelisted test phone to Meta's test number before testing `interactive` or `text` notifications.
4. **Expose Local Webhook via HTTPS:** Start the backend locally (`npm run dev` in `server/`) and expose port `5000` with an HTTPS tunnel (e.g., `ngrok http 5000` or Cloudflare Tunnel), then verify `https://<tunnel-domain>/api/whatsapp/webhook` in Meta Dashboard.

---

## 6. Production Phone Number Setup Instructions (Meta Step 2)

Before switching VivahMyntra to your real WhatsApp Business number:

1. **Add & Verify Business Phone Number:** In Meta Business Portfolio → **WhatsApp Manager → Phone Numbers**, add your real business phone number (must not be actively registered on standard WhatsApp/WhatsApp Business mobile app) and complete OTP verification.
2. **Business Verification & Display Name:** Complete Meta Business Verification and get your business display name ("VivahMyntra") approved.
3. **Permanent System User Token:** In Meta Business Settings → **Users → System Users**, create an admin/employee System User, assign your WhatsApp Business Account (`whatsapp_business_messaging`, `whatsapp_business_management`), and generate a **non-expiring System User Access Token** (never use a 24h temporary token in production).
4. **Payment Method in Meta Billing:** Attach a valid payment method in Meta Business Suite for conversation/template charges (even within free service tiers, Meta may block production template sends without billing configured).
5. **Production Backend Environment:**
   - Set `NODE_ENV=production`.
   - Set production `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_API_VERSION=v21.0`, and `CLIENT_URL=https://vivahmyntra.com`.
   - Set `WHATSAPP_USE_TEMPLATES=true` once all templates below show **Approved** status in Meta WhatsApp Manager.

---

## 7. Webhook Callback URL and Subscription Requirements

- **Callback URL:** `https://<your-api-domain>/api/whatsapp/webhook` (e.g., `https://api.vivahmyntra.com/api/whatsapp/webhook`). Must be valid HTTPS with a trusted TLS certificate (Meta rejects self-signed certificates and plain HTTP).
- **Verify Token:** Must exactly match `WHATSAPP_VERIFY_TOKEN` in backend environment variables.
- **Webhook Fields Subscription:** Subscribe to **`messages`** (covers inbound messages, interactive button replies, template quick-reply buttons, and outbound delivery status callbacks: `sent`, `delivered`, `read`, `failed`).
- **CORS & Body Parser Compatibility:** `server/server.js` allows requests with no `Origin` header (server-to-server Meta webhook POSTs) and captures `req.rawBody` via `express.json({ verify })` so `X-Hub-Signature-256` validates byte-for-byte.

---

## 8. Message Template Requirements

**Important:** No templates have been submitted or approved in Meta WhatsApp Manager by this audit. When `WHATSAPP_USE_TEMPLATES=true`, the backend validates and formats payloads matching the catalog below. Every template below requires manual creation and Meta approval before production use.

| Template Key (`code`) | Default Template Name | Language | Category | Purpose | Required Body Parameters (in order) | Triggering Workflow | Configured in Code | Meta Approval Status |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `vendor_new_booking` | `vivah_vendor_booking_alert` | `en` | `UTILITY` | Alert vendor of new booking request (optional 2 quick-reply buttons if `WHATSAPP_TEMPLATE_VENDOR_HAS_BUTTONS=true`) | `1: vendorName`, `2: customerName`, `3: serviceTitle`, `4: eventDate`, `5: bookingId`, `6: totalAmount`, `7: advanceAmount` | `createBooking`, `retryVendorWhatsAppNotification` | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `customer_booking_submitted` | `vivah_booking_submitted` | `en` | `UTILITY` | Confirm to customer that booking request was sent to vendor | `1: customerName`, `2: serviceTitle`, `3: vendorName`, `4: eventDate`, `5: bookingId` | `createBooking` | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `customer_booking_accepted` | `vivah_booking_accepted` | `en` | `UTILITY` | Notify customer of vendor acceptance + payment link | `1: customerName`, `2: vendorName`, `3: serviceTitle`, `4: eventDate`, `5: bookingId`, `6: advanceAmount`, `7: paymentLink` | `processVendorAction` (ACCEPT), `updateBookingStatus` (Accepted/Confirmed) | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `customer_booking_rejected` | `vivah_booking_rejected` | `en` | `UTILITY` | Notify customer politely of rejection + explore link | `1: customerName`, `2: vendorName`, `3: serviceTitle`, `4: eventDate`, `5: bookingId`, `6: browseServicesLink` | `processVendorAction` (REJECT), `updateBookingStatus` (Rejected) | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `customer_payment_submitted` | `vivah_payment_submitted` | `en` | `UTILITY` | Acknowledge UPI payment proof submission (no UTR/proof URL) | `1: customerName`, `2: serviceTitle`, `3: bookingId`, `4: advanceAmount` | `submitManualPaymentProof` | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `customer_payment_verified` | `vivah_payment_verified` | `en` | `UTILITY` | Confirm admin payment approval with receipt ref | `1: customerName`, `2: serviceTitle`, `3: bookingId`, `4: receiptNumber`, `5: advanceAmount`, `6: remainingAmount` | `approveAdminPayment` | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `customer_payment_rejected` | `vivah_payment_rejected` | `en` | `UTILITY` | Notify customer that payment proof was rejected or needs re-upload | `1: customerName`, `2: serviceTitle`, `3: bookingId`, `4: reason`, `5: paymentLink` | `rejectAdminPayment`, `requestNewPaymentScreenshot` | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `vendor_booking_cancelled` | `vivah_vendor_booking_cancelled` | `en` | `UTILITY` | Notify vendor when customer cancels pending booking | `1: vendorName`, `2: customerName`, `3: serviceTitle`, `4: eventDate`, `5: bookingId` | `cancelBooking` | Yes (`whatsappService.js`) | Requires Meta setup & approval |
| `admin_new_vendor` | `vivah_admin_new_vendor` | `en` | `UTILITY` | Optional admin alert for new vendor registration | `1: businessName`, `2: ownerName`, `3: city` | `registerVendor` (only when `WHATSAPP_ADMIN_PHONE` is set) | Yes (`whatsappService.js`) | Optional; requires Meta setup & approval |
| `admin_new_booking` | `vivah_admin_new_booking` | `en` | `UTILITY` | Optional admin alert for new booking | `1: bookingId`, `2: serviceTitle`, `3: eventDate`, `4: totalAmount` | `createBooking` (only when `WHATSAPP_ADMIN_PHONE` is set) | Yes (`whatsappService.js`) | Optional; requires Meta setup & approval |
| `admin_payment_pending` | `vivah_admin_payment_pending` | `en` | `UTILITY` | Optional admin alert for payment proof pending review | `1: bookingId`, `2: serviceTitle`, `3: advanceAmount` | `submitManualPaymentProof` (only when `WHATSAPP_ADMIN_PHONE` is set) | Yes (`whatsappService.js`) | Optional; requires Meta setup & approval |

*(Note: All template names and default language can be overridden via `WHATSAPP_TEMPLATE_*` and `WHATSAPP_TEMPLATE_LANGUAGE` environment variables if your approved names in Meta differ.)*

---

## 9. Customer / Vendor / Admin Notification Workflows

| Role | Event | Recipient Phone Source | Implementation Status | Non-Blocking | Sensitive Data Guard |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Vendor** | New booking request | `vendor.whatsappNumber \|\| vendor.phone` (respects `whatsappOptedOut`) | Implemented (interactive + template) | Yes | Omits customer email/phone before acceptance |
| **Vendor** | Booking cancelled by customer | `vendor.whatsappNumber \|\| vendor.phone` | Implemented (`cancelBooking`) | Yes | Only booking ID, service, date, customer name |
| **Vendor** | Action confirmation (`ACCEPT`/`REJECT`) | Normalized `senderPhone` from webhook | Implemented (`sendVendorActionConfirmation`) | Yes | Confirms action only |
| **Customer** | Booking request submitted | `booking.customerPhone` | Implemented (`createBooking`) | Yes | No sensitive data |
| **Customer** | Booking accepted by vendor | `booking.customerPhone` | Implemented (webhook + dashboard) | Yes | Link to `/payment/:bookingId` only |
| **Customer** | Booking rejected by vendor | `booking.customerPhone` | Implemented (webhook + dashboard) | Yes | Link to `/services` only |
| **Customer** | Payment proof submitted | `booking.customerPhone` | Implemented (`submitManualPaymentProof`) | Yes | **No UTR, no screenshot URL** |
| **Customer** | Payment approved by admin | `booking.customerPhone` | Implemented (`approveAdminPayment`) | Yes | Uses receipt ref / masked UTR (`****1234`); **no screenshot URL** |
| **Customer** | Payment rejected / re-upload requested | `booking.customerPhone` | Implemented (`rejectAdminPayment`, `requestNewPaymentScreenshot`) | Yes | Rejection reason + `/payment/:bookingId` link; **no screenshot URL** |
| **Admin** | New vendor / booking / payment pending | `process.env.WHATSAPP_ADMIN_PHONE` | Optional (implemented; skips safely when env unset) | Yes | **No Aadhaar/PAN/docs, no UTR, no screenshot URL** |

---

## 10. Security Findings

1. **Frontend Bundle & Git Safety (Verified Clean):**
   - `.gitignore` properly excludes `.env`, `.env.*`, `server/.env`, and `server/.env.*`. `git ls-files` confirmed zero `.env` files are tracked.
   - `client/src` and `client/dist` contain zero WhatsApp tokens, app secrets, or `WHATSAPP_*` variables.
   - `server/.env.example` contains placeholders only.
2. **Endpoint Access Control (Verified):**
   - `POST /api/admin/bookings/:id/retry-whatsapp` and `GET /api/admin/whatsapp/status` require `verifyToken` + `isAdmin`.
   - No unauthenticated outbound WhatsApp trigger endpoint exists.
3. **Critical Security Issues Found & Fixed During Audit:**
   - **Hardcoded `WHATSAPP_VERIFY_TOKEN` Fallback & Token Logging:** `whatsappController.js` previously fell back to `"vivah_whatsapp_verify_token_2026"` when env was unset and logged `expectedToken` on mismatch. **Fixed:** Fails closed (`500`) if missing, uses `crypto.timingSafeEqual`, and never logs token values.
   - **Unmasked UTR in Payment Confirmation:** `whatsappService.js` previously sent full `payment.utrNumber` in WhatsApp text. **Fixed:** Prefers `receiptNumber` and masks transaction refs (`****1234`).
   - **Cross-Country Phone Suffix Authorization:** `processVendorAction` previously matched `.endsWith(slice(-10))` and allowed invalid phone normalizations. **Fixed:** Requires `isValid === true` and exact normalized E.164 equality.
   - **Test Mock Bypass When `.env` Exists:** `TEST_MOCK_WHATSAPP=true` was previously checked *after* `isWhatsAppConfigured()`, causing tests to attempt live Meta API calls when `.env` was present. **Fixed:** Mock mode takes precedence in non-production.
   - **Production `rawBody` Requirement:** `handleWebhook` now refuses `JSON.stringify(req.body)` fallback in `NODE_ENV=production` if `req.rawBody` is absent, enforcing true raw-body HMAC verification.
   - **Phone Number Masking in Logs:** Server logs now mask phone numbers (`91******3210`) via `maskPhoneForLog`.
4. **Configuration Warning for User:**
   - `server/.env` currently contains a placeholder-style `WHATSAPP_APP_SECRET` (`vivah_whatsapp_app_secret_2026`). Before testing real Meta webhooks, replace it with the actual Meta App Secret from Meta App Dashboard.

---

## 11. Issues Fixed

| # | Area | Issue Discovered | Fix Applied |
| :--- | :--- | :--- | :--- |
| 1 | `whatsappController.js` | Hardcoded fallback verify token + logged expected token in console | Removed fallback, added `timingSafeEqualString`, removed token from logs |
| 2 | `whatsappController.js` | Empty `messageId` in status webhooks could query `messageId: ""` and update unrelated bookings | Added `if (!messageId \|\| !newStatus) continue;` guard |
| 3 | `whatsappController.js` | Duplicate inbound `msg.id` webhooks re-ran actions & sent false `"Already Handled"` errors; status updates could regress (`read` → `delivered`) | Added bounded TTL `msg.id` deduplication cache and monotonic status rank updates |
| 4 | `whatsappController.js` | `paymentNotification` ignored `failed` and `sent` status callbacks | Unified `applyTrackingStatusUpdate` across vendor, customer, and payment tracking |
| 5 | `whatsappController.js` | Cross-country phone suffix match (`endsWith`) and uncaught `CastError` on invalid booking ID | Enforced strict E.164 equality on valid phones and graceful `CastError` handling |
| 6 | `whatsappController.js` & `bookingController.js` | Duplicate `$or` key in `Booking.findOne` overwrote vendor/service filter in JS object literal | Replaced with `$and: [{ $or: ... }, { $or: ... }]` |
| 7 | `whatsappService.js` | No request timeout, no transient/429 retry, no non-JSON safety, and no Graph error classification | Added `AbortController` timeout, bounded exponential backoff, safe JSON parse, and `classifyGraphApiError` |
| 8 | `whatsappService.js` | No business-initiated Meta template catalog, param validation, or template dispatch mode | Added `WHATSAPP_TEMPLATES` catalog, `validateTemplateParams`, `buildTemplatePayload`, and `WHATSAPP_USE_TEMPLATES` mode |
| 9 | `whatsappService.js` | `TEST_MOCK_WHATSAPP=true` was ignored whenever `server/.env` held credentials | Moved mock mode check before `isWhatsAppConfigured()` (non-production only) |
| 10 | `bookingController.js`, `paymentController.js`, `adminController.js`, `authController.js` | Missing customer booking submission, payment submission, payment rejection, and vendor cancellation WhatsApp notifications (and duplicate status guard in `updateBookingStatus`) | Added non-blocking notifications across all workflows + duplicate status guard |

---

## 12. Tests Executed and Exact Pass/Fail Counts

All tests ran after the final code edit using mocks and controlled payloads (zero live Meta API messages sent):

| Test Suite | Command | Passed | Failed | Total |
| :--- | :--- | :---: | :---: | :---: |
| 20-Scenario WhatsApp Audit & Security Suite | `node server/test_whatsapp_audit_suite.js` | **20** | **0** | **20** |
| WhatsApp Booking Notification & Response Suite | `node server/test_whatsapp_booking_suite.js` | **15** | **0** | **15** |
| Date Availability & Double-Booking Mock Suite | `node server/test_date_availability_mock.js` | **5** | **0** | **5** |
| Manual UPI Payment & Security Mock Suite | `node server/test_manual_upi_payment_mock.js` | **14** | **0** | **14** |
| Master Audit Verification Suite | `node server/test_complete_audit_suite.js` | **12** | **0** | **12** |
| **Total Verified Automated Tests** | — | **66** | **0** | **66** |

---

## 13. Features That Remain Incomplete

1. **Meta-Approved Message Templates:** Templates are defined and validated in code, but none have been submitted or approved in Meta WhatsApp Manager yet.
2. **Real Meta App Secret:** `server/.env` currently uses a local placeholder `WHATSAPP_APP_SECRET` instead of the real Meta App Secret.
3. **Production Phone Registration & System User Token:** Only Step 1 (Test Number) has been reached in Meta Dashboard.
4. **Live End-to-End Webhook & Delivery Verification:** Webhook callback URL registration on a public HTTPS endpoint and live test-number delivery have not yet been executed against Meta servers.
5. **Distributed Webhook Deduplication:** Inbound `msg.id` deduplication uses an in-memory bounded TTL map (sufficient for single-instance Node deployment; multi-instance horizontal scaling would benefit from Redis or MongoDB TTL index persistence).

---

## 14. Manual Steps Only You Can Complete in Meta Dashboard

1. **Update `WHATSAPP_APP_SECRET`:** Go to Meta App Dashboard → **App Settings → Basic**, reveal **App Secret**, and paste it into `server/.env` (and your production host's env settings).
2. **Test Number Verification (Step 1):**
   - Add your test vendor and customer phone numbers under **WhatsApp → API Setup → To** and verify them with OTP.
   - Start your backend and an HTTPS tunnel (e.g., `ngrok http 5000`), then register `https://<tunnel-url>/api/whatsapp/webhook` with `WHATSAPP_VERIFY_TOKEN` and subscribe to **`messages`**.
   - Send a `"Hi"` message from your test phone to Meta's test number to open the 24h window before testing interactive buttons.
3. **Production Setup (Step 2):**
   - Complete **Meta Business Verification** and display name approval.
   - Add and verify your real business phone number in WhatsApp Manager.
   - Create a **System User** with `whatsapp_business_messaging` and `whatsapp_business_management` permissions and generate a **permanent access token**.
   - Add a billing payment method in Meta Business Suite.
   - Create and get approval for the `UTILITY` templates listed in Section 8, then set `WHATSAPP_USE_TEMPLATES=true` in production.
   - Register your production webhook URL (`https://<api-domain>/api/whatsapp/webhook`) and subscribe to `messages`.
