/**
 * Centralized Manual UPI Payment Configuration
 * Configure via Vite environment variables (VITE_UPI_ID, VITE_UPI_DISPLAY_NAME, VITE_UPI_QR_IMAGE)
 * or fallback to runtime configuration served by /api/payments/config.
 */
const normalizeQrPath = (rawPath) => {
  const value = String(rawPath || "/assets/payment/upi-qr.png").trim();
  if (value.startsWith("/public/")) return value.replace(/^\/public/, "");
  if (value.startsWith("public/")) return `/${value.replace(/^public\//, "")}`;
  return value || "/assets/payment/upi-qr.png";
};

export const DEFAULT_PAYMENT_CONFIG = {
  upiId: import.meta.env.VITE_UPI_ID || "6307662190@pthdfc",
  upiDisplayName: import.meta.env.VITE_UPI_DISPLAY_NAME || "Anshuman Kushwaha",
  upiQrImage: normalizeQrPath(import.meta.env.VITE_UPI_QR_IMAGE || "/assets/payment/upi-qr.png"),
  paymentMethod: "UPI QR Code",
};

export const resolvePaymentConfig = (serverConfig = null) => ({
  upiId: serverConfig?.upiId || DEFAULT_PAYMENT_CONFIG.upiId,
  upiDisplayName: serverConfig?.upiDisplayName || DEFAULT_PAYMENT_CONFIG.upiDisplayName,
  upiQrImage: normalizeQrPath(serverConfig?.upiQrImage || DEFAULT_PAYMENT_CONFIG.upiQrImage),
  paymentMethod: serverConfig?.paymentMethod || DEFAULT_PAYMENT_CONFIG.paymentMethod,
  advanceDefaultAmount: serverConfig?.advanceDefaultAmount || 1000,
});

export const PAYMENT_STATUS_META = {
  "Not Initiated": {
    label: "Not Initiated",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  "Awaiting Payment": {
    label: "Awaiting Payment",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  "Verification Pending": {
    label: "Verification Pending",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  Paid: {
    label: "Paid",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  Rejected: {
    label: "Rejected",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  "Refund Pending": {
    label: "Refund Pending",
    badgeClass: "bg-orange-50 text-orange-800 border-orange-200",
  },
  Refunded: {
    label: "Refunded",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
};

export const isBookingAdvancePaid = (booking) => {
  if (!booking) return false;
  return Boolean(
    booking.advancePaid ||
      booking.paymentStatus === "Paid" ||
      booking.paymentStatus === "Advance Paid" ||
      booking.status === "Advance Paid"
  );
};

export const canClientSubmitPayment = (booking) => {
  if (!booking || booking.bookingType === "Offline") return false;
  const bookingAccepted =
    booking.status === "Accepted" || booking.status === "Confirmed";
  if (!bookingAccepted) return false;
  if (isBookingAdvancePaid(booking)) return false;

  const blockedPaymentStatuses = [
    "Verification Pending",
    "Paid",
    "Advance Paid",
    "Refund Pending",
    "Refunded",
  ];
  return !blockedPaymentStatuses.includes(booking.paymentStatus);
};
