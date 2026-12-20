import assert from "node:assert";
import crypto from "node:crypto";
import Booking from "./models/Booking.js";
import Service from "./models/Service.js";
import User from "./models/User.js";
import Notification from "./models/Notification.js";
import Payment from "./models/Payment.js";
import {
  normalizePhoneNumber,
  verifyWebhookSignature,
  isWhatsAppConfigured,
  getWhatsAppConfigSummary,
  getWhatsAppApiVersion,
  getWhatsAppTemplateCatalog,
  validateTemplateParams,
  buildTemplatePayload,
  sendWhatsAppMessage,
  sendVendorBookingNotification,
  sendClientBookingSubmittedNotification,
  sendClientBookingAcceptedNotification,
  sendClientBookingRejectedNotification,
  sendClientPaymentSubmittedNotification,
  sendClientPaymentConfirmationNotification,
  sendClientPaymentRejectedNotification,
  sendVendorBookingCancelledNotification,
} from "./utils/whatsappService.js";
import {
  verifyWebhook,
  handleWebhook,
  processVendorAction,
  clearWebhookDeduplicationCache,
} from "./controllers/whatsappController.js";
import {
  createBooking,
  updateBookingStatus,
  cancelBooking,
} from "./controllers/bookingController.js";
import { submitManualPaymentProof } from "./controllers/paymentController.js";
import {
  approveAdminPayment,
  rejectAdminPayment,
  getWhatsAppConfigStatus,
} from "./controllers/adminController.js";

const mockResponse = () => {
  const res = { statusCode: 200, headersSent: false, body: null, contentType: null };
  res.status = function (code) {
    this.statusCode = code;
    return this;
  };
  res.type = function (t) {
    this.contentType = t;
    return this;
  };
  res.send = function (data) {
    this.body = data;
    return this;
  };
  res.json = function (data) {
    this.body = data;
    return this;
  };
  return res;
};

const signPayload = (rawBody, secret) =>
  "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");

const runAuditTests = async () => {
  console.log("=========================================================================");
  console.log("  VivahMyntra – Comprehensive 20-Scenario WhatsApp Audit & Security Suite");
  console.log("=========================================================================\n");

  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  const restoreEnv = () => {
    for (const key of Object.keys(process.env)) {
      if (!(key in origEnv)) delete process.env[key];
    }
    Object.assign(process.env, origEnv);
    globalThis.fetch = origFetch;
    clearWebhookDeduplicationCache();
  };

  let passed = 0;
  let failed = 0;
  const total = 20;

  const test = async (num, name, fn) => {
    try {
      await fn();
      console.log(`✅ [PASS] ${num}/${total}: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] ${num}/${total}: ${name}`);
      console.error(err);
      failed++;
    } finally {
      restoreEnv();
    }
  };

  // 1. Missing environment variables
  await test(1, "Missing environment variables fail safely without crashing or exposing defaults", async () => {
    delete process.env.TEST_MOCK_WHATSAPP;
    delete process.env.WHATSAPP_PHONE_NUMBER_ID;
    delete process.env.WHATSAPP_BUSINESS_ACCOUNT_ID;
    delete process.env.WHATSAPP_ACCESS_TOKEN;
    delete process.env.WHATSAPP_VERIFY_TOKEN;
    delete process.env.WHATSAPP_APP_SECRET;

    assert.strictEqual(isWhatsAppConfigured(), false);
    const summary = getWhatsAppConfigSummary();
    assert.strictEqual(summary.configured, false);
    assert.strictEqual(summary.phoneNumberId, "Missing");
    assert.strictEqual(summary.accessToken, "Missing");
    assert.strictEqual(summary.verifyToken, "Missing");
    assert.strictEqual(summary.appSecret, "Missing");

    const sendRes = await sendWhatsAppMessage({ to: "+919876543210", text: "Hello" });
    assert.strictEqual(sendRes.success, false);
    assert.strictEqual(sendRes.skipped, true);
    assert.strictEqual(sendRes.errorType, "NOT_CONFIGURED");
  });

  // 2. Correct environment variable loading
  await test(2, "Correct environment variable loading & configurable API version", async () => {
    process.env.WHATSAPP_PHONE_NUMBER_ID = "123456789012345";
    process.env.WHATSAPP_BUSINESS_ACCOUNT_ID = "987654321098765";
    process.env.WHATSAPP_ACCESS_TOKEN = "EAATESTTOKEN";
    process.env.WHATSAPP_VERIFY_TOKEN = "custom_verify";
    process.env.WHATSAPP_APP_SECRET = "custom_secret";
    process.env.WHATSAPP_API_VERSION = "22.0";

    assert.strictEqual(isWhatsAppConfigured(), true);
    assert.strictEqual(getWhatsAppApiVersion(), "v22.0");

    const res = mockResponse();
    await getWhatsAppConfigStatus({}, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.configured, true);
    assert.strictEqual(res.body.apiVersion, "v22.0");
    assert.strictEqual(res.body.phoneNumberId, "Configured");
    assert.strictEqual(res.body.businessAccountId, "Configured");
    assert.strictEqual(res.body.verifyToken, "Configured");
    assert.strictEqual(res.body.appSecret, "Configured");
    // Ensure raw secrets are never returned in admin status JSON
    const serialized = JSON.stringify(res.body);
    assert.strictEqual(serialized.includes("EAATESTTOKEN"), false);
    assert.strictEqual(serialized.includes("custom_secret"), false);
    assert.strictEqual(serialized.includes("custom_verify"), false);
  });

  // 3. Successful API request construction
  await test(3, "Successful Graph API request construction (URL, version, Bearer token, body)", async () => {
    delete process.env.TEST_MOCK_WHATSAPP;
    process.env.NODE_ENV = "test";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "555666777888";
    process.env.WHATSAPP_ACCESS_TOKEN = "TEST_BEARER_TOKEN_123";
    process.env.WHATSAPP_API_VERSION = "v21.0";

    let capturedUrl = null;
    let capturedOpts = null;
    globalThis.fetch = async (url, opts) => {
      capturedUrl = url;
      capturedOpts = opts;
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ messaging_product: "whatsapp", messages: [{ id: "wamid.ok_1" }] }),
      };
    };

    const result = await sendWhatsAppMessage({
      to: "+91 98765-43210",
      type: "text",
      text: "Namaste VivahMyntra",
    });

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.messageId, "wamid.ok_1");
    assert.strictEqual(capturedUrl, "https://graph.facebook.com/v21.0/555666777888/messages");
    assert.strictEqual(capturedOpts.method, "POST");
    assert.strictEqual(capturedOpts.headers.Authorization, "Bearer TEST_BEARER_TOKEN_123");
    assert.strictEqual(capturedOpts.headers["Content-Type"], "application/json");
    const parsedBody = JSON.parse(capturedOpts.body);
    assert.strictEqual(parsedBody.messaging_product, "whatsapp");
    assert.strictEqual(parsedBody.recipient_type, "individual");
    assert.strictEqual(parsedBody.to, "919876543210");
    assert.strictEqual(parsedBody.type, "text");
    assert.strictEqual(parsedBody.text.body, "Namaste VivahMyntra");
  });

  // 4. Invalid access token handling
  await test(4, "Invalid or expired access token handling (HTTP 401 / Graph 190, no retry, sanitized)", async () => {
    delete process.env.TEST_MOCK_WHATSAPP;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "555666777888";
    process.env.WHATSAPP_ACCESS_TOKEN = "EXPIRED_TOKEN_SECRET";

    let callCount = 0;
    globalThis.fetch = async () => {
      callCount++;
      return {
        ok: false,
        status: 401,
        text: async () =>
          JSON.stringify({
            error: { message: "Error validating access token: Session has expired", code: 190, error_subcode: 463 },
          }),
      };
    };

    const result = await sendWhatsAppMessage({ to: "9876543210", text: "Test" });
    assert.strictEqual(result.success, false);
    assert.strictEqual(result.errorType, "AUTH_ERROR");
    assert.strictEqual(result.errorCode, 190);
    assert.strictEqual(callCount, 1); // Permanent auth error must not retry
    assert.strictEqual(result.error.includes("EXPIRED_TOKEN_SECRET"), false);
  });

  // 5. Invalid Phone Number ID handling
  await test(5, "Invalid Phone Number ID handling (format validation + Graph error 100)", async () => {
    delete process.env.TEST_MOCK_WHATSAPP;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "not_a_numeric_id";
    process.env.WHATSAPP_ACCESS_TOKEN = "VALID_LOOKING_TOKEN";

    const badFormatRes = await sendWhatsAppMessage({ to: "9876543210", text: "Test" });
    assert.strictEqual(badFormatRes.success, false);
    assert.strictEqual(badFormatRes.errorType, "INVALID_CONFIG_OR_PARAM");

    process.env.WHATSAPP_PHONE_NUMBER_ID = "999999999999";
    globalThis.fetch = async () => ({
      ok: false,
      status: 400,
      text: async () =>
        JSON.stringify({
          error: { message: "Unsupported post request. Object with ID '999999999999' does not exist", code: 100 },
        }),
    });

    const graphRes = await sendWhatsAppMessage({ to: "9876543210", text: "Test" });
    assert.strictEqual(graphRes.success, false);
    assert.strictEqual(graphRes.errorType, "INVALID_CONFIG_OR_PARAM");
    assert.strictEqual(graphRes.errorCode, 100);
  });

  // 6. Graph API error handling (rate limits + retry, 24h window, test recipient, timeout)
  await test(6, "Graph API error handling: rate limit retry, 24h window (131047), test recipient (131030), timeout", async () => {
    delete process.env.TEST_MOCK_WHATSAPP;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "555666777888";
    process.env.WHATSAPP_ACCESS_TOKEN = "TOKEN";
    process.env.WHATSAPP_MAX_RETRIES = "1";

    // Rate limit 429 then success on retry
    let attempts = 0;
    globalThis.fetch = async () => {
      attempts++;
      if (attempts === 1) {
        return {
          ok: false,
          status: 429,
          headers: { get: () => "0" },
          text: async () => JSON.stringify({ error: { message: "Too many calls", code: 130429 } }),
        };
      }
      return {
        ok: true,
        status: 200,
        text: async () => JSON.stringify({ messages: [{ id: "wamid.retry_ok" }] }),
      };
    };
    const retryRes = await sendWhatsAppMessage({ to: "9876543210", text: "Retry test" });
    assert.strictEqual(retryRes.success, true);
    assert.strictEqual(attempts, 2);

    // 24h window error (131047)
    globalThis.fetch = async () => ({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: { message: "Re-engagement message", code: 131047 } }),
    });
    const winRes = await sendWhatsAppMessage({ to: "9876543210", text: "Window closed" });
    assert.strictEqual(winRes.success, false);
    assert.strictEqual(winRes.errorType, "WINDOW_EXPIRED");

    // Test number recipient not allowed (131030)
    globalThis.fetch = async () => ({
      ok: false,
      status: 400,
      text: async () => JSON.stringify({ error: { message: "Recipient phone number not in allowed list", code: 131030 } }),
    });
    const allowRes = await sendWhatsAppMessage({ to: "9876543210", text: "Not whitelisted" });
    assert.strictEqual(allowRes.success, false);
    assert.strictEqual(allowRes.errorType, "RECIPIENT_NOT_ALLOWED");

    // Network AbortError timeout
    process.env.WHATSAPP_MAX_RETRIES = "0";
    globalThis.fetch = async () => {
      const err = new Error("Aborted");
      err.name = "AbortError";
      throw err;
    };
    const timeoutRes = await sendWhatsAppMessage({ to: "9876543210", text: "Timeout" });
    assert.strictEqual(timeoutRes.success, false);
    assert.strictEqual(timeoutRes.errorType, "TIMEOUT");
  });

  // 7. Webhook GET verification success
  await test(7, "Webhook GET verification success returns hub.challenge with 200", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "vivah_verify_secret_99";
    const req = {
      query: {
        "hub.mode": "subscribe",
        "hub.verify_token": "vivah_verify_secret_99",
        "hub.challenge": "987654321",
      },
    };
    const res = mockResponse();
    verifyWebhook(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body, "987654321");
  });

  // 8. Webhook GET verification failure
  await test(8, "Webhook GET verification fails closed when token mismatches or env is missing", async () => {
    process.env.WHATSAPP_VERIFY_TOKEN = "vivah_verify_secret_99";
    const badTokenRes = mockResponse();
    verifyWebhook(
      { query: { "hub.mode": "subscribe", "hub.verify_token": "wrong", "hub.challenge": "123" } },
      badTokenRes
    );
    assert.strictEqual(badTokenRes.statusCode, 403);

    // Missing WHATSAPP_VERIFY_TOKEN must NOT accept hardcoded default!
    delete process.env.WHATSAPP_VERIFY_TOKEN;
    const missingEnvRes = mockResponse();
    verifyWebhook(
      {
        query: {
          "hub.mode": "subscribe",
          "hub.verify_token": "vivah_whatsapp_verify_token_2026",
          "hub.challenge": "123",
        },
      },
      missingEnvRes
    );
    assert.strictEqual(missingEnvRes.statusCode, 500);
  });

  // 9. Valid POST webhook signature
  await test(9, "Valid POST webhook signature over rawBody returns 200", async () => {
    process.env.NODE_ENV = "production";
    process.env.WHATSAPP_APP_SECRET = "real_meta_app_secret_xyz";
    const payloadObj = { object: "whatsapp_business_account", entry: [] };
    const rawBuf = Buffer.from(JSON.stringify(payloadObj), "utf8");
    const sig = signPayload(rawBuf, process.env.WHATSAPP_APP_SECRET);

    const req = {
      headers: { "x-hub-signature-256": sig },
      rawBody: rawBuf,
      body: payloadObj,
    };
    const res = mockResponse();
    await handleWebhook(req, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(res.body.success, true);
  });

  // 10. Invalid POST webhook signature
  await test(10, "Invalid POST webhook signature is rejected with 401", async () => {
    process.env.NODE_ENV = "production";
    process.env.WHATSAPP_APP_SECRET = "real_meta_app_secret_xyz";
    const payloadObj = { object: "whatsapp_business_account", entry: [] };
    const rawBuf = Buffer.from(JSON.stringify(payloadObj), "utf8");

    const req = {
      headers: { "x-hub-signature-256": "sha256=" + "a".repeat(64) },
      rawBody: rawBuf,
      body: payloadObj,
    };
    const res = mockResponse();
    await handleWebhook(req, res);
    assert.strictEqual(res.statusCode, 401);
    assert.strictEqual(res.body.success, false);
  });

  // 11. Missing signature rejection in production
  await test(11, "Missing signature or missing app secret or missing rawBody rejected in production (fail-closed)", async () => {
    process.env.NODE_ENV = "production";
    process.env.WHATSAPP_APP_SECRET = "prod_secret_123";
    const payloadObj = { object: "whatsapp_business_account", entry: [] };
    const rawBuf = Buffer.from(JSON.stringify(payloadObj), "utf8");

    // Missing header
    const res1 = mockResponse();
    await handleWebhook({ headers: {}, rawBody: rawBuf, body: payloadObj }, res1);
    assert.strictEqual(res1.statusCode, 401);

    // Missing rawBody in production
    const sig = signPayload(rawBuf, process.env.WHATSAPP_APP_SECRET);
    const res2 = mockResponse();
    await handleWebhook({ headers: { "x-hub-signature-256": sig }, body: payloadObj }, res2);
    assert.strictEqual(res2.statusCode, 401);

    // Missing WHATSAPP_APP_SECRET in production
    delete process.env.WHATSAPP_APP_SECRET;
    const res3 = mockResponse();
    await handleWebhook({ headers: { "x-hub-signature-256": sig }, rawBody: rawBuf, body: payloadObj }, res3);
    assert.strictEqual(res3.statusCode, 401);
  });

  // 12. Duplicate webhook event handling
  await test(12, "Duplicate webhook events & empty messageId do not re-trigger actions or touch unrelated bookings", async () => {
    process.env.TEST_MOCK_WHATSAPP = "true";
    process.env.NODE_ENV = "test";
    process.env.WHATSAPP_APP_SECRET = "test_secret";

    let actionCalls = 0;
    const bookingId = "65a000000000000000000101";
    const mockBooking = {
      _id: bookingId,
      status: "Pending",
      eventDateKey: "2027-10-10",
      customerName: "Riya",
      customerPhone: "+919876543210",
      vendor: { _id: "65a000000000000000000102", phone: "+919876500001", whatsappNumber: "+919876500001" },
      service: { _id: "65a000000000000000000103", title: "Decor" },
      whatsappTracking: {
        vendorNotification: { status: "read", messageId: "wamid.v1" },
        vendorResponse: { received: false },
        customerNotification: { status: "not_sent" },
        paymentNotification: { status: "not_sent" },
        history: [],
      },
      save: async function () {
        actionCalls++;
        return this;
      },
    };

    Booking.findById = () => ({ populate: () => ({ populate: async () => mockBooking }) });
    let findOneQueries = [];
    Booking.findOne = async (q) => {
      findOneQueries.push(q);
      if (q?.["whatsappTracking.vendorNotification.messageId"] === "wamid.v1") return mockBooking;
      return null;
    };
    Notification.create = async () => ({});

    // Duplicate inbound msg.id delivery
    const msgPayload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                messages: [
                  {
                    id: "wamid.inbound_dup_1",
                    from: "919876500001",
                    type: "interactive",
                    interactive: { button_reply: { id: `ACCEPT_${bookingId}` } },
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const raw = Buffer.from(JSON.stringify(msgPayload));
    const sig = signPayload(raw, process.env.WHATSAPP_APP_SECRET);

    await handleWebhook({ headers: { "x-hub-signature-256": sig }, rawBody: raw, body: msgPayload }, mockResponse());
    const savesAfterFirst = actionCalls;
    await handleWebhook({ headers: { "x-hub-signature-256": sig }, rawBody: raw, body: msgPayload }, mockResponse());
    assert.strictEqual(actionCalls, savesAfterFirst); // Second duplicate msg.id did nothing

    // Out-of-order status (delivered after read) and empty status id
    const statusPayload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                statuses: [
                  { id: "", status: "delivered", timestamp: "1730000000" },
                  { id: "wamid.v1", status: "delivered", timestamp: "1730000000" },
                ],
              },
            },
          ],
        },
      ],
    };
    const rawStatus = Buffer.from(JSON.stringify(statusPayload));
    const sigStatus = signPayload(rawStatus, process.env.WHATSAPP_APP_SECRET);
    await handleWebhook({ headers: { "x-hub-signature-256": sigStatus }, rawBody: rawStatus, body: statusPayload }, mockResponse());

    // Empty messageId must never query DB
    assert.strictEqual(
      findOneQueries.some((q) => q?.["whatsappTracking.vendorNotification.messageId"] === ""),
      false
    );
    // Read must NOT regress to delivered
    assert.strictEqual(mockBooking.whatsappTracking.vendorNotification.status, "read");
  });

  // 13. Incoming message event handling
  await test(13, "Incoming message events: interactive button_reply, template quick-reply button, and text fallback", async () => {
    process.env.TEST_MOCK_WHATSAPP = "true";
    process.env.WHATSAPP_APP_SECRET = "test_secret";

    const makeBooking = (id) => ({
      _id: id,
      status: "Pending",
      eventDateKey: "2027-11-11",
      customerName: "Ananya",
      customerPhone: "+919876543210",
      vendor: { _id: "65a000000000000000000202", phone: "+919876500001" },
      service: { _id: "65a000000000000000000203", title: "Photography" },
      whatsappTracking: {
        vendorNotification: { status: "sent" },
        vendorResponse: { received: false },
        customerNotification: { status: "not_sent" },
        paymentNotification: { status: "not_sent" },
        history: [],
      },
      save: async function () {
        return this;
      },
    });

    const b1 = makeBooking("65a000000000000000000211");
    const b2 = makeBooking("65a000000000000000000212");
    const map = new Map([
      [b1._id, b1],
      [b2._id, b2],
    ]);

    Booking.findById = (id) => ({ populate: () => ({ populate: async () => map.get(id) || null }) });
    Booking.findOne = async () => null;
    Notification.create = async () => ({});

    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                messages: [
                  { id: "m1", from: "919876500001", type: "button", button: { payload: `ACCEPT_${b1._id}` } },
                  { id: "m2", from: "919876500001", type: "text", text: { body: `REJECT ${b2._id}` } },
                ],
              },
            },
          ],
        },
      ],
    };
    const raw = Buffer.from(JSON.stringify(payload));
    const sig = signPayload(raw, process.env.WHATSAPP_APP_SECRET);

    const res = mockResponse();
    await handleWebhook({ headers: { "x-hub-signature-256": sig }, rawBody: raw, body: payload }, res);
    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(b1.status, "Accepted");
    assert.strictEqual(b2.status, "Rejected");
  });

  // 14. Delivery status event handling
  await test(14, "Delivery status callbacks update vendor, customer, and payment tracking (including failed)", async () => {
    process.env.WHATSAPP_APP_SECRET = "test_secret";

    const mkTrackingBooking = (field, msgId) => ({
      _id: `b_${msgId}`,
      whatsappTracking: {
        vendorNotification: field === "vendorNotification" ? { status: "sent", messageId: msgId } : { status: "not_sent", messageId: "" },
        customerNotification: field === "customerNotification" ? { status: "sent", messageId: msgId } : { status: "not_sent", messageId: "" },
        paymentNotification: field === "paymentNotification" ? { status: "sent", messageId: msgId } : { status: "not_sent", messageId: "" },
        history: [],
      },
      save: async function () {
        return this;
      },
    });

    const bv = mkTrackingBooking("vendorNotification", "wamid.v100");
    const bc = mkTrackingBooking("customerNotification", "wamid.c100");
    const bp = mkTrackingBooking("paymentNotification", "wamid.p100");

    Booking.findOne = async (q) => {
      if (q["whatsappTracking.vendorNotification.messageId"] === "wamid.v100") return bv;
      if (q["whatsappTracking.customerNotification.messageId"] === "wamid.c100") return bc;
      if (q["whatsappTracking.paymentNotification.messageId"] === "wamid.p100") return bp;
      return null;
    };

    const payload = {
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                statuses: [
                  { id: "wamid.v100", status: "delivered", timestamp: "1730000010" },
                  { id: "wamid.c100", status: "read", timestamp: "1730000020" },
                  {
                    id: "wamid.p100",
                    status: "failed",
                    timestamp: "1730000030",
                    errors: [{ title: "Recipient unavailable" }],
                  },
                ],
              },
            },
          ],
        },
      ],
    };

    const raw = Buffer.from(JSON.stringify(payload));
    const sig = signPayload(raw, process.env.WHATSAPP_APP_SECRET);
    const res = mockResponse();
    await handleWebhook({ headers: { "x-hub-signature-256": sig }, rawBody: raw, body: payload }, res);

    assert.strictEqual(res.statusCode, 200);
    assert.strictEqual(bv.whatsappTracking.vendorNotification.status, "delivered");
    assert.strictEqual(bc.whatsappTracking.customerNotification.status, "read");
    assert.strictEqual(bp.whatsappTracking.paymentNotification.status, "failed");
    assert.strictEqual(bp.whatsappTracking.paymentNotification.error, "Recipient unavailable");
  });

  // 15. Booking notification integration
  await test(15, "Booking lifecycle integration: createBooking, duplicate status update guard, cancelBooking", async () => {
    process.env.TEST_MOCK_WHATSAPP = "true";

    const customerId = "65a000000000000000000301";
    const vendorId = "65a000000000000000000302";
    const serviceId = "65a000000000000000000303";

    User.findById = async () => ({ _id: customerId, name: "Meera", email: "m@test.com", phone: "9876543210", role: "user" });
    Service.findById = () => ({
      populate: async () => ({
        _id: serviceId,
        title: "Mehendi Art",
        price: 15000,
        vendor: { _id: vendorId, name: "Kiran", businessName: "Kiran Mehendi", phone: "9876500001", whatsappNumber: "9876500001" },
      }),
    });
    Booking.findOne = (q) => {
      if (q && q.customer === customerId) {
        // For cancelBooking
        const cancelDoc = {
          _id: "65a000000000000000000309",
          status: "Pending",
          customerName: "Meera",
          eventDateKey: "2027-12-20",
          vendor: { _id: vendorId, name: "Kiran", phone: "9876500001" },
          service: { title: "Mehendi Art" },
          whatsappTracking: { history: [] },
          save: async function () {
            return this;
          },
        };
        return { populate: () => ({ populate: async () => cancelDoc }) };
      }
      return Promise.resolve(null);
    };

    let createdDoc = null;
    Booking.create = async (data) => {
      createdDoc = {
        ...data,
        _id: "65a000000000000000000310",
        status: "Pending",
        save: async function () {
          return this;
        },
      };
      return createdDoc;
    };
    Notification.create = async () => ({});

    const createRes = mockResponse();
    await createBooking(
      { user: { id: customerId, role: "user" }, body: { serviceId, eventDate: "2027-12-20", address: "Jaipur" } },
      createRes
    );
    assert.strictEqual(createRes.statusCode, 201);
    assert.strictEqual(createdDoc.whatsappTracking.vendorNotification.status, "sent");
    assert.ok(createdDoc.whatsappTracking.history.some((h) => h.eventType === "customer_submission_whatsapp_sent"));

    // Cancel booking notifies vendor via WhatsApp
    const cancelRes = mockResponse();
    await cancelBooking({ params: { id: "65a000000000000000000309" }, user: { id: customerId } }, cancelRes);
    assert.strictEqual(cancelRes.statusCode, 200);
    assert.strictEqual(cancelRes.body.booking.status, "Cancelled");
    assert.ok(cancelRes.body.booking.whatsappTracking.history.some((h) => h.eventType === "vendor_cancellation_whatsapp_sent"));

    // Duplicate status update guard in updateBookingStatus
    const acceptedBooking = { _id: "65a000000000000000000311", status: "Accepted", vendor: vendorId };
    Booking.findById = () => ({ populate: () => ({ populate: async () => acceptedBooking }) });
    const dupRes = mockResponse();
    await updateBookingStatus({ params: { id: acceptedBooking._id }, body: { status: "Accepted" }, user: { id: vendorId, role: "vendor" } }, dupRes);
    assert.strictEqual(dupRes.statusCode, 400);
  });

  // 16. Vendor notification integration
  await test(16, "Vendor notification integration respects opt-out and sends interactive + cancellation alerts", async () => {
    process.env.TEST_MOCK_WHATSAPP = "true";

    const optedOutRes = await sendVendorBookingNotification(
      { _id: "b1", eventDateKey: "2027-12-01", totalAmount: 10000 },
      { phone: "9876500001", whatsappOptedOut: true },
      { title: "DJ Night" }
    );
    assert.strictEqual(optedOutRes.skipped, true);

    const activeRes = await sendVendorBookingNotification(
      { _id: "b1", eventDateKey: "2027-12-01", totalAmount: 10000 },
      { phone: "9876500001", whatsappOptedOut: false },
      { title: "DJ Night" }
    );
    assert.strictEqual(activeRes.success, true);

    const cancelAlert = await sendVendorBookingCancelledNotification(
      { _id: "b1", customerName: "Rohan", eventDateKey: "2027-12-01" },
      { businessName: "Royal DJ", phone: "9876500001" },
      { title: "DJ Night" }
    );
    assert.strictEqual(cancelAlert.success, true);
  });

  // 17. Customer notification integration & sensitive data protection
  await test(17, "Customer notifications cover all stages without exposing raw UTR or payment proof URLs", async () => {
    delete process.env.TEST_MOCK_WHATSAPP;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "555666777888";
    process.env.WHATSAPP_ACCESS_TOKEN = "TOKEN";

    const sentTexts = [];
    globalThis.fetch = async (url, opts) => {
      const body = JSON.parse(opts.body);
      sentTexts.push(body.text?.body || "");
      return { ok: true, status: 200, text: async () => JSON.stringify({ messages: [{ id: "wamid.cust" }] }) };
    };

    const booking = {
      _id: "65a000000000000000000401",
      customerName: "Priya",
      customerPhone: "9876543210",
      eventDateKey: "2027-12-10",
      totalAmount: 50000,
      advanceAmount: 1000,
      remainingAmount: 49000,
      receiptNumber: "VIV-RCPT-20271210-1234",
    };
    const vendor = { businessName: "Heritage Palace" };
    const service = { title: "Palace Lawn" };
    const payment = { utrNumber: "412345678901", advanceAmount: 1000, remainingAmount: 49000 };

    const r1 = await sendClientBookingSubmittedNotification(booking, vendor, service);
    const r2 = await sendClientBookingAcceptedNotification(booking, vendor, service);
    const r3 = await sendClientBookingRejectedNotification(booking, vendor, service);
    const r4 = await sendClientPaymentSubmittedNotification(booking, payment, service);
    const r5 = await sendClientPaymentConfirmationNotification(booking, payment, service);
    const r6 = await sendClientPaymentRejectedNotification(booking, "Blurry screenshot", service);

    assert.ok(r1.success && r2.success && r3.success && r4.success && r5.success && r6.success);
    assert.strictEqual(sentTexts.length, 6);
    for (const msg of sentTexts) {
      assert.strictEqual(msg.includes("412345678901"), false, "Must never expose raw UTR in WhatsApp");
      assert.strictEqual(msg.includes("/screenshot"), false, "Must never expose payment proof URL in WhatsApp");
    }
  });

  // 18. Notification failures do not break core business operations
  await test(18, "WhatsApp API failures never break createBooking, payment submission, or admin approval/rejection", async () => {
    delete process.env.TEST_MOCK_WHATSAPP;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "555666777888";
    process.env.WHATSAPP_ACCESS_TOKEN = "BAD_TOKEN";
    process.env.WHATSAPP_MAX_RETRIES = "0";

    // Force Meta Graph API failure on every call
    globalThis.fetch = async () => {
      throw new Error("Simulated Meta network outage");
    };

    const customerId = "65a000000000000000000501";
    const vendorId = "65a000000000000000000502";
    const serviceId = "65a000000000000000000503";

    User.findById = () => ({
      select: async () => ({ _id: "65a000000000000000000599", name: "Admin", email: "admin@test.com" }),
      then: (cb) => Promise.resolve({ _id: customerId, name: "Dev", email: "d@test.com", phone: "9876543210", role: "user" }).then(cb),
    });
    Service.findById = () => ({
      populate: async () => ({
        _id: serviceId,
        title: "Catering",
        price: 20000,
        vendor: { _id: vendorId, name: "Chef", phone: "9876500001" },
      }),
    });
    Booking.findOne = async () => null;
    Booking.create = async (data) => ({ ...data, _id: "65a000000000000000000510", status: "Pending", save: async function () { return this; } });
    Notification.create = async () => ({});

    const bookRes = mockResponse();
    await createBooking(
      { user: { id: customerId, role: "user" }, body: { serviceId, eventDate: "2027-12-25", address: "Delhi" } },
      bookRes
    );
    assert.strictEqual(bookRes.statusCode, 201);
    assert.strictEqual(bookRes.body.success, true);

    // Admin payment approval still succeeds when WhatsApp fails
    const mockPayment = {
      _id: "65a000000000000000000520",
      booking: "65a000000000000000000510",
      status: "Verification Pending",
      utrNumber: "912345678901",
      advanceAmount: 1000,
      totalAmount: 20000,
      remainingAmount: 19000,
      auditLogs: [],
      save: async function () { return this; },
    };
    const mockBooking = {
      _id: "65a000000000000000000510",
      status: "Accepted",
      customerPhone: "9876543210",
      customerName: "Dev",
      service: { title: "Catering" },
      whatsappTracking: { paymentNotification: { status: "not_sent" }, history: [] },
      save: async function () { return this; },
    };
    Payment.findById = async () => mockPayment;
    Booking.findById = () => ({ populate: () => ({ populate: async () => mockBooking }) });

    const payApproveRes = mockResponse();
    await approveAdminPayment({ params: { id: mockPayment._id }, user: { id: "65a000000000000000000599" }, body: {} }, payApproveRes);
    assert.strictEqual(payApproveRes.statusCode, 200);
    assert.strictEqual(payApproveRes.body.success, true);
    assert.strictEqual(mockBooking.whatsappTracking.paymentNotification.status, "failed");

    // Admin payment rejection still succeeds when WhatsApp fails
    mockPayment.status = "Verification Pending";
    Booking.findById = () => ({ populate: async () => mockBooking });
    const payRejectRes = mockResponse();
    await rejectAdminPayment(
      { params: { id: mockPayment._id }, user: { id: "65a000000000000000000599" }, body: { reason: "Invalid UTR" } },
      payRejectRes
    );
    assert.strictEqual(payRejectRes.statusCode, 200);
    assert.strictEqual(payRejectRes.body.success, true);
  });

  // 19. Phone number normalization & cross-country authorization guard
  await test(19, "Phone normalization handles Indian/international formats & rejects cross-country suffix collisions", async () => {
    assert.strictEqual(normalizePhoneNumber("+91 98765-43210").normalized, "919876543210");
    assert.strictEqual(normalizePhoneNumber("9876543210").normalized, "919876543210");
    assert.strictEqual(normalizePhoneNumber("09876543210").normalized, "919876543210");
    assert.strictEqual(normalizePhoneNumber("+1 (415) 555-2671").normalized, "14155552671");
    assert.strictEqual(normalizePhoneNumber("5876543210").isValid, true); // 10-digit non-Indian E.164 check
    assert.strictEqual(normalizePhoneNumber("915876543210").isValid, false); // Invalid 91 mobile starting with 5
    assert.strictEqual(normalizePhoneNumber("123").isValid, false);

    // Cross-country collision test: +19876500001 must NOT authorize vendor +919876500001
    Booking.findById = () => ({
      populate: () => ({
        populate: async () => ({
          _id: "65a000000000000000000601",
          status: "Pending",
          vendor: { phone: "+919876500001" },
        }),
      }),
    });
    const authRes = await processVendorAction({
      action: "ACCEPT",
      bookingId: "65a000000000000000000601",
      senderPhone: "19876500001",
    });
    assert.strictEqual(authRes.success, false);
    assert.strictEqual(authRes.code, "UNAUTHORIZED_VENDOR");
  });

  // 20. Template parameter validation & template mode payload
  await test(20, "Template parameter validation & WHATSAPP_USE_TEMPLATES=true payload construction", async () => {
    const catalog = getWhatsAppTemplateCatalog();
    assert.ok(catalog.vendor_new_booking);
    assert.ok(catalog.customer_booking_accepted);
    assert.ok(catalog.customer_payment_verified);

    // Reject missing/empty params
    const badCount = validateTemplateParams("customer_booking_submitted", ["Priya"]);
    assert.strictEqual(badCount.valid, false);

    const emptyParam = validateTemplateParams("customer_booking_submitted", ["Priya", "", "Vendor", "10 Dec", "b1"]);
    assert.strictEqual(emptyParam.valid, false);

    // Sanitize newlines/tabs/spaces
    const built = buildTemplatePayload("customer_booking_submitted", [
      "Priya\nSharma",
      "Royal\t\tHall",
      "Heritage     Venues",
      "10 Dec 2027",
      "65a001",
    ]);
    assert.strictEqual(built.name, "vivah_booking_submitted");
    assert.strictEqual(built.language.code, "en");
    assert.strictEqual(built.components[0].parameters[0].text, "Priya Sharma");
    assert.strictEqual(built.components[0].parameters[1].text, "Royal Hall");
    assert.strictEqual(built.components[0].parameters[2].text, "Heritage Venues");

    // Verify WHATSAPP_USE_TEMPLATES=true sends type: "template"
    delete process.env.TEST_MOCK_WHATSAPP;
    process.env.WHATSAPP_PHONE_NUMBER_ID = "555666777888";
    process.env.WHATSAPP_ACCESS_TOKEN = "TOKEN";
    process.env.WHATSAPP_USE_TEMPLATES = "true";

    let capturedPayload = null;
    globalThis.fetch = async (url, opts) => {
      capturedPayload = JSON.parse(opts.body);
      return { ok: true, status: 200, text: async () => JSON.stringify({ messages: [{ id: "wamid.tpl1" }] }) };
    };

    const res = await sendClientBookingAcceptedNotification(
      { _id: "65a001", customerName: "Priya", customerPhone: "9876543210", eventDateKey: "2027-12-10", advanceAmount: 1000 },
      { businessName: "Royal Venues" },
      { title: "Grand Lawn" }
    );
    assert.strictEqual(res.success, true);
    assert.strictEqual(capturedPayload.type, "template");
    assert.strictEqual(capturedPayload.template.name, "vivah_booking_accepted");
    assert.strictEqual(capturedPayload.template.components[0].parameters.length, 7);
  });

  console.log("\n=========================================================================");
  console.log(`  WhatsApp 20-Scenario Audit Results: ${passed}/${total} Passed, ${failed} Failed`);
  console.log("=========================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
};

runAuditTests().catch((err) => {
  console.error("Unhandled audit test error:", err);
  process.exit(1);
});
