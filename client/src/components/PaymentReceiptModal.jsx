import React, { useRef } from "react";
import Logo from "./Logo";
import { FaTimes, FaPrint, FaCheckCircle, FaCrown, FaCalendarAlt, FaCreditCard, FaUser, FaBuilding, FaHashtag, FaMoneyBillWave } from "react-icons/fa";

const PaymentReceiptModal = ({ booking, payment, onClose }) => {
  const receiptRef = useRef();

  if (!booking && !payment) return null;

  const handlePrint = () => {
    window.print();
  };

  const totalAmount = booking?.totalAmount || booking?.service?.price || payment?.totalAmount || 0;
  const advanceAmount = Number(booking?.advanceAmount || payment?.advanceAmount || 1000);
  const couponCode = payment?.couponCode || booking?.couponCode || "";
  const couponDiscount = Number(payment?.couponDiscount ?? booking?.couponDiscount ?? 0);
  const hasCoupon = Boolean(couponCode && couponDiscount > 0);
  const originalAdvanceAmount = Number(
    payment?.originalAdvanceAmount ||
      booking?.originalAdvanceAmount ||
      (hasCoupon ? advanceAmount + couponDiscount : advanceAmount)
  );
  const couponStatus = payment?.couponStatus || booking?.couponStatus || (hasCoupon ? "Redeemed" : "None");
  const remainingAmount =
    booking?.remainingAmount !== undefined
      ? Number(booking.remainingAmount)
      : payment?.remainingAmount !== undefined
      ? Number(payment.remainingAmount)
      : Math.max(0, Number(totalAmount) - originalAdvanceAmount);
  const transactionId = payment?.utrNumber || booking?.paymentId || payment?.transactionId || "N/A";
  const receiptNumber = payment?.receiptNumber || booking?.receiptNumber || "";
  const verifiedTimestamp = payment?.verifiedAt || booking?.paymentVerifiedAt || payment?.paymentDate;
  const paymentDate = verifiedTimestamp
    ? new Date(verifiedTimestamp).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : new Date().toLocaleDateString("en-IN");
  const paymentMethod = payment?.paymentMethod || "UPI QR Code (Manual Verification)";

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-body">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-8 shadow-2xl relative border border-gray-100 my-auto max-h-[92vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 sm:top-6 sm:right-6 text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition print:hidden cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          aria-label="Close payment receipt modal"
        >
          <FaTimes className="text-xl" />
        </button>

        {/* Printable Area */}
        <div ref={receiptRef} className="print:p-6 space-y-5 sm:space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-200 pb-4 sm:pb-6 gap-3 pr-10">
            <div>
              <Logo size="md" showTagline={true} />
              <p className="text-[11px] sm:text-xs text-gray-400 font-semibold uppercase tracking-wider mt-1">
                Official Advance Payment Receipt
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase tracking-widest block">UTR / Reference ID</span>
              <span className="text-xs sm:text-sm font-mono font-bold text-[#641B2E]">
                {transactionId}
              </span>
              {receiptNumber && (
                <span className="text-[11px] font-mono font-semibold text-emerald-700 block mt-0.5">
                  Receipt: {receiptNumber}
                </span>
              )}
              <span className="text-[11px] sm:text-xs text-gray-400 block mt-0.5">
                Verified: {paymentDate}
              </span>
            </div>
          </div>

          {/* Success Banner */}
          <div className="bg-emerald-50 text-emerald-900 border border-emerald-200 p-4 sm:p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <FaCheckCircle className="text-2xl sm:text-3xl text-emerald-600 shrink-0" />
              <div>
                <h4 className="font-bold text-sm sm:text-base">Advance Payment Received</h4>
                <p className="text-xs text-emerald-700 font-medium">
                  Your advance amount has been securely processed via {paymentMethod}.
                </p>
              </div>
            </div>
            <span className="text-[10px] sm:text-xs font-bold bg-emerald-700 text-white px-3 py-1 rounded-full uppercase tracking-wider shrink-0 self-start sm:self-auto">
              SUCCESSFUL
            </span>
          </div>

          {/* Payment Summary Box */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 bg-[#FFF8ED]/40 p-4 sm:p-5 rounded-2xl border border-[#E8D5B5]/60 text-xs sm:text-sm">
            <div>
              <span className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase block mb-1">Customer Name</span>
              <p className="font-bold text-gray-900 flex items-center gap-1.5">
                <FaUser className="text-[#C9A45C] text-xs" /> {booking?.customerName || "Customer"}
              </p>
              <span className="text-xs text-gray-500 block mt-0.5">{booking?.customerEmail}</span>
            </div>

            <div>
              <span className="text-[10px] sm:text-xs font-bold text-gray-400 uppercase block mb-1">Service Vendor</span>
              <p className="font-bold text-gray-900 flex items-center gap-1.5">
                <FaBuilding className="text-[#641B2E] text-xs" /> {booking?.vendor?.name || "Verified Vendor"}
              </p>
              <span className="text-xs text-gray-500 block mt-0.5">{booking?.vendor?.phone}</span>
            </div>

            <div className="sm:col-span-2 pt-2 border-t border-[#E8D5B5]/60 flex flex-wrap justify-between items-center text-xs gap-2">
              <span className="flex items-center gap-1 text-gray-600">
                <FaHashtag className="text-[#C9A45C]" /> Booking Ref: <strong>#VIV-{booking?._id?.substring(0, 8).toUpperCase()}</strong>
              </span>
              <span className="flex items-center gap-1 text-gray-600">
                <FaCreditCard className="text-blue-500" /> Method: <strong>{paymentMethod}</strong>
              </span>
            </div>
          </div>

          {/* Financial Breakdown Table */}
          <div className="border border-gray-200 rounded-2xl overflow-hidden mb-6">
            <div className="hidden sm:grid bg-gray-100 px-5 py-3 text-xs font-bold text-gray-500 uppercase tracking-wider grid-cols-3">
              <span>Payment Details</span>
              <span className="text-center">Type</span>
              <span className="text-right">Amount</span>
            </div>
            <div className="sm:hidden bg-gray-100 px-3.5 py-2.5 text-[11px] font-bold text-gray-500 uppercase tracking-wider">
              Payment Breakdown
            </div>

            <div className="divide-y divide-gray-100 text-xs sm:text-sm">
              <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 flex flex-wrap sm:grid sm:grid-cols-3 items-center justify-between gap-1.5 sm:gap-2">
                <div className="min-w-0 flex-1">
                  <span className="font-bold text-gray-900 block break-words">{booking?.service?.title || "Wedding Service"}</span>
                  <span className="text-[11px] text-gray-500">Base Package</span>
                </div>
                <span className="hidden sm:inline text-center text-xs font-semibold text-gray-500">Base Price</span>
                <span className="sm:text-right font-bold text-gray-900 shrink-0">₹{Number(booking?.basePrice || booking?.service?.price || 0).toLocaleString("en-IN")}</span>
              </div>

              {booking?.selectedOptions && booking.selectedOptions.length > 0 && (
                <div className="px-3.5 sm:px-5 py-3 bg-[#FFF8ED]/60 space-y-1.5">
                  <span className="text-[10px] font-bold text-[#641B2E] uppercase tracking-wider block">Selected Add-on Options:</span>
                  {booking.selectedOptions.map((opt, idx) => (
                    <div key={idx} className="flex justify-between items-center gap-2 text-xs text-gray-700 pl-2 border-l-2 border-[#C9A45C]">
                      <span className="min-w-0 break-words">✓ {opt.name}</span>
                      <span className="font-bold text-[#641B2E] shrink-0">+₹{Number(opt.price).toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="px-3.5 sm:px-5 py-3 flex flex-wrap sm:grid sm:grid-cols-3 items-center justify-between gap-1.5 bg-gray-50 font-bold text-gray-900">
                <span>Final Service Total</span>
                <span className="hidden sm:inline text-center text-xs font-bold text-gray-500">Calculated</span>
                <span className="sm:text-right text-[#641B2E] text-sm sm:text-base shrink-0">₹{Number(totalAmount).toLocaleString("en-IN")}</span>
              </div>

              {hasCoupon && (
                <>
                  <div className="px-3.5 sm:px-5 py-3 flex flex-wrap sm:grid sm:grid-cols-3 items-center justify-between gap-1.5 bg-white">
                    <div>
                      <span className="font-semibold text-gray-800">Original Advance Amount</span>
                      <span className="text-[11px] text-gray-500 block">Before coupon discount</span>
                    </div>
                    <span className="hidden sm:inline text-center text-xs font-semibold text-gray-500">Advance</span>
                    <span className="sm:text-right font-bold text-gray-800 shrink-0">₹{Number(originalAdvanceAmount).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="px-3.5 sm:px-5 py-3 flex flex-wrap sm:grid sm:grid-cols-3 items-center justify-between gap-1.5 bg-emerald-50/40">
                    <div>
                      <span className="font-bold text-emerald-800">Coupon Discount ({couponCode})</span>
                      <span className="text-[11px] text-emerald-600 block">Applied to advance only</span>
                    </div>
                    <span className="hidden sm:inline-block text-center text-[10px] font-bold text-emerald-800 uppercase bg-emerald-100 px-2 py-0.5 rounded-full justify-self-center">
                      {couponStatus}
                    </span>
                    <span className="sm:text-right font-bold text-emerald-700 shrink-0">−₹{Number(couponDiscount).toLocaleString("en-IN")}</span>
                  </div>
                </>
              )}

              <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 flex flex-wrap sm:grid sm:grid-cols-3 items-center justify-between gap-1.5 bg-emerald-50/50">
                <div>
                  <span className="font-extrabold text-emerald-700">Advance Paid Online</span>
                  <span className="text-[11px] sm:text-xs text-emerald-600 block">Via UPI QR (Verified)</span>
                </div>
                <span className="hidden sm:inline-block text-center text-xs font-bold text-emerald-700 uppercase bg-emerald-100 px-2 py-0.5 rounded-full justify-self-center">
                  PAID
                </span>
                <span className="sm:text-right font-black text-emerald-600 text-sm sm:text-base shrink-0">₹{Number(advanceAmount).toLocaleString("en-IN")}</span>
              </div>

              <div className="px-3.5 sm:px-5 py-3 sm:py-3.5 flex flex-wrap sm:grid sm:grid-cols-3 items-center justify-between gap-1.5 bg-amber-50/40">
                <div>
                  <span className="font-bold text-amber-900">Remaining Balance</span>
                  <span className="text-[11px] sm:text-xs text-amber-600 block">Due after service (Offline)</span>
                </div>
                <span className="hidden sm:inline-block text-center text-xs font-bold text-amber-700 uppercase bg-amber-100 px-2 py-0.5 rounded-full justify-self-center">
                  OFFLINE PAYMENT
                </span>
                <span className="sm:text-right font-black text-amber-700 text-sm sm:text-base shrink-0">₹{Number(remainingAmount).toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Important Offline Notice */}
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200 text-xs text-amber-900 mb-6 flex items-start gap-2.5">
            <FaMoneyBillWave className="text-lg text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h5 className="font-bold mb-0.5">Important Offline Payment Notice</h5>
              <p>
                The remaining balance of <strong>₹{Number(remainingAmount).toLocaleString("en-IN")}</strong> is to be paid directly to the vendor offline upon successful completion of the wedding service.
              </p>
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-xs text-gray-400 italic">
            This receipt confirms your online advance payment for booking with VivahMyntra (Your Wedding, Our Services).
          </p>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 pt-4 border-t border-gray-100 print:hidden">
          <button
            onClick={onClose}
            className="w-full sm:w-auto justify-center px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 hover:bg-gray-50 text-xs sm:text-sm font-semibold transition cursor-pointer min-h-[44px] flex items-center"
          >
            Close
          </button>
          <button
            onClick={handlePrint}
            className="w-full sm:w-auto justify-center px-6 py-2.5 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] text-white text-xs sm:text-sm font-bold flex items-center gap-2 transition-subtle shadow-md cursor-pointer min-h-[44px]"
          >
            <FaPrint className="text-[#C9A45C]" /> Print / Save Payment Receipt
          </button>
        </div>
      </div>
    </div>
  );
};

export default PaymentReceiptModal;
