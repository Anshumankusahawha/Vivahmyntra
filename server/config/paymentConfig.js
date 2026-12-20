import dotenv from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

if (!process.env.ADVANCE_PAYMENT_AMOUNT && !process.env.BUSINESS_UPI_ID) {
  const __dir = path.dirname(fileURLToPath(import.meta.url));
  dotenv.config({ path: path.resolve(__dir, "../.env") });
}

export const PAYMENT_STATUSES = {
  NOT_INITIATED: "Not Initiated",
  AWAITING_PAYMENT: "Awaiting Payment",
  VERIFICATION_PENDING: "Verification Pending",
  PAID: "Paid",
  REJECTED: "Rejected",
  REFUND_PENDING: "Refund Pending",
  REFUNDED: "Refunded",
};

export const ALLOWED_PAYMENT_STATUSES = Object.values(PAYMENT_STATUSES);

export const getAdvancePaymentAmount = () => {
  const envVal = Number(process.env.ADVANCE_PAYMENT_AMOUNT);
  return !isNaN(envVal) && envVal > 0 ? envVal : 1000;
};

export const getUpiId = () => {
  return (process.env.UPI_ID || process.env.BUSINESS_UPI_ID || "6307662190@pthdfc").trim();
};

// Backward-compatible alias used by existing helpers/tests
export const getBusinessUpiId = getUpiId;

export const getUpiDisplayName = () => {
  return (process.env.UPI_DISPLAY_NAME || "Anshuman Kushwaha").trim();
};

export const getUpiQrImage = () => {
  return (process.env.UPI_QR_IMAGE || "/assets/payment/upi-qr.png").trim();
};

export const getPaymentConfig = () => ({
  upiId: getUpiId(),
  upiDisplayName: getUpiDisplayName(),
  upiQrImage: getUpiQrImage(),
  paymentMethod: "UPI QR Code",
  advanceDefaultAmount: getAdvancePaymentAmount(),
});

export const calculatePaymentBreakdown = (totalPrice) => {
  const totalAmount = Math.max(0, Number(totalPrice) || 0);
  const defaultAdvance = getAdvancePaymentAmount();
  const advanceAmount = totalAmount > 0 ? Math.min(totalAmount, defaultAdvance) : defaultAdvance;
  const remainingAmount = Math.max(0, totalAmount - advanceAmount);

  return {
    totalAmount,
    advanceAmount,
    remainingAmount,
  };
};
