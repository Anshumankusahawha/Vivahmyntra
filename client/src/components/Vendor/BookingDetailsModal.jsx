import React, { useState } from "react";
import {
  FaTimes,
  FaDownload,
  FaPrint,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaMapMarkerAlt,
  FaCreditCard,
  FaCalendarAlt,
  FaLayerGroup,
  FaFileInvoice,
  FaCopy,
  FaCheck,
  FaExclamationTriangle,
  FaTag,
  FaWhatsapp,
} from "react-icons/fa";
import { generateBookingPDF } from "../../utils/generateBookingPDF";

const BookingDetailsModal = ({
  booking,
  onClose,
  onUpdateStatus,
  hasConflictingAcceptedBooking,
  currentVendor,
}) => {
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  if (!booking) return null;

  const isAdvancePaid =
    booking.status === "Advance Paid" ||
    booking.paymentStatus === "Advance Paid" ||
    booking.paymentStatus === "Paid" ||
    booking.advancePaid;
  const isAccepted =
    booking.status === "Accepted" ||
    booking.status === "Confirmed" ||
    isAdvancePaid;
  const isRejected = booking.status === "Rejected";
  const isPending = !isAccepted && !isRejected;

  const servicePrice = Number(booking.totalAmount || booking.service?.price || 0);
  const couponCode = booking.couponCode || "";
  const couponDiscount = Number(booking.couponDiscount || 0);
  const hasCoupon = Boolean(couponCode && couponDiscount > 0);
  const advanceAmount = Number(
    booking.advanceAmount || (isAdvancePaid ? (servicePrice > 0 ? Math.min(servicePrice, 1000) : 1000) : 0)
  );
  const originalAdvanceAmount = Number(
    booking.originalAdvanceAmount ||
      (hasCoupon ? advanceAmount + couponDiscount : advanceAmount)
  );
  const remainingAmount = Number(
    booking.remainingAmount !== undefined
      ? booking.remainingAmount
      : Math.max(0, servicePrice - originalAdvanceAmount)
  );

  const bookingId = booking._id || "";
  const shortId = bookingId.length > 8 ? bookingId.substring(0, 8).toUpperCase() : bookingId;

  const handleCopyId = () => {
    if (!bookingId) return;
    navigator.clipboard.writeText(bookingId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadPDF = () => {
    generateBookingPDF(booking, currentVendor);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleAction = async (status) => {
    if (!onUpdateStatus) return;
    try {
      setActionLoading(true);
      await onUpdateStatus(booking._id, status);
    } finally {
      setActionLoading(false);
    }
  };

  const getPaymentVerificationStatus = () => {
    if (booking.bookingType === "Offline") {
      return booking.paymentStatus === "Paid Offline" || booking.paymentStatus === "Paid"
        ? "Verified (Offline Direct)"
        : "Pending Offline Settlement";
    }
    if (isAdvancePaid) {
      return "Verified (UPI Advance Paid)";
    }
    if (booking.paymentStatus === "Verification Pending") {
      return "Verification Pending (Under Admin Review)";
    }
    if (booking.paymentStatus === "Rejected") {
      return "Proof Rejected (Client Resubmission Pending)";
    }
    if (booking.paymentStatus === "Refund Pending" || booking.paymentStatus === "Refunded") {
      return booking.paymentStatus;
    }
    if (booking.paymentStatus === "Failed") {
      return "Transaction Failed";
    }
    return "Awaiting Online Advance Payment";
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto font-body">
      <div
        id="booking-detail-modal-card"
        className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full shadow-2xl relative border border-stone-200/80 my-auto flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* --- HEADER --- */}
        <div className="bg-[#3B101D] text-white p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 shrink-0 border-b border-[#C9A45C]/30">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#641B2E] text-[#FFF8ED] border border-[#C9A45C]/40">
                {booking.service?.category || "Wedding Service"}
              </span>

              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                  booking.bookingType === "Offline"
                    ? "bg-amber-400 text-amber-950 border-amber-300"
                    : "bg-blue-400 text-blue-950 border-blue-300"
                }`}
              >
                {booking.bookingType || "Online"} Booking
              </span>

              <span
                className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full flex items-center gap-1 border ${
                  isAdvancePaid
                    ? "bg-emerald-400 text-emerald-950 border-emerald-300"
                    : isAccepted
                    ? "bg-sky-400 text-sky-950 border-sky-300"
                    : isRejected
                    ? "bg-rose-400 text-rose-950 border-rose-300"
                    : "bg-amber-300 text-amber-950 border-amber-200"
                }`}
              >
                {isAdvancePaid && <FaCheckCircle className="text-[10px]" />}
                {isAccepted && !isAdvancePaid && <FaCheckCircle className="text-[10px]" />}
                {isRejected && <FaTimesCircle className="text-[10px]" />}
                {isPending && <FaClock className="text-[10px]" />}
                {booking.status}
              </span>

              {booking.vendorResponseSource === "whatsapp" && (
                <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                  <FaWhatsapp className="text-emerald-400" /> via WhatsApp
                </span>
              )}
            </div>

            <h2 className="text-xl sm:text-2xl font-heading font-black text-white tracking-tight">
              {booking.service?.title || "Wedding Service Request"}
            </h2>

            <div className="flex items-center gap-2 mt-1 text-xs text-stone-300">
              <span>Booking ID: <strong className="font-mono text-white">#{shortId}</strong></span>
              <button
                type="button"
                onClick={handleCopyId}
                className="hover:text-white transition cursor-pointer p-1"
                title="Copy Full Booking ID"
              >
                {copied ? <FaCheck className="text-emerald-300 text-xs" /> : <FaCopy className="text-xs" />}
              </button>
            </div>
          </div>

          {/* Action Tools & Close */}
          <div className="flex items-center gap-2 self-end sm:self-center print:hidden">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="bg-[#641B2E] hover:bg-[#4E1322] text-[#C9A45C] border border-[#C9A45C]/40 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Download Branded PDF Voucher"
            >
              <FaDownload /> <span className="hidden sm:inline">PDF</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="bg-[#641B2E] hover:bg-[#4E1322] text-white border border-[#C9A45C]/40 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs cursor-pointer"
              title="Print Booking Slip"
            >
              <FaPrint /> <span className="hidden sm:inline">Print</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="text-stone-300 hover:text-white p-2 rounded-full hover:bg-white/10 transition cursor-pointer ml-1"
              title="Close Modal"
            >
              <FaTimes className="text-lg" />
            </button>
          </div>
        </div>

        {/* --- SCROLLABLE CONTENT BODY --- */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-stone-800 text-sm">
          {/* Conflict Warning if any */}
          {hasConflictingAcceptedBooking && !isAccepted && (
            <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3.5 flex items-start gap-3 text-amber-900 text-xs font-medium">
              <FaExclamationTriangle className="text-amber-600 text-base shrink-0 mt-0.5" />
              <div>
                <strong className="font-bold">Date Conflict Notice:</strong> You already have another confirmed / accepted booking on this exact event date ({new Date(booking.eventDate).toLocaleDateString("en-IN")}). Accepting this request may cause a scheduling conflict.
              </div>
            </div>
          )}

          {/* Grid Layout: Customer Info & Event Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* 1. CUSTOMER INFORMATION */}
            <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/80 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#641B2E] flex items-center gap-2 mb-3">
                  <FaUser className="text-xs" /> Customer Information
                </h3>
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase">Customer Name</label>
                    <p className="font-bold text-stone-900 text-base">{booking.customerName || "N/A"}</p>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase">Email Address</label>
                    <p className="text-stone-700 flex items-center gap-1.5 text-xs">
                      <FaEnvelope className="text-stone-400 text-xs shrink-0" />
                      {booking.customerEmail ? (
                        <a href={`mailto:${booking.customerEmail}`} className="text-[#641B2E] font-medium hover:underline">
                          {booking.customerEmail}
                        </a>
                      ) : (
                        <span className="text-stone-400 italic">Not provided</span>
                      )}
                    </p>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase">Phone Number</label>
                    <p className="text-stone-700 flex items-center gap-1.5 text-xs">
                      <FaPhone className="text-stone-400 text-xs shrink-0" />
                      {booking.customerPhone && booking.customerPhone !== "N/A" ? (
                        <a href={`tel:${booking.customerPhone}`} className="font-semibold text-stone-900 hover:text-[#641B2E]">
                          {booking.customerPhone}
                        </a>
                      ) : (
                        <span className="text-stone-400 italic">N/A</span>
                      )}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* 2. EVENT INFORMATION */}
            <div className="bg-[#FFF8ED]/60 rounded-2xl p-4 border border-[#C9A45C]/30 flex flex-col justify-between">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#641B2E] flex items-center gap-2 mb-3">
                  <FaCalendarAlt className="text-xs" /> Event Information
                </h3>
                <div className="space-y-2">
                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase">Scheduled Event Date</label>
                    <p className="font-extrabold text-[#641B2E] text-base">
                      {booking.eventDate
                        ? new Date(booking.eventDate).toLocaleDateString("en-IN", {
                            weekday: "long",
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          })
                        : "N/A"}
                    </p>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-stone-400 uppercase">Venue Address</label>
                    <p className="text-stone-700 text-xs flex items-start gap-1.5 mt-0.5">
                      <FaMapMarkerAlt className="text-[#641B2E] text-xs shrink-0 mt-0.5" />
                      <span className="font-medium text-stone-800">{booking.address || "Offline Event Venue"}</span>
                    </p>
                  </div>

                  {booking.message && (
                    <div>
                      <label className="text-[10px] font-bold text-stone-400 uppercase">Customer Message / Instructions</label>
                      <p className="text-xs text-stone-600 italic bg-white/80 p-2.5 rounded-xl border border-stone-200 mt-1">
                        "{booking.message}"
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* 3. SERVICE INFORMATION */}
          <div className="bg-white rounded-2xl p-4 border border-stone-200/80 shadow-xs">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500 flex items-center gap-2 mb-3">
              <FaLayerGroup className="text-xs text-[#641B2E]" /> Service Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-3 border-b border-stone-100">
              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Service Name</label>
                <p className="font-bold text-stone-900 text-sm">{booking.service?.title || "Wedding Service"}</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Category</label>
                <p className="font-semibold text-[#641B2E] text-sm">{booking.service?.category || "General"}</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Base / Service Price</label>
                <p className="font-black text-stone-900 text-sm">
                  ₹{Number(booking.basePrice || booking.service?.price || servicePrice).toLocaleString("en-IN")}
                </p>
              </div>
            </div>

            {/* Selected Options / Add-ons if present */}
            {booking.selectedOptions && booking.selectedOptions.length > 0 && (
              <div className="mt-3">
                <label className="text-[10px] font-bold text-stone-400 uppercase block mb-1.5">
                  Selected Service Customizations & Options:
                </label>
                <div className="space-y-1.5">
                  {booking.selectedOptions.map((opt, idx) => (
                    <div
                      key={idx}
                      className="flex items-start sm:items-center justify-between gap-2 text-xs bg-stone-50 px-3 py-2 rounded-xl border border-stone-100"
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <FaTag className="text-[#C9A45C] text-[10px] shrink-0" />
                        <span className="font-semibold text-stone-800 break-words">{opt.name}</span>
                        {opt.description && <span className="text-stone-400 text-[11px]">({opt.description})</span>}
                      </div>
                      <span className="font-bold text-[#641B2E] shrink-0">
                        + ₹{Number(opt.price || 0).toLocaleString("en-IN")}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 4. BOOKING & SYSTEM METADATA */}
          <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200/80">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-stone-500 flex items-center gap-2 mb-3">
              <FaFileInvoice className="text-xs text-[#641B2E]" /> Booking System Details
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Booking ID</label>
                <p className="font-mono text-stone-800 truncate" title={bookingId}>
                  {shortId}
                </p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Booking Type</label>
                <p className="font-bold text-stone-800">{booking.bookingType || "Online"}</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Created Date</label>
                <p className="text-stone-700">
                  {booking.createdAt
                    ? new Date(booking.createdAt).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })
                    : "N/A"}
                </p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Current Status</label>
                <p className="font-bold text-stone-900">{booking.status}</p>
              </div>
            </div>
          </div>

          {/* 5. PAYMENT INFORMATION & BREAKDOWN */}
          <div className="bg-gradient-to-br from-[#FFF8ED] to-white rounded-2xl p-4 sm:p-5 border border-[#C9A45C]/30">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#641B2E] flex flex-wrap items-center justify-between gap-2 mb-3">
              <span className="flex items-center gap-2">
                <FaCreditCard className="text-xs text-[#641B2E] shrink-0" /> Payment Information & Financial Breakdown
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                {getPaymentVerificationStatus()}
              </span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
              <div className="bg-white p-3 rounded-xl border border-stone-200 shadow-xs">
                <label className="text-[10px] font-bold text-stone-400 uppercase">Total Service Amount</label>
                <p className="text-lg font-black text-stone-900">₹{servicePrice.toLocaleString("en-IN")}</p>
              </div>

              <div className="bg-white p-3 rounded-xl border border-stone-200 shadow-xs">
                <label className="text-[10px] font-bold text-stone-400 uppercase">Advance Deposit</label>
                <p className="text-lg font-black text-emerald-600">
                  ₹{advanceAmount.toLocaleString("en-IN")}{" "}
                  <span className="text-[10px] font-medium text-stone-500">
                    ({isAdvancePaid ? "Paid" : "Pending"})
                  </span>
                </p>
                {hasCoupon && (
                  <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                    Orig ₹{originalAdvanceAmount.toLocaleString("en-IN")} − {couponCode} (₹{couponDiscount.toLocaleString("en-IN")})
                  </p>
                )}
              </div>

              <div className="bg-white p-3 rounded-xl border border-stone-200 shadow-xs">
                <label className="text-[10px] font-bold text-stone-400 uppercase">Remaining Balance</label>
                <p className="text-lg font-black text-[#641B2E]">₹{remainingAmount.toLocaleString("en-IN")}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-white/70 p-3 rounded-xl border border-stone-200">
              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Payment Status</label>
                <p className="font-bold text-stone-800">{booking.paymentStatus || (isAdvancePaid ? "Advance Paid" : "Unpaid")}</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Payment Mode</label>
                <p className="font-medium text-stone-700">
                  {booking.paymentType || (booking.bookingType === "Offline" ? "Direct Cash / Offline" : "Online Gateway")}
                </p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-stone-400 uppercase">Transaction ID</label>
                <p className="font-mono text-stone-800 truncate" title={booking.paymentId || "N/A"}>
                  {booking.paymentId || (booking.paymentType === "Cash" ? "Cash on Hand" : "N/A")}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* --- FOOTER ACTIONS --- */}
        <div className="bg-stone-50 p-4 sm:p-5 border-t border-stone-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0 print:hidden">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={handleDownloadPDF}
              className="flex-1 sm:flex-none bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 font-bold px-3 sm:px-4 py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer min-h-[40px]"
            >
              <FaDownload className="text-[#641B2E]" /> Download PDF
            </button>

            <button
              type="button"
              onClick={handlePrint}
              className="flex-1 sm:flex-none bg-white hover:bg-stone-100 text-stone-800 border border-stone-200 font-bold px-3 sm:px-4 py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-xs cursor-pointer min-h-[40px]"
            >
              <FaPrint className="text-[#C9A45C]" /> Print Slip
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
            {isPending && (
              <>
                <button
                  type="button"
                  disabled={actionLoading || hasConflictingAcceptedBooking}
                  onClick={() => handleAction("Accepted")}
                  className={`flex-1 sm:flex-none font-bold px-4 sm:px-5 py-2.5 rounded-xl text-xs transition flex items-center justify-center gap-1.5 min-h-[40px] ${
                    hasConflictingAcceptedBooking
                      ? "bg-stone-200 text-stone-400 cursor-not-allowed border border-stone-300"
                      : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs cursor-pointer"
                  }`}
                  title={hasConflictingAcceptedBooking ? "Date already booked" : "Accept Booking Request"}
                >
                  <FaCheckCircle /> Accept Booking
                </button>

                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleAction("Rejected")}
                  className="flex-1 sm:flex-none bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 sm:px-5 py-2.5 rounded-xl text-xs transition shadow-xs flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
                >
                  <FaTimesCircle /> Reject
                </button>
              </>
            )}

            {isAccepted && (
              <span className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-2.5 rounded-xl border border-emerald-200 min-h-[40px]">
                <FaCheckCircle className="text-emerald-600" />
                {isAdvancePaid ? "Advance Paid & Confirmed" : "Booking Accepted"}
              </span>
            )}

            {isRejected && (
              <span className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 text-xs font-bold text-rose-700 bg-rose-50 px-3 py-2.5 rounded-xl border border-rose-200 min-h-[40px]">
                <FaTimesCircle className="text-rose-600" /> Booking Rejected
              </span>
            )}

            <button
              type="button"
              onClick={onClose}
              className="flex-1 sm:flex-none bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer min-h-[40px] text-center"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingDetailsModal;
