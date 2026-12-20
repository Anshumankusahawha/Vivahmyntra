import crypto from "crypto";

const DEFAULT_API_VERSION = "v21.0";
const DEFAULT_REQUEST_TIMEOUT_MS = 10000;
const DEFAULT_MAX_RETRIES = 2;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Masks a phone number for safe server logging (e.g., "919876543210" -> "91******3210").
 */
export const maskPhoneForLog = (phone) => {
  const digits = String(phone || "").replace(/\D/g, "");
  if (!digits) return "[no-phone]";
  if (digits.length <= 4) return "****";
  return `${digits.slice(0, 2)}${"*".repeat(Math.max(2, digits.length - 6))}${digits.slice(-4)}`;
};

/**
 * Masks a UTR / transaction reference so full financial identifiers are never sent over WhatsApp.
 */
export const maskTransactionRef = (ref) => {
  const clean = String(ref || "").trim();
  if (!clean || clean === "Verified") return "Verified";
  if (clean.length <= 4) return "****";
  return `****${clean.slice(-4)}`;
};

/**
 * Normalizes and returns the configured Meta Graph API version (e.g., "v21.0").
 */
export const getWhatsAppApiVersion = () => {
  const raw = (process.env.WHATSAPP_API_VERSION || DEFAULT_API_VERSION).trim();
  if (!raw) return DEFAULT_API_VERSION;
  const normalized = raw.startsWith("v") ? raw : `v${raw}`;
  if (!/^v\d+(\.\d+)?$/.test(normalized)) {
    return DEFAULT_API_VERSION;
  }
  return normalized;
};

/**
 * Normalizes phone numbers into international E.164 format without '+' prefix.
 * e.g., "+91 98765-43210" -> "919876543210"
 * "9876543210" (Indian 10-digit) -> "919876543210"
 */
export const normalizePhoneNumber = (rawPhone) => {
  if (!rawPhone || typeof rawPhone !== "string") {
    return { isValid: false, normalized: "", raw: rawPhone || "", error: "Missing phone number" };
  }

  const cleaned = rawPhone.trim().replace(/\D/g, "");

  if (!cleaned) {
    return { isValid: false, normalized: "", raw: rawPhone, error: "Empty phone digits" };
  }

  let normalized = cleaned;

  // Handle leading 0 (common in India trunk prefix e.g., 09876543210)
  if (normalized.length === 11 && normalized.startsWith("0")) {
    normalized = normalized.substring(1);
  }

  // Handle 10-digit Indian numbers (starts with 6, 7, 8, or 9)
  if (normalized.length === 10 && /^[6-9]/.test(normalized)) {
    normalized = `91${normalized}`;
  }

  // Handle 12-digit numbers starting with 91
  if (normalized.length === 12 && normalized.startsWith("91")) {
    const localPart = normalized.substring(2);
    if (!/^[6-9]\d{9}$/.test(localPart)) {
      return {
        isValid: false,
        normalized,
        raw: rawPhone,
        error: "Invalid Indian mobile number structure (must start with 6-9)",
      };
    }
  }

  // Standard E.164 length check (10 to 15 digits)
  if (normalized.length < 10 || normalized.length > 15) {
    return {
      isValid: false,
      normalized,
      raw: rawPhone,
      error: `Invalid phone length (${normalized.length} digits, expected 10-15)`,
    };
  }

  return {
    isValid: true,
    normalized,
    raw: rawPhone,
    formatted: `+${normalized}`,
    isIndian: normalized.startsWith("91") && normalized.length === 12,
  };
};

/**
 * Verifies Meta WhatsApp webhook X-Hub-Signature-256 header using SHA-256 HMAC.
 * Fails closed in production when WHATSAPP_APP_SECRET is missing.
 */
export const verifyWebhookSignature = (rawBody, signatureHeader, appSecret) => {
  const secret = typeof appSecret === "string" ? appSecret.trim() : "";

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      console.error("WHATSAPP_APP_SECRET not configured in production. Rejecting webhook signature.");
      return false;
    }
    console.warn("WHATSAPP_APP_SECRET not configured. Signature verification skipped in non-production.");
    return true;
  }

  if (rawBody === undefined || rawBody === null) {
    return false;
  }

  if (!signatureHeader || typeof signatureHeader !== "string" || !signatureHeader.startsWith("sha256=")) {
    return false;
  }

  const signatureHash = signatureHeader.substring(7).trim();
  if (!/^[0-9a-fA-F]{64}$/.test(signatureHash)) {
    return false;
  }

  try {
    const hmac = crypto.createHmac("sha256", secret);
    const expectedHash = hmac.update(rawBody).digest("hex");

    const signatureBuf = Buffer.from(signatureHash.toLowerCase(), "hex");
    const expectedBuf = Buffer.from(expectedHash.toLowerCase(), "hex");

    if (signatureBuf.length !== expectedBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(signatureBuf, expectedBuf);
  } catch (err) {
    console.error("WhatsApp webhook signature verification error:", err.message);
    return false;
  }
};

/**
 * Checks whether WhatsApp Cloud API outbound credentials are configured
 */
export const isWhatsAppConfigured = () => {
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  return Boolean(phoneId && token);
};

/**
 * Returns non-secret configuration status summary for diagnostics/admin UI
 */
export const getWhatsAppConfigSummary = () => {
  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const businessAccountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID?.trim();
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const verifyToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  const appSecret = process.env.WHATSAPP_APP_SECRET?.trim();
  const clientUrl = process.env.CLIENT_URL?.trim();
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE?.trim();

  return {
    configured: isWhatsAppConfigured(),
    apiVersion: getWhatsAppApiVersion(),
    phoneNumberId: phoneId ? "Configured" : "Missing",
    businessAccountId: businessAccountId ? "Configured" : "Missing",
    accessToken: accessToken ? "Configured" : "Missing",
    verifyToken: verifyToken ? "Configured" : "Missing",
    appSecret: appSecret ? "Configured" : "Missing",
    clientUrl: clientUrl ? "Configured" : "Default",
    adminPhone: adminPhone ? "Configured" : "Optional/Not Set",
    useTemplates: process.env.WHATSAPP_USE_TEMPLATES === "true",
    mockMode: process.env.TEST_MOCK_WHATSAPP === "true" && process.env.NODE_ENV !== "production",
  };
};

/**
 * Central catalog of Meta WhatsApp Message Templates required for VivahMyntra workflows.
 * All custom templates must be created & approved in Meta WhatsApp Manager before setting
 * WHATSAPP_USE_TEMPLATES=true in production.
 */
export const getWhatsAppTemplateCatalog = () => {
  const defaultLang = (process.env.WHATSAPP_TEMPLATE_LANGUAGE || "en").trim() || "en";
  return {
    vendor_new_booking: {
      key: "vendor_new_booking",
      name: (process.env.WHATSAPP_TEMPLATE_VENDOR_BOOKING || "vivah_vendor_booking_alert").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Notify vendor of a new customer booking request with quick Accept/Reject buttons",
      params: ["vendorName", "customerName", "serviceTitle", "eventDate", "bookingId", "totalAmount", "advanceAmount"],
      workflow: "Customer submits booking (createBooking) / Admin retries alert",
      hasQuickReplyButtons: process.env.WHATSAPP_TEMPLATE_VENDOR_HAS_BUTTONS === "true",
    },
    customer_booking_submitted: {
      key: "customer_booking_submitted",
      name: (process.env.WHATSAPP_TEMPLATE_BOOKING_SUBMITTED || "vivah_booking_submitted").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Confirm to customer that their booking request was submitted and sent to the vendor",
      params: ["customerName", "serviceTitle", "vendorName", "eventDate", "bookingId"],
      workflow: "Customer submits booking (createBooking)",
    },
    customer_booking_accepted: {
      key: "customer_booking_accepted",
      name: (process.env.WHATSAPP_TEMPLATE_BOOKING_ACCEPTED || "vivah_booking_accepted").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Notify customer that vendor accepted booking and share payment link",
      params: ["customerName", "vendorName", "serviceTitle", "eventDate", "bookingId", "advanceAmount", "paymentLink"],
      workflow: "Vendor accepts via WhatsApp webhook or Web Dashboard",
    },
    customer_booking_rejected: {
      key: "customer_booking_rejected",
      name: (process.env.WHATSAPP_TEMPLATE_BOOKING_REJECTED || "vivah_booking_rejected").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Notify customer politely that vendor declined booking and share browse link",
      params: ["customerName", "vendorName", "serviceTitle", "eventDate", "bookingId", "browseServicesLink"],
      workflow: "Vendor rejects via WhatsApp webhook or Web Dashboard",
    },
    customer_payment_submitted: {
      key: "customer_payment_submitted",
      name: (process.env.WHATSAPP_TEMPLATE_PAYMENT_SUBMITTED || "vivah_payment_submitted").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Acknowledge manual UPI payment proof receipt and pending admin verification",
      params: ["customerName", "serviceTitle", "bookingId", "advanceAmount"],
      workflow: "Customer submits manual UPI payment proof",
    },
    customer_payment_verified: {
      key: "customer_payment_verified",
      name: (process.env.WHATSAPP_TEMPLATE_PAYMENT_VERIFIED || "vivah_payment_verified").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Confirm admin approval of advance payment with receipt number and remaining balance",
      params: ["customerName", "serviceTitle", "bookingId", "receiptNumber", "advanceAmount", "remainingAmount"],
      workflow: "Admin approves manual UPI payment",
    },
    customer_payment_rejected: {
      key: "customer_payment_rejected",
      name: (process.env.WHATSAPP_TEMPLATE_PAYMENT_REJECTED || "vivah_payment_rejected").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Notify customer that payment proof was rejected or needs re-upload",
      params: ["customerName", "serviceTitle", "bookingId", "reason", "paymentLink"],
      workflow: "Admin rejects payment proof or requests clearer screenshot",
    },
    vendor_booking_cancelled: {
      key: "vendor_booking_cancelled",
      name: (process.env.WHATSAPP_TEMPLATE_BOOKING_CANCELLED || "vivah_vendor_booking_cancelled").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Notify vendor that a customer cancelled a pending booking request",
      params: ["vendorName", "customerName", "serviceTitle", "eventDate", "bookingId"],
      workflow: "Customer cancels pending booking",
    },
    admin_new_vendor: {
      key: "admin_new_vendor",
      name: (process.env.WHATSAPP_TEMPLATE_ADMIN_NEW_VENDOR || "vivah_admin_new_vendor").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Optional alert to admin when a new vendor registers for verification",
      params: ["businessName", "ownerName", "city"],
      workflow: "Vendor registers (requires WHATSAPP_ADMIN_PHONE)",
    },
    admin_new_booking: {
      key: "admin_new_booking",
      name: (process.env.WHATSAPP_TEMPLATE_ADMIN_NEW_BOOKING || "vivah_admin_new_booking").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Optional alert to admin when a new booking is placed",
      params: ["bookingId", "serviceTitle", "eventDate", "totalAmount"],
      workflow: "Customer creates booking (requires WHATSAPP_ADMIN_PHONE)",
    },
    admin_payment_pending: {
      key: "admin_payment_pending",
      name: (process.env.WHATSAPP_TEMPLATE_ADMIN_PAYMENT_PENDING || "vivah_admin_payment_pending").trim(),
      language: defaultLang,
      category: "UTILITY",
      purpose: "Optional alert to admin when UPI payment proof awaits manual review",
      params: ["bookingId", "serviceTitle", "advanceAmount"],
      workflow: "Customer submits payment proof (requires WHATSAPP_ADMIN_PHONE)",
    },
  };
};

/**
 * Sanitizes a single template parameter according to Meta Cloud API constraints:
 * No newlines, tabs, or >4 consecutive spaces, and non-empty string.
 */
export const sanitizeTemplateParam = (val, fallback = "N/A") => {
  const cleaned = String(val ?? "")
    .replace(/[\r\n\t]+/g, " ")
    .replace(/ {2,}/g, " ")
    .trim();
  if (!cleaned) return fallback;
  return cleaned.slice(0, 1024);
};

/**
 * Validates template parameters against the catalog definition.
 */
export const validateTemplateParams = (templateKey, params) => {
  const catalog = getWhatsAppTemplateCatalog();
  const templateDef = catalog[templateKey];
  if (!templateDef) {
    return { valid: false, error: `Unknown WhatsApp template key: ${templateKey}` };
  }

  if (!Array.isArray(params)) {
    return { valid: false, error: `Template parameters must be an array for '${templateKey}'` };
  }

  if (params.length !== templateDef.params.length) {
    return {
      valid: false,
      error: `Template '${templateDef.name}' expects ${templateDef.params.length} parameters (${templateDef.params.join(", ")}), received ${params.length}`,
    };
  }

  const sanitized = [];
  for (let i = 0; i < params.length; i++) {
    const rawVal = params[i];
    if (rawVal === undefined || rawVal === null || String(rawVal).trim() === "") {
      return {
        valid: false,
        error: `Template '${templateDef.name}' parameter '${templateDef.params[i]}' (index ${i}) cannot be empty`,
      };
    }
    sanitized.push(sanitizeTemplateParam(rawVal));
  }

  return { valid: true, templateDef, sanitizedParams: sanitized };
};

/**
 * Builds a Meta WhatsApp Cloud API template payload with validated parameters.
 */
export const buildTemplatePayload = (templateKey, params, buttonPayloads = []) => {
  const validation = validateTemplateParams(templateKey, params);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const { templateDef, sanitizedParams } = validation;
  const components = [
    {
      type: "body",
      parameters: sanitizedParams.map((text) => ({
        type: "text",
        text,
      })),
    },
  ];

  if (Array.isArray(buttonPayloads) && buttonPayloads.length > 0) {
    buttonPayloads.forEach((btnPayload, idx) => {
      components.push({
        type: "button",
        sub_type: "quick_reply",
        index: String(idx),
        parameters: [
          {
            type: "payload",
            payload: String(btnPayload),
          },
        ],
      });
    });
  }

  return {
    name: templateDef.name,
    language: { code: templateDef.language },
    components,
  };
};

/**
 * Classifies Meta Graph API errors safely without exposing credentials.
 */
export const classifyGraphApiError = (statusCode, errorObj = {}) => {
  const code = errorObj?.code ?? statusCode;
  const subcode = errorObj?.error_subcode;
  const message = String(errorObj?.message || `WhatsApp API error ${statusCode}`);

  if (statusCode === 401 || code === 190) {
    return {
      errorType: "AUTH_ERROR",
      retryable: false,
      message: "WhatsApp access token is invalid or expired.",
      code,
      subcode,
    };
  }

  if (statusCode === 429 || code === 4 || code === 17 || code === 80007 || code === 130429) {
    return {
      errorType: "RATE_LIMIT",
      retryable: true,
      message: "WhatsApp API rate limit exceeded. Please retry shortly.",
      code,
      subcode,
    };
  }

  if (code === 131047) {
    return {
      errorType: "WINDOW_EXPIRED",
      retryable: false,
      message: "24-hour customer service window closed. Approved WhatsApp template is required.",
      code,
      subcode,
    };
  }

  if (code === 131030) {
    return {
      errorType: "RECIPIENT_NOT_ALLOWED",
      retryable: false,
      message: "Recipient phone number is not in the Meta test number allowed recipient list.",
      code,
      subcode,
    };
  }

  if (code === 132000 || code === 132001 || code === 132012 || code === 132018) {
    return {
      errorType: "TEMPLATE_ERROR",
      retryable: false,
      message: `WhatsApp template error (${code}): ${message}`,
      code,
      subcode,
    };
  }

  if (code === 100 || code === 33 || statusCode === 404) {
    return {
      errorType: "INVALID_CONFIG_OR_PARAM",
      retryable: false,
      message: `Invalid WhatsApp Phone Number ID or request parameter (${code}).`,
      code,
      subcode,
    };
  }

  if (statusCode >= 500 || code === 131016 || code === 2) {
    return {
      errorType: "SERVER_ERROR",
      retryable: true,
      message: `Meta WhatsApp service temporarily unavailable (${statusCode}).`,
      code,
      subcode,
    };
  }

  return {
    errorType: "GRAPH_API_ERROR",
    retryable: false,
    message,
    code,
    subcode,
  };
};

/**
 * Core function to send WhatsApp messages via Meta WhatsApp Cloud API.
 * Includes mock precedence in tests, timeout protection, bounded retries for transient errors,
 * and sanitized error reporting.
 */
export const sendWhatsAppMessage = async ({ to, type = "text", text, interactive, template }) => {
  const phoneCheck = normalizePhoneNumber(to);
  if (!phoneCheck.isValid) {
    return {
      success: false,
      skipped: true,
      error: `Invalid phone number: ${phoneCheck.error}`,
      errorType: "INVALID_PHONE",
    };
  }

  const recipient = phoneCheck.normalized;

  // Test mock mode ALWAYS takes precedence in non-production to avoid accidental real messages
  if (process.env.TEST_MOCK_WHATSAPP === "true" && process.env.NODE_ENV !== "production") {
    const mockWamid = `wamid.mock_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    return {
      success: true,
      messageId: mockWamid,
      recipient,
      isMock: true,
      payloadType: type,
    };
  }

  // Check if live API credentials are configured
  if (!isWhatsAppConfigured()) {
    return {
      success: false,
      skipped: true,
      error: "WhatsApp Cloud API credentials (WHATSAPP_PHONE_NUMBER_ID / WHATSAPP_ACCESS_TOKEN) are not configured.",
      errorType: "NOT_CONFIGURED",
    };
  }

  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID.trim();
  const token = process.env.WHATSAPP_ACCESS_TOKEN.trim();
  if (!/^\d+$/.test(phoneId)) {
    return {
      success: false,
      error: "Invalid WHATSAPP_PHONE_NUMBER_ID format (expected numeric Meta Phone Number ID).",
      errorCode: "INVALID_PHONE_NUMBER_ID",
      errorType: "INVALID_CONFIG_OR_PARAM",
    };
  }

  const apiVersion = getWhatsAppApiVersion();
  const url = `https://graph.facebook.com/${apiVersion}/${phoneId}/messages`;

  const payload = {
    messaging_product: "whatsapp",
    recipient_type: "individual",
    to: recipient,
  };

  if (type === "interactive" && interactive) {
    payload.type = "interactive";
    payload.interactive = interactive;
  } else if (type === "template" && template) {
    if (!template.name || !template.language?.code) {
      return {
        success: false,
        error: "Invalid WhatsApp template payload: missing template name or language code.",
        errorType: "TEMPLATE_ERROR",
      };
    }
    payload.type = "template";
    payload.template = template;
  } else {
    payload.type = "text";
    payload.text = {
      preview_url: true,
      body: typeof text === "string" ? text : JSON.stringify(text),
    };
  }

  const timeoutMs = Math.max(1000, Number(process.env.WHATSAPP_REQUEST_TIMEOUT_MS) || DEFAULT_REQUEST_TIMEOUT_MS);
  const maxRetries = Math.max(0, Math.min(3, Number(process.env.WHATSAPP_MAX_RETRIES ?? DEFAULT_MAX_RETRIES)));

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timer);

      const rawText = await response.text();
      let data = {};
      if (rawText) {
        try {
          data = JSON.parse(rawText);
        } catch {
          data = { error: { message: `Non-JSON response from WhatsApp API (HTTP ${response.status})` } };
        }
      }

      if (!response.ok) {
        const classified = classifyGraphApiError(response.status, data?.error);
        console.error(
          `WhatsApp Send Error [${classified.errorType}/${classified.code}] to ${maskPhoneForLog(recipient)}:`,
          classified.message
        );

        if (classified.retryable && attempt < maxRetries) {
          const retryAfterHeader = response.headers?.get?.("retry-after");
          const retryAfterMs = retryAfterHeader && !isNaN(Number(retryAfterHeader))
            ? Math.min(5000, Number(retryAfterHeader) * 1000)
            : 400 * Math.pow(2, attempt);
          await sleep(retryAfterMs);
          continue;
        }

        return {
          success: false,
          error: classified.message,
          errorCode: classified.code,
          errorType: classified.errorType,
        };
      }

      const messageId = data?.messages?.[0]?.id || "";
      if (!messageId) {
        return {
          success: false,
          error: "WhatsApp API responded OK without a message ID.",
          errorType: "INVALID_RESPONSE",
        };
      }

      return {
        success: true,
        messageId,
        recipient,
        payloadType: payload.type,
        data,
      };
    } catch (error) {
      clearTimeout(timer);
      const isTimeout = error?.name === "AbortError";
      const errMsg = isTimeout
        ? `WhatsApp Cloud API request timed out after ${timeoutMs}ms`
        : error?.message || "Failed to connect to WhatsApp Cloud API";

      console.error(`WhatsApp Network/Request Error (${maskPhoneForLog(recipient)}):`, errMsg);

      if (attempt < maxRetries) {
        await sleep(300 * Math.pow(2, attempt));
        continue;
      }

      return {
        success: false,
        error: errMsg,
        errorType: isTimeout ? "TIMEOUT" : "NETWORK_ERROR",
      };
    }
  }

  return {
    success: false,
    error: "WhatsApp delivery failed after retries",
    errorType: "NETWORK_ERROR",
  };
};

/**
 * Helper to dispatch either a validated approved Meta template (when WHATSAPP_USE_TEMPLATES=true)
 * or a session interactive/text message (for 24h customer-service window / test number mode).
 */
const dispatchNotification = async ({
  to,
  templateKey,
  templateParams,
  templateButtons = [],
  interactive,
  text,
}) => {
  const useTemplates = process.env.WHATSAPP_USE_TEMPLATES === "true";

  if (useTemplates && templateKey) {
    let templatePayload;
    try {
      templatePayload = buildTemplatePayload(templateKey, templateParams, templateButtons);
    } catch (validationErr) {
      return {
        success: false,
        skipped: true,
        error: validationErr.message,
        errorType: "TEMPLATE_VALIDATION_ERROR",
      };
    }

    const templateRes = await sendWhatsAppMessage({
      to,
      type: "template",
      template: templatePayload,
    });

    if (
      !templateRes.success &&
      templateRes.errorType === "TEMPLATE_ERROR" &&
      process.env.WHATSAPP_ALLOW_SESSION_FALLBACK === "true" &&
      (interactive || text)
    ) {
      console.warn(`Template '${templatePayload.name}' failed; falling back to session message.`);
      return await sendWhatsAppMessage({
        to,
        type: interactive ? "interactive" : "text",
        interactive,
        text,
      });
    }

    return templateRes;
  }

  // Session mode (Meta Test Number with open 24h window, or Mock test mode)
  if (interactive) {
    const result = await sendWhatsAppMessage({
      to,
      type: "interactive",
      interactive,
    });

    // Only fallback to text if interactive message format failed (not auth/config/window/recipient blocks)
    const nonFallbackErrors = new Set([
      "AUTH_ERROR",
      "INVALID_CONFIG_OR_PARAM",
      "RECIPIENT_NOT_ALLOWED",
      "WINDOW_EXPIRED",
    ]);

    if (!result.success && !result.skipped && !nonFallbackErrors.has(result.errorType) && text) {
      console.warn("Interactive WhatsApp send failed, falling back to formatted text message...");
      return await sendWhatsAppMessage({
        to,
        type: "text",
        text,
      });
    }

    return result;
  }

  return await sendWhatsAppMessage({
    to,
    type: "text",
    text,
  });
};

const formatDisplayDate = (eventDate, eventDateKey, fallback = "Scheduled Date") => {
  if (eventDate) {
    const parsed = new Date(eventDate);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
    }
  }
  return eventDateKey || fallback;
};

/**
 * Helper to build interactive WhatsApp buttons for Vendor Booking Notification
 */
export const buildVendorBookingInteractiveMessage = (booking, vendor, service) => {
  const formattedDate = formatDisplayDate(booking.eventDate, booking.eventDateKey, "Scheduled Date");
  const total = Number(booking.totalAmount || service?.price || 0).toLocaleString("en-IN");
  const advance = Number(booking.advanceAmount || 0).toLocaleString("en-IN");
  const optionsText =
    booking.selectedOptions && booking.selectedOptions.length > 0
      ? booking.selectedOptions.map((o) => o.name).join(", ")
      : "";

  const bodyText =
    `💍 *New Booking Request – VivahMyntra*\n\n` +
    `Hello *${vendor?.businessName || vendor?.name || "Partner"}*!\n` +
    `You have received a new wedding booking request on VivahMyntra.\n\n` +
    `• *Customer:* ${booking.customerName || "Valued Client"}\n` +
    `• *Service:* ${service?.title || "Wedding Service"}\n` +
    `• *Event Date:* ${formattedDate}\n` +
    `• *Booking ID:* #${booking._id}\n` +
    `• *Package Amount:* ₹${total}\n` +
    `• *Advance Due:* ₹${advance}\n` +
    (optionsText ? `• *Options:* ${optionsText}\n` : "") +
    (booking.address ? `• *Venue:* ${booking.address}\n` : "") +
    (booking.message ? `• *Note:* "${booking.message}"\n` : "") +
    `\nPlease review this request and choose an action:`;

  return {
    type: "button",
    header: {
      type: "text",
      text: "💍 VivahMyntra Booking Alert",
    },
    body: {
      text: bodyText,
    },
    footer: {
      text: "VivahMyntra • Royal Wedding Services",
    },
    action: {
      buttons: [
        {
          type: "reply",
          reply: {
            id: `ACCEPT_${booking._id}`,
            title: "Accept Booking",
          },
        },
        {
          type: "reply",
          reply: {
            id: `REJECT_${booking._id}`,
            title: "Reject Booking",
          },
        },
      ],
    },
  };
};

/**
 * 1. Send Vendor New Booking Request Notification
 */
export const sendVendorBookingNotification = async (booking, vendor, service) => {
  const targetPhone = vendor?.whatsappNumber || vendor?.phone;
  if (!targetPhone) {
    return {
      success: false,
      skipped: true,
      error: "Vendor has no registered phone or WhatsApp number",
    };
  }

  if (vendor.whatsappOptedOut) {
    return {
      success: false,
      skipped: true,
      error: "Vendor has opted out of WhatsApp communications",
    };
  }

  const interactiveMessage = buildVendorBookingInteractiveMessage(booking, vendor, service);
  const formattedDate = formatDisplayDate(booking.eventDate, booking.eventDateKey, "Scheduled Date");
  const total = Number(booking.totalAmount || service?.price || 0).toLocaleString("en-IN");
  const advance = Number(booking.advanceAmount || 0).toLocaleString("en-IN");
  const catalog = getWhatsAppTemplateCatalog();
  const templateButtons = catalog.vendor_new_booking.hasQuickReplyButtons
    ? [`ACCEPT_${booking._id}`, `REJECT_${booking._id}`]
    : [];

  const result = await dispatchNotification({
    to: targetPhone,
    templateKey: "vendor_new_booking",
    templateParams: [
      vendor?.businessName || vendor?.name || "Partner",
      booking.customerName || "Valued Client",
      service?.title || "Wedding Service",
      formattedDate,
      String(booking._id),
      `₹${total}`,
      `₹${advance}`,
    ],
    templateButtons,
    interactive: interactiveMessage,
    text: `${interactiveMessage.body.text}\n\nTo respond, reply *ACCEPT ${booking._id}* or *REJECT ${booking._id}*.`,
  });

  return {
    ...result,
    recipientPhone: result.recipient || targetPhone,
  };
};

/**
 * 2. Send Customer Booking Request Submitted Confirmation
 */
export const sendClientBookingSubmittedNotification = async (booking, vendor, service) => {
  const targetPhone = booking?.customerPhone;
  if (!targetPhone || targetPhone === "N/A") {
    return {
      success: false,
      skipped: true,
      error: "Client has no registered contact number",
    };
  }

  const formattedDate = formatDisplayDate(booking.eventDate, booking.eventDateKey, "Scheduled Date");
  const vendorName = vendor?.businessName || vendor?.name || "the vendor";
  const serviceTitle = service?.title || "Wedding Service";

  const messageText =
    `💍 *Booking Request Submitted – VivahMyntra*\n\n` +
    `Hello *${booking.customerName || "Customer"}*,\n\n` +
    `Your booking request for *${serviceTitle}* with *${vendorName}* has been submitted successfully.\n\n` +
    `• *Booking ID:* #${booking._id}\n` +
    `• *Event Date:* ${formattedDate}\n` +
    `• *Status:* Pending Vendor Confirmation\n\n` +
    `We will notify you on WhatsApp as soon as the vendor responds.\n\n` +
    `_VivahMyntra • Your Wedding, Our Services_`;

  return await dispatchNotification({
    to: targetPhone,
    templateKey: "customer_booking_submitted",
    templateParams: [
      booking.customerName || "Customer",
      serviceTitle,
      vendorName,
      formattedDate,
      String(booking._id),
    ],
    text: messageText,
  });
};

/**
 * 3. Send Client Booking Accepted Notification with Payment Link
 */
export const sendClientBookingAcceptedNotification = async (booking, vendor, service) => {
  const targetPhone = booking?.customerPhone;
  if (!targetPhone || targetPhone === "N/A") {
    return {
      success: false,
      skipped: true,
      error: "Client has no registered contact number",
    };
  }

  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const paymentLink = `${clientUrl}/payment/${booking._id}`;
  const formattedDate = formatDisplayDate(booking.eventDate, booking.eventDateKey, "Your scheduled date");

  const total = Number(booking.totalAmount || service?.price || 0).toLocaleString("en-IN");
  const advance = Number(booking.advanceAmount || 0).toLocaleString("en-IN");
  const remaining = Number(booking.remainingAmount || 0).toLocaleString("en-IN");
  const vendorName = vendor?.businessName || vendor?.name || "the vendor";
  const serviceTitle = service?.title || "Wedding Service";

  const messageText =
    `❤️ *Your Booking Has Been Accepted! – VivahMyntra*\n\n` +
    `Hello *${booking.customerName || "Customer"}*!\n\n` +
    `Great news! Your royal wedding booking request has been accepted by *${vendorName}*.\n\n` +
    `• *Service:* ${serviceTitle}\n` +
    `• *Event Date:* ${formattedDate}\n` +
    `• *Booking ID:* #${booking._id}\n` +
    `• *Total Amount:* ₹${total}\n` +
    `• *Advance Due:* ₹${advance}\n` +
    `• *Remaining Balance:* ₹${remaining} (due on event date)\n\n` +
    `You can now proceed to complete your advance payment securely on VivahMyntra to lock in your date.\n\n` +
    `👉 *Payment Link:* ${paymentLink}\n\n` +
    `_VivahMyntra • Your Wedding, Our Services_`;

  return await dispatchNotification({
    to: targetPhone,
    templateKey: "customer_booking_accepted",
    templateParams: [
      booking.customerName || "Customer",
      vendorName,
      serviceTitle,
      formattedDate,
      String(booking._id),
      `₹${advance}`,
      paymentLink,
    ],
    text: messageText,
  });
};

/**
 * 4. Send Client Booking Rejected Notification
 */
export const sendClientBookingRejectedNotification = async (booking, vendor, service) => {
  const targetPhone = booking?.customerPhone;
  if (!targetPhone || targetPhone === "N/A") {
    return {
      success: false,
      skipped: true,
      error: "Client has no registered contact number",
    };
  }

  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const browseServicesLink = `${clientUrl}/services`;
  const formattedDate = formatDisplayDate(booking.eventDate, booking.eventDateKey, "Your requested date");
  const vendorName = vendor?.businessName || vendor?.name || "the vendor";
  const serviceTitle = service?.title || "Wedding Service";

  const messageText =
    `🕊️ *Booking Request Update – VivahMyntra*\n\n` +
    `Hello *${booking.customerName || "Customer"}*,\n\n` +
    `Thank you for choosing VivahMyntra for your royal wedding.\n\n` +
    `We regret to inform you that *${vendorName}* is unavailable for your selected date (${formattedDate}) and could not accept booking #${booking._id}.\n\n` +
    `No amount has been charged. You can discover and book other verified wedding services and luxury venues on our platform:\n\n` +
    `👉 *Explore Available Services:* ${browseServicesLink}\n\n` +
    `Warm regards,\n` +
    `*Team VivahMyntra*`;

  return await dispatchNotification({
    to: targetPhone,
    templateKey: "customer_booking_rejected",
    templateParams: [
      booking.customerName || "Customer",
      vendorName,
      serviceTitle,
      formattedDate,
      String(booking._id),
      browseServicesLink,
    ],
    text: messageText,
  });
};

/**
 * 5. Send Client Payment Proof Submitted Acknowledgment (NO UTR or screenshot URLs)
 */
export const sendClientPaymentSubmittedNotification = async (booking, payment, service) => {
  const targetPhone = booking?.customerPhone;
  if (!targetPhone || targetPhone === "N/A") {
    return {
      success: false,
      skipped: true,
      error: "Client has no registered contact number",
    };
  }

  const advancePaid = Number(payment?.advanceAmount || booking.advanceAmount || 0).toLocaleString("en-IN");
  const serviceTitle = service?.title || "your booking";

  const messageText =
    `🧾 *Payment Proof Received – VivahMyntra*\n\n` +
    `Hello *${booking.customerName || "Customer"}*,\n\n` +
    `We have received your advance payment submission of *₹${advancePaid}* for *${serviceTitle}* (Booking #${booking._id}).\n\n` +
    `Our verification team is reviewing your submission and will confirm your booking shortly.\n\n` +
    `_VivahMyntra • Your Wedding, Our Services_`;

  return await dispatchNotification({
    to: targetPhone,
    templateKey: "customer_payment_submitted",
    templateParams: [
      booking.customerName || "Customer",
      serviceTitle,
      String(booking._id),
      `₹${advancePaid}`,
    ],
    text: messageText,
  });
};

/**
 * 6. Send Client Advance Payment Confirmation (masks UTR; no sensitive payment proof URLs)
 */
export const sendClientPaymentConfirmationNotification = async (booking, payment, service) => {
  const targetPhone = booking?.customerPhone;
  if (!targetPhone || targetPhone === "N/A") {
    return {
      success: false,
      skipped: true,
      error: "Client has no registered contact number",
    };
  }

  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const voucherLink = `${clientUrl}/my-bookings`;
  const formattedDate = formatDisplayDate(booking.eventDate, booking.eventDateKey, "Your confirmed date");

  const advancePaid = Number(payment?.advanceAmount || booking.advanceAmount || 0).toLocaleString("en-IN");
  const remaining = Number(payment?.remainingAmount || booking.remainingAmount || 0).toLocaleString("en-IN");
  const receiptRef = booking?.receiptNumber || payment?.receiptNumber || maskTransactionRef(payment?.utrNumber || payment?.transactionId);
  const serviceTitle = service?.title || "your booking";

  const messageText =
    `🎉 *Advance Payment Verified! – VivahMyntra*\n\n` +
    `Hello *${booking.customerName || "Customer"}*!\n\n` +
    `Your online advance payment of *₹${advancePaid}* for *${serviceTitle}* has been received and verified successfully.\n\n` +
    `• *Booking ID:* #${booking._id}\n` +
    `• *Receipt Ref:* ${receiptRef}\n` +
    `• *Event Date:* ${formattedDate}\n` +
    `• *Remaining Balance:* ₹${remaining} (payable directly to the vendor offline)\n\n` +
    `Your event date is officially confirmed. Download your verified VivahMyntra booking voucher anytime:\n\n` +
    `👉 *View Voucher & Receipt:* ${voucherLink}\n\n` +
    `Thank you for trusting VivahMyntra! 👑`;

  return await dispatchNotification({
    to: targetPhone,
    templateKey: "customer_payment_verified",
    templateParams: [
      booking.customerName || "Customer",
      serviceTitle,
      String(booking._id),
      String(receiptRef),
      `₹${advancePaid}`,
      `₹${remaining}`,
    ],
    text: messageText,
  });
};

/**
 * 7. Send Client Payment Proof Rejected / Re-upload Required Notification
 */
export const sendClientPaymentRejectedNotification = async (booking, reason, service) => {
  const targetPhone = booking?.customerPhone;
  if (!targetPhone || targetPhone === "N/A") {
    return {
      success: false,
      skipped: true,
      error: "Client has no registered contact number",
    };
  }

  const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(/\/$/, "");
  const paymentLink = `${clientUrl}/payment/${booking._id}`;
  const serviceTitle = service?.title || "your booking";
  const safeReason = String(reason || "Could not verify payment details").trim().slice(0, 200);

  const messageText =
    `⚠️ *Payment Proof Action Required – VivahMyntra*\n\n` +
    `Hello *${booking.customerName || "Customer"}*,\n\n` +
    `Your advance payment submission for *${serviceTitle}* (Booking #${booking._id}) requires attention.\n\n` +
    `• *Reason:* ${safeReason}\n\n` +
    `Please re-upload valid payment proof on VivahMyntra:\n` +
    `👉 ${paymentLink}\n\n` +
    `_Team VivahMyntra_`;

  return await dispatchNotification({
    to: targetPhone,
    templateKey: "customer_payment_rejected",
    templateParams: [
      booking.customerName || "Customer",
      serviceTitle,
      String(booking._id),
      safeReason,
      paymentLink,
    ],
    text: messageText,
  });
};

/**
 * 8. Send Vendor Booking Cancellation Notification
 */
export const sendVendorBookingCancelledNotification = async (booking, vendor, service) => {
  const targetPhone = vendor?.whatsappNumber || vendor?.phone;
  if (!targetPhone) {
    return {
      success: false,
      skipped: true,
      error: "Vendor has no registered phone or WhatsApp number",
    };
  }

  if (vendor?.whatsappOptedOut) {
    return {
      success: false,
      skipped: true,
      error: "Vendor has opted out of WhatsApp communications",
    };
  }

  const formattedDate = formatDisplayDate(booking.eventDate, booking.eventDateKey, "Scheduled Date");
  const vendorName = vendor?.businessName || vendor?.name || "Partner";
  const serviceTitle = service?.title || "Wedding Service";

  const messageText =
    `ℹ️ *Booking Request Cancelled – VivahMyntra*\n\n` +
    `Hello *${vendorName}*,\n\n` +
    `Customer *${booking.customerName || "Client"}* has cancelled their pending booking request (#${booking._id}) for *${serviceTitle}* on *${formattedDate}*.\n\n` +
    `No action is required on your end.\n\n` +
    `_VivahMyntra Vendor Management_`;

  return await dispatchNotification({
    to: targetPhone,
    templateKey: "vendor_booking_cancelled",
    templateParams: [
      vendorName,
      booking.customerName || "Client",
      serviceTitle,
      formattedDate,
      String(booking._id),
    ],
    text: messageText,
  });
};

/**
 * 9. Optional Admin WhatsApp Alert (active only when WHATSAPP_ADMIN_PHONE is set)
 */
export const sendAdminWhatsAppAlert = async ({ templateKey, templateParams, text }) => {
  const adminPhone = process.env.WHATSAPP_ADMIN_PHONE?.trim();
  if (!adminPhone) {
    return {
      success: false,
      skipped: true,
      error: "WHATSAPP_ADMIN_PHONE is not configured",
    };
  }

  return await dispatchNotification({
    to: adminPhone,
    templateKey,
    templateParams,
    text,
  });
};

/**
 * 10. Send Vendor Action Confirmation (in-session reply after vendor clicks button/replies)
 */
export const sendVendorActionConfirmation = async (vendorPhone, action, booking) => {
  const phoneCheck = normalizePhoneNumber(vendorPhone);
  if (!phoneCheck.isValid) {
    return { success: false, skipped: true, error: phoneCheck.error };
  }

  const text =
    `✓ *Action Confirmed – VivahMyntra*\n\n` +
    `You have successfully *${action.toUpperCase()}ED* booking #${booking._id} for customer ${booking.customerName}.\n` +
    `The customer has been notified immediately via WhatsApp.\n\n` +
    `_VivahMyntra Vendor Management_`;

  return await sendWhatsAppMessage({
    to: phoneCheck.normalized,
    type: "text",
    text,
  });
};

/**
 * 11. Generate Manual wa.me fallback link
 */
export const generateManualWhatsAppLink = (phone, text) => {
  const phoneCheck = normalizePhoneNumber(phone);
  if (!phoneCheck.isValid) return "";
  return `https://wa.me/${phoneCheck.normalized}?text=${encodeURIComponent(text)}`;
};
