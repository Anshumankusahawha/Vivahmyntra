import React, { useRef } from "react";
import Logo from "./Logo";
import {
  FaTimes,
  FaPrint,
  FaDownload,
  FaCheckCircle,
  FaCrown,
  FaCalendarAlt,
  FaMapMarkerAlt,
  FaUser,
  FaPhone,
  FaEnvelope,
  FaBuilding,
  FaHashtag,
  FaMoneyBillWave,
  FaClock,
  FaFileAlt,
} from "react-icons/fa";

const BookingReceiptModal = ({ booking, onClose, isVendorView = false }) => {
  const receiptRef = useRef();

  if (!booking) return null;

  const handlePrint = () => {
    window.print();
  };

  const savedVendor =
    typeof window !== "undefined" && localStorage.getItem("vendor")
      ? JSON.parse(localStorage.getItem("vendor"))
      : null;

  const vendorName =
    booking.vendor?.businessName ||
    booking.vendor?.name ||
    savedVendor?.businessName ||
    savedVendor?.name ||
    "Verified VivahMyntra Partner";
  const vendorPhone = booking.vendor?.phone || savedVendor?.phone || "N/A";
  const vendorEmail = booking.vendor?.email || savedVendor?.email || "N/A";

  const totalPrice = booking.totalAmount || booking.service?.price || 0;
  const couponCode = booking.couponCode || "";
  const couponDiscount = Number(booking.couponDiscount || 0);
  const hasCoupon = Boolean(couponCode && couponDiscount > 0);
  const advancePaid = booking.advancePaid
    ? Number(booking.advanceAmount || 1000)
    : booking.paymentStatus === "Paid" || booking.paymentStatus === "Advance Paid" || booking.status === "Advance Paid"
    ? Number(booking.advanceAmount || 1000)
    : 0;
  const originalAdvance = Number(
    booking.originalAdvanceAmount ||
      (hasCoupon && advancePaid > 0 ? advancePaid + couponDiscount : advancePaid)
  );
  const remainingAmount =
    booking.remainingAmount !== undefined
      ? Number(booking.remainingAmount)
      : Math.max(0, Number(totalPrice) - (advancePaid > 0 ? originalAdvance : 0));
  const transactionId = booking.paymentId || "N/A";
  const bookingDate = new Date(booking.createdAt).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
  const eventDateStr = new Date(booking.eventDate).toLocaleDateString("en-IN", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const handleDownloadHtml = () => {
    if (!receiptRef.current) return;
    const slipHtml = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Booking_Slip_${booking.customerName ? booking.customerName.replace(/[^a-zA-Z0-9]/g, "_") : "Client"}_${booking._id?.substring(0, 8)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 24px; color: #111827; max-width: 820px; margin: 0 auto; background: #fff; }
    .header { display: flex; justify-content: space-between; border-bottom: 2px solid #f3f4f6; padding-bottom: 16px; margin-bottom: 20px; }
    .brand { font-size: 28px; font-weight: 900; color: #641B2E; margin: 0; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 9999px; font-size: 11px; font-weight: 800; text-transform: uppercase; }
    .card-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
    .info-card { background: #FFF8ED; padding: 16px; border-radius: 14px; border: 1px solid #E8D5B5; }
    .info-label { font-size: 10px; font-weight: 800; color: #641B2E; text-transform: uppercase; margin-bottom: 6px; }
    .breakdown-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden; }
    .breakdown-table th { background: #f3f4f6; text-align: left; padding: 10px 14px; font-size: 11px; text-transform: uppercase; color: #4b5563; font-weight: 800; }
    .breakdown-table td { padding: 12px 14px; border-bottom: 1px solid #f3f4f6; font-size: 13px; }
    .signatures { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 40px; padding-top: 24px; border-top: 1px solid #e5e7eb; }
    .sig-line { border-bottom: 1px solid #9ca3af; height: 35px; width: 220px; margin-bottom: 6px; }
  </style>
</head>
<body>
  ${receiptRef.current.innerHTML}
</body>
</html>`;

    const blob = new Blob([slipHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Booking_Slip_${(booking.customerName || "Client").replace(/[^a-zA-Z0-9]/g, "_")}_${booking._id?.substring(0, 8)}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const isAdvancePaid =
    booking.status === "Advance Paid" ||
    booking.paymentStatus === "Paid" ||
    booking.paymentStatus === "Advance Paid" ||
    booking.advancePaid;

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-body">
      <div
        id="printable-receipt-modal"
        className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-8 shadow-2xl relative border border-gray-100 my-auto max-h-[92vh] overflow-y-auto flex flex-col"
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          type="button"
          className="absolute top-3 right-3 sm:top-6 sm:right-6 text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition print:hidden cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
          title="Close"
          aria-label="Close receipt modal"
        >
          <FaTimes className="text-xl" />
        </button>

        {/* Printable Receipt Body */}
        <div ref={receiptRef} className="space-y-5 sm:space-y-6">
          {/* Top Brand Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between border-b border-gray-200 pb-4 sm:pb-5 gap-3 pr-10">
            <div>
              <div className="flex items-center gap-2">
                <Logo size="md" showTagline={true} />
              </div>
              <p className="text-[11px] sm:text-xs text-gray-500 font-bold uppercase tracking-wider mt-1">
                {isVendorView
                  ? "Vendor Booking & Order Confirmation Slip"
                  : "Official Wedding Booking Confirmation Receipt"}
              </p>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest block">
                Booking ID
              </span>
              <span className="text-xs sm:text-sm font-mono font-black text-gray-900 block">
                #VIV-{booking._id?.substring(0, 8).toUpperCase()}
              </span>
              <span className="text-[11px] text-gray-400 block mt-0.5">
                Booked on: {bookingDate}
              </span>
              <span className="text-[10px] font-bold text-gray-500 uppercase bg-gray-100 px-2 py-0.5 rounded-md mt-1 inline-block">
                {isVendorView ? "Vendor Record Copy" : "Customer Copy"}
              </span>
            </div>
          </div>

          {/* Status Alert Banner */}
          <div
            className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border ${
              isAdvancePaid
                ? "bg-emerald-50 text-emerald-950 border-emerald-200"
                : booking.status === "Accepted"
                ? "bg-blue-50 text-blue-950 border-blue-200"
                : booking.status === "Rejected"
                ? "bg-rose-50 text-rose-950 border-rose-200"
                : "bg-amber-50 text-amber-950 border-amber-200"
            }`}
          >
            <div className="flex items-center gap-3">
              {isAdvancePaid ? (
                <FaCheckCircle className="text-2xl text-emerald-600 shrink-0" />
              ) : booking.status === "Accepted" ? (
                <FaCheckCircle className="text-2xl text-blue-600 shrink-0" />
              ) : (
                <FaClock className="text-2xl text-amber-600 shrink-0" />
              )}
              <div>
                <h4 className="font-extrabold text-sm">
                  Booking Status: {booking.status}
                </h4>
                <p className="text-xs opacity-90 mt-0.5">
                  {isAdvancePaid
                    ? "Advance payment verified via UPI QR. Slot officially locked."
                    : booking.paymentStatus === "Verification Pending"
                    ? "Payment proof submitted and awaiting admin verification."
                    : booking.status === "Accepted"
                    ? "Booking accepted by vendor. Awaiting customer advance payment."
                    : `Order state: ${booking.status}`}
                </p>
              </div>
            </div>

            <span className="text-[11px] sm:text-xs font-black uppercase px-3 py-1 bg-white rounded-full shadow-xs border shrink-0 self-start sm:self-auto">
              Payment: {booking.paymentStatus || (isAdvancePaid ? "Advance Paid" : "Unpaid")}
            </span>
          </div>

          {/* Client & Vendor Information Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
            {/* Customer Details Box */}
            <div className="bg-[#FFF8ED]/60 p-4 rounded-2xl border border-[#E8D5B5] space-y-2">
              <h4 className="text-[10px] font-bold text-[#641B2E] uppercase tracking-wider flex items-center gap-1.5 border-b border-[#E8D5B5] pb-1.5">
                <FaUser className="text-[#C9A45C]" /> Client / Customer Details
              </h4>
              <p className="font-bold text-gray-900 text-sm sm:text-base leading-snug">
                {booking.customerName}
              </p>
              <p className="text-xs text-gray-700 font-semibold flex items-center gap-1.5">
                <FaPhone className="text-gray-400" />{" "}
                <span className="font-mono">{booking.customerPhone}</span>
              </p>
              {booking.customerEmail && (
                <p className="text-xs text-gray-700 font-medium flex items-center gap-1.5 truncate">
                  <FaEnvelope className="text-gray-400 shrink-0" /> <span className="truncate">{booking.customerEmail}</span>
                </p>
              )}
            </div>

            {/* Vendor Details Box */}
            <div className="bg-[#FFF8ED]/30 p-4 rounded-2xl border border-[#E8D5B5] space-y-2">
              <h4 className="text-[10px] font-bold text-[#3B101D] uppercase tracking-wider flex items-center gap-1.5 border-b border-[#E8D5B5] pb-1.5">
                <FaBuilding className="text-[#C9A45C]" /> Vendor / Service Provider
              </h4>
              <p className="font-bold text-gray-900 text-sm sm:text-base leading-snug">
                {vendorName}
              </p>
              <p className="text-xs text-gray-700 font-semibold flex items-center gap-1.5">
                <FaPhone className="text-gray-400" />{" "}
                <span className="font-mono">{vendorPhone}</span>
              </p>
              {vendorEmail !== "N/A" && (
                <p className="text-xs text-gray-700 font-medium flex items-center gap-1.5 truncate">
                  <FaEnvelope className="text-gray-400 shrink-0" /> <span className="truncate">{vendorEmail}</span>
                </p>
              )}
            </div>
          </div>

          {/* Event Schedule & Venue Information */}
          <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 pb-2">
              <span className="font-bold text-gray-900 text-xs sm:text-sm flex items-center gap-2">
                <FaCalendarAlt className="text-[#641B2E]" /> Event Date:{" "}
                <span className="text-[#641B2E] font-bold">{eventDateStr}</span>
              </span>
              {transactionId !== "N/A" && (
                <span className="font-mono text-[10px] sm:text-[11px] font-bold bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40 px-2.5 py-0.5 rounded-full">
                  Txn ID: {transactionId}
                </span>
              )}
            </div>

            <p className="text-gray-700 flex items-start gap-1.5 pt-1">
              <FaMapMarkerAlt className="text-[#641B2E] mt-0.5 shrink-0" />
              <span>
                <strong className="text-gray-900">Venue Address:</strong>{" "}
                {booking.address}
              </span>
            </p>

            {booking.message && (
              <p className="text-gray-600 italic bg-white p-2.5 rounded-xl border border-gray-200 text-xs">
                <strong>Client Instructions / Note:</strong> "{booking.message}"
              </p>
            )}
          </div>

          {/* Service & Price Itemized Breakdown */}
          <div className="border border-gray-200 rounded-2xl overflow-hidden text-xs">
            <div className="bg-gray-100 px-4 py-2.5 font-bold text-gray-600 uppercase tracking-wider flex justify-between">
              <span>Item / Description</span>
              <span>Amount</span>
            </div>

            <div className="p-3.5 sm:p-4 bg-white flex justify-between items-start sm:items-center gap-3 border-b border-gray-100">
              <div className="min-w-0">
                <h5 className="font-bold text-gray-900 text-sm break-words">
                  {booking.service?.title || "Wedding Package"}
                </h5>
                <p className="text-gray-500 text-[11px]">
                  Category: {booking.service?.category || "Wedding Service"}{" "}
                  {booking.service?.city ? `• City: ${booking.service.city}` : ""}
                </p>
              </div>
              <span className="font-bold text-gray-900 text-sm shrink-0">
                ₹{Number(booking.basePrice || booking.service?.price || totalPrice).toLocaleString("en-IN")}
              </span>
            </div>

            {/* Selected Add-ons (if any) */}
            {booking.selectedOptions && booking.selectedOptions.length > 0 && (
              <div className="p-3 bg-gray-50/70 space-y-1.5 border-b border-gray-100">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block">
                  Selected Add-ons / Package Options:
                </span>
                {booking.selectedOptions.map((opt, idx) => (
                  <div
                    key={idx}
                    className="flex justify-between items-center text-gray-700 pl-2 border-l-2 border-[#C9A45C] text-xs"
                  >
                    <span>✓ {opt.name}</span>
                    <span className="font-bold text-[#641B2E]">
                      +₹{Number(opt.price).toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Total & Balances Table Summary */}
            <div className="bg-gray-50 p-4 space-y-2">
              <div className="flex justify-between text-gray-900 font-bold text-sm">
                <span>Total Booking Value:</span>
                <span className="text-[#641B2E] text-base font-bold">
                  ₹{Number(totalPrice).toLocaleString("en-IN")}
                </span>
              </div>

              {hasCoupon && (
                <>
                  <div className="flex justify-between text-gray-700 pt-2 border-t border-gray-200">
                    <span>Original Advance Amount:</span>
                    <span className="font-semibold">₹{Number(originalAdvance).toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Coupon Discount ({couponCode} • {booking.couponStatus || "Applied"}):</span>
                    <span>−₹{Number(couponDiscount).toLocaleString("en-IN")}</span>
                  </div>
                </>
              )}

              <div className="flex justify-between text-emerald-800 font-bold pt-2 border-t border-gray-200">
                <span>Advance Paid Online:</span>
                <span>₹{Number(advancePaid).toLocaleString("en-IN")}</span>
              </div>

              <div className="flex justify-between text-amber-900 font-bold text-xs sm:text-sm bg-amber-100/60 p-2.5 rounded-xl border border-amber-200">
                <span>Remaining Cash Due (Offline):</span>
                <span className="text-amber-800 text-sm sm:text-base">
                  ₹{Number(remainingAmount).toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>

          {/* Physical Signatures for Printed Records */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 sm:gap-8 pt-6 sm:pt-8 mt-4 border-t border-gray-200">
            <div>
              <div className="border-b-2 border-gray-300 w-full sm:w-48 h-8 mb-2"></div>
              <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Customer Signature
              </p>
              <p className="text-[10px] text-gray-400">Date & Event Confirmation</p>
            </div>
            <div className="sm:text-right flex flex-col sm:items-end">
              <div className="border-b-2 border-gray-300 w-full sm:w-48 h-8 mb-2"></div>
              <p className="text-xs font-bold text-gray-700 uppercase tracking-wider">
                Vendor Authorized Signatory
              </p>
              <p className="text-[10px] text-gray-400">VivahMyntra Partner Service</p>
            </div>
          </div>

          {/* Watermark Note */}
          <p className="text-center text-[10px] text-gray-400 italic pt-2">
            Generated via VivahMyntra • Your Wedding, Our Services • For questions, visit VivahMyntra Support
          </p>
        </div>

        {/* Modal Action Buttons (Hidden during printing) */}
        <div className="mt-6 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-gray-100 print:hidden">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 hover:bg-gray-100 text-xs font-bold transition-subtle cursor-pointer min-h-[44px] flex items-center justify-center"
          >
            Close
          </button>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold flex items-center justify-center gap-2 transition-subtle border border-gray-200 cursor-pointer min-h-[44px]"
              title="Download Slip File"
            >
              <FaDownload /> Download Slip (.html)
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] text-white text-xs font-bold flex items-center justify-center gap-2 transition-subtle shadow-md cursor-pointer min-h-[44px]"
              title="Print directly or save as PDF"
            >
              <FaPrint className="text-[#C9A45C]" /> Print / Save PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingReceiptModal;
