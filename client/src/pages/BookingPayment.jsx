import React, { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import PaymentReceiptModal from "../components/PaymentReceiptModal";
import ProtectedScreenshot from "../components/ProtectedScreenshot";
import API from "../services/api";
import {
  resolvePaymentConfig,
  PAYMENT_STATUS_META,
  isBookingAdvancePaid,
  canClientSubmitPayment,
} from "../config/paymentConfig";
import { useToast } from "../context/ToastContext";
import {
  FaArrowLeft,
  FaCheck,
  FaCheckCircle,
  FaClock,
  FaCopy,
  FaExclamationTriangle,
  FaFileInvoice,
  FaHashtag,
  FaLock,
  FaQrcode,
  FaShieldAlt,
  FaStore,
  FaTag,
  FaTimesCircle,
  FaUpload,
  FaUser,
} from "react-icons/fa";

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png"];

const BookingPayment = () => {
  const { bookingId } = useParams();
  const { showToast } = useToast();

  const [booking, setBooking] = useState(null);
  const [payment, setPayment] = useState(null);
  const [paymentConfig, setPaymentConfig] = useState(() => resolvePaymentConfig());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // QR & Form state
  const [qrLoading, setQrLoading] = useState(true);
  const [qrLoadError, setQrLoadError] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [utrNumber, setUtrNumber] = useState("");
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [screenshotPreview, setScreenshotPreview] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccessMsg, setSubmitSuccessMsg] = useState("");
  const [formError, setFormError] = useState("");
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // Coupon state (never auto-applied; customer must enter & click Apply)
  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [couponSuccess, setCouponSuccess] = useState("");
  const [reservationExpiredNotice, setReservationExpiredNotice] = useState(false);

  const fetchPaymentDetails = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get(`/payments/booking/${bookingId}`);
      if (res.data.success) {
        setBooking(res.data.booking);
        setPayment(res.data.payment || null);
        setPaymentConfig(resolvePaymentConfig(res.data.paymentConfig));
        if (res.data.couponReservationExpired) {
          setReservationExpiredNotice(true);
          setCouponSuccess("");
          setCouponError("Your previous coupon reservation expired. Original advance amount has been restored.");
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load booking payment details.");
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!active) return;
      await fetchPaymentDetails();
    };
    load();
    return () => {
      active = false;
    };
  }, [fetchPaymentDetails]);

  useEffect(() => {
    return () => {
      if (screenshotPreview) {
        URL.revokeObjectURL(screenshotPreview);
      }
    };
  }, [screenshotPreview]);

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(paymentConfig.upiId);
      setCopiedUpi(true);
      showToast("UPI ID copied to clipboard", "success");
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {
      showToast("Unable to copy UPI ID automatically", "error");
    }
  };

  const handleFileChange = (e) => {
    setFormError("");
    const file = e.target.files?.[0];
    if (!file) {
      setScreenshotFile(null);
      setScreenshotPreview("");
      return;
    }

    const ext = file.name.split(".").pop()?.toLowerCase();
    if (!ALLOWED_TYPES.includes(file.type) || !["jpg", "jpeg", "png"].includes(ext)) {
      setFormError("Only JPG, JPEG, and PNG screenshots are allowed.");
      e.target.value = "";
      return;
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      setFormError("Screenshot file size must be 5 MB or less.");
      e.target.value = "";
      return;
    }

    if (screenshotPreview) {
      URL.revokeObjectURL(screenshotPreview);
    }
    setScreenshotFile(file);
    setScreenshotPreview(URL.createObjectURL(file));
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    setCouponError("");
    setCouponSuccess("");
    setReservationExpiredNotice(false);

    const trimmed = couponInput.trim();
    if (!trimmed) {
      setCouponError("Please enter a coupon code.");
      return;
    }

    try {
      setCouponLoading(true);
      const res = await API.post("/coupons/apply", {
        code: trimmed,
        bookingId,
      });
      if (res.data.success) {
        setBooking(res.data.booking);
        setCouponInput("");
        const msg = res.data.message || "Coupon applied successfully!";
        setCouponSuccess(msg);
        showToast(msg, "success");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to apply coupon code.";
      setCouponError(msg);
      showToast(msg, "error");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    setCouponError("");
    setCouponSuccess("");
    setReservationExpiredNotice(false);

    try {
      setCouponLoading(true);
      const res = await API.post("/coupons/remove", { bookingId });
      if (res.data.success) {
        setBooking(res.data.booking);
        showToast("Coupon removed. Original advance amount restored.", "success");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Unable to remove coupon.";
      setCouponError(msg);
      showToast(msg, "error");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    setFormError("");
    setSubmitSuccessMsg("");

    const normalizedUtr = utrNumber.trim().toUpperCase();
    if (!/^[A-Z0-9]{12,26}$/.test(normalizedUtr) || /^(.)\1+$/.test(normalizedUtr) || !/\d/.test(normalizedUtr)) {
      setFormError("Please enter a valid 12 to 26 character alphanumeric UPI UTR / Transaction Reference Number.");
      return;
    }

    if (!screenshotFile) {
      setFormError("Please upload your UPI payment screenshot (JPG, JPEG, or PNG, max 5 MB).");
      return;
    }

    try {
      setSubmitting(true);
      const formData = new FormData();
      formData.append("bookingId", bookingId);
      formData.append("utrNumber", normalizedUtr);
      formData.append("screenshot", screenshotFile);

      const res = await API.post("/payments/manual/submit", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (res.data.success) {
        const msg =
          res.data.message ||
          "Your payment proof has been submitted successfully. Our team will verify your transaction and update your payment status.";
        setSubmitSuccessMsg(msg);
        setBooking(res.data.booking);
        setPayment(res.data.payment);
        setUtrNumber("");
        setScreenshotFile(null);
        setScreenshotPreview("");
        showToast("Payment proof submitted! Verification pending.", "success");
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to submit payment proof.";
      if (err.response?.data?.code === "COUPON_RESERVATION_EXPIRED") {
        setCouponError(msg);
        setCouponSuccess("");
        setReservationExpiredNotice(true);
        fetchPaymentDetails();
      }
      setFormError(msg);
      showToast(msg, "error");
    } finally {
      setSubmitting(false);
    }
  };

  const totalAmount = Number(booking?.totalAmount || booking?.service?.price || 0);
  const advanceAmount = Number(booking?.advanceAmount || payment?.advanceAmount || 1000);
  const couponDiscount = Number(booking?.couponDiscount ?? payment?.couponDiscount ?? 0);
  const appliedCouponCode = booking?.couponCode || payment?.couponCode || "";
  const couponStatus = booking?.couponStatus || payment?.couponStatus || "None";
  const hasCouponApplied = Boolean(appliedCouponCode && couponDiscount > 0);
  const originalAdvanceAmount = Number(
    booking?.originalAdvanceAmount ||
      payment?.originalAdvanceAmount ||
      (hasCouponApplied ? advanceAmount + couponDiscount : advanceAmount)
  );
  const remainingAmount = Number(
    booking?.remainingAmount !== undefined
      ? booking.remainingAmount
      : Math.max(0, totalAmount - originalAdvanceAmount)
  );

  const isPaid = isBookingAdvancePaid(booking);
  const isVerificationPending = booking?.paymentStatus === "Verification Pending";
  const isRejected = booking?.paymentStatus === "Rejected";
  const isAwaitingResubmit =
    booking?.paymentStatus === "Awaiting Payment" && Boolean(booking?.paymentRejectionReason);
  const canPay = canClientSubmitPayment(booking);
  const bookingRef = booking?._id ? `#VIV-${booking._id.substring(0, 8).toUpperCase()}` : "";
  const paymentMeta =
    PAYMENT_STATUS_META[booking?.paymentStatus] || {
      label: booking?.paymentStatus || "Not Initiated",
      badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
    };

  return (
    <div className="min-h-screen bg-[#FFF8ED]/40 flex flex-col font-body">
      <Navbar />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full flex-grow">
        <div className="mb-5 flex items-center justify-between gap-3 flex-wrap">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#641B2E] hover:text-[#3B101D] transition"
          >
            <FaArrowLeft className="text-[#C9A45C]" /> Back to My Bookings
          </Link>

          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#641B2E] bg-white px-3 py-1.5 rounded-full border border-[#E8D5B5]">
            <FaShieldAlt className="text-[#C9A45C]" /> Manual UPI Verification
          </span>
        </div>

        {loading ? (
          <div className="bg-white rounded-3xl p-10 border border-[#E8D5B5]/70 shadow-sm text-center text-sm text-[#252126]/60">
            Loading booking payment details...
          </div>
        ) : error ? (
          <div className="bg-white rounded-3xl p-8 border border-rose-200 shadow-sm text-center space-y-4">
            <FaExclamationTriangle className="text-3xl text-rose-600 mx-auto" />
            <h2 className="text-xl font-bold font-heading text-[#3B101D]">Unable to Load Payment Page</h2>
            <p className="text-sm text-rose-700">{error}</p>
            <Link
              to="/my-bookings"
              className="inline-flex items-center gap-2 bg-[#641B2E] text-white px-5 py-2.5 rounded-xl text-xs font-bold"
            >
              Return to My Bookings
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header & Booking Summary Card */}
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-[#E8D5B5] shadow-md overflow-hidden">
              <div className="bg-gradient-to-r from-[#3B101D] via-[#641B2E] to-[#3B101D] text-white p-5 sm:p-7 border-b border-[#C9A45C]/40">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
                      VivahMyntra Advance Payment
                    </span>
                    <h1 className="text-xl sm:text-2xl font-bold font-heading text-white">
                      {booking.service?.title || "Wedding Service Booking"}
                    </h1>
                    <p className="text-xs text-[#E8D5B5] mt-1 flex items-center gap-2 flex-wrap">
                      <span className="inline-flex items-center gap-1 font-mono">
                        <FaHashtag className="text-[#C9A45C]" /> {bookingRef}
                      </span>
                      <span className="opacity-60 hidden sm:inline">•</span>
                      <span className="font-mono text-[11px] opacity-80 break-all">ID: {booking._id}</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white">
                      Booking: {booking.status}
                    </span>
                    <span className={`text-[11px] font-bold px-3 py-1 rounded-full border ${paymentMeta.badgeClass}`}>
                      Payment: {paymentMeta.label}
                    </span>
                  </div>
                </div>
              </div>

              {/* Required Booking & Amount Details */}
              <div className="p-5 sm:p-7 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 text-xs sm:text-sm">
                  <div className="bg-[#FFF8ED]/70 p-3.5 rounded-2xl border border-[#E8D5B5]/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 block mb-1">
                      Customer Name
                    </span>
                    <p className="font-bold text-[#252126] flex items-center gap-1.5">
                      <FaUser className="text-[#C9A45C] shrink-0" /> {booking.customerName}
                    </p>
                  </div>

                  <div className="bg-[#FFF8ED]/70 p-3.5 rounded-2xl border border-[#E8D5B5]/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 block mb-1">
                      Vendor Name
                    </span>
                    <p className="font-bold text-[#252126] flex items-center gap-1.5">
                      <FaStore className="text-[#641B2E] shrink-0" />{" "}
                      {booking.vendor?.businessName || booking.vendor?.name || "Verified Vendor"}
                    </p>
                  </div>

                  <div className="bg-[#FFF8ED]/70 p-3.5 rounded-2xl border border-[#E8D5B5]/80">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 block mb-1">
                      Service Name
                    </span>
                    <p className="font-bold text-[#252126] truncate">
                      {booking.service?.title || "Wedding Service"}
                    </p>
                  </div>
                </div>

                {/* Amount Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block">
                      Total Booking Amount
                    </span>
                    <span className="text-xl font-bold font-heading text-[#252126] mt-1 block">
                      ₹{totalAmount.toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-gradient-to-br from-[#641B2E] to-[#3B101D] text-white border border-[#C9A45C] shadow-md">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#E8D5B5] block">
                      {hasCouponApplied ? "Final Advance Payable Now" : "Advance Payable Now"}
                    </span>
                    <div className="flex items-baseline gap-2 mt-1 flex-wrap">
                      <span className="text-2xl font-black font-heading text-[#FFF8ED]">
                        ₹{advanceAmount.toLocaleString("en-IN")}
                      </span>
                      {hasCouponApplied && (
                        <span className="text-xs line-through text-[#E8D5B5]/80 font-semibold">
                          ₹{originalAdvanceAmount.toLocaleString("en-IN")}
                        </span>
                      )}
                    </div>
                    {hasCouponApplied && (
                      <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold uppercase tracking-wide bg-emerald-500/20 text-emerald-100 border border-emerald-300/40 px-2 py-0.5 rounded-full">
                        <FaTag className="text-[9px]" /> {appliedCouponCode}: −₹{couponDiscount.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-amber-800 block">
                      Remaining Balance (Pay at Event)
                    </span>
                    <span className="text-xl font-bold font-heading text-amber-900 mt-1 block">
                      ₹{remainingAmount.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>

                <div className="bg-[#FFF8ED] border border-[#E8D5B5] rounded-xl px-4 py-2.5 text-xs text-[#641B2E] leading-relaxed">
                  <strong>How it works:</strong> You only pay the{" "}
                  <strong>Advance Payment (₹{advanceAmount.toLocaleString("en-IN")})</strong> online now to lock your wedding date. You pay the remaining <strong>₹{remainingAmount.toLocaleString("en-IN")}</strong> directly to the vendor on or before your event.
                  {hasCouponApplied && (
                    <span className="block mt-1 text-emerald-800 font-semibold">
                      Coupon <strong>{appliedCouponCode}</strong> saves ₹{couponDiscount.toLocaleString("en-IN")} on your advance payment only — total service price (₹{totalAmount.toLocaleString("en-IN")}) and remaining balance (₹{remainingAmount.toLocaleString("en-IN")}) remain unchanged.
                    </span>
                  )}
                </div>

                {/* Coupon Section inside Paid / Verification Pending Summary */}
                {!canPay && hasCouponApplied && (
                  <div className="bg-emerald-50/80 border border-emerald-200 rounded-2xl p-4 text-xs space-y-1.5">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                        <FaTag className="text-emerald-600" /> Coupon Applied: <span className="font-mono">{appliedCouponCode}</span>
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wide bg-white border border-emerald-300 text-emerald-800">
                        {couponStatus}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-emerald-950">
                      <div>Original advance: <strong>₹{originalAdvanceAmount.toLocaleString("en-IN")}</strong></div>
                      <div>Discount: <strong className="text-emerald-700">−₹{couponDiscount.toLocaleString("en-IN")}</strong></div>
                      <div>Final advance: <strong>₹{advanceAmount.toLocaleString("en-IN")}</strong></div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Case 1: Vendor hasn't accepted yet */}
            {booking.status !== "Accepted" && booking.status !== "Confirmed" && !isPaid && (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 text-center space-y-2">
                <FaClock className="text-3xl text-amber-600 mx-auto" />
                <h2 className="text-lg font-bold font-heading text-[#3B101D]">
                  Waiting for Vendor Acceptance
                </h2>
                <p className="text-xs sm:text-sm text-amber-900 max-w-lg mx-auto">
                  Advance payment becomes available once the vendor accepts your booking request. Current booking status: <strong>{booking.status}</strong>.
                </p>
              </div>
            )}

            {/* Case 2: Payment Verified & Paid */}
            {isPaid && (
              <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-emerald-200 shadow-sm space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-emerald-50 border border-emerald-200 p-4 sm:p-5 rounded-2xl">
                  <div className="flex items-start gap-3">
                    <FaCheckCircle className="text-3xl text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <h2 className="text-lg font-bold font-heading text-emerald-950">
                        Advance Payment Verified & Paid
                      </h2>
                      <p className="text-xs sm:text-sm text-emerald-800 mt-0.5">
                        Your advance payment of ₹{advanceAmount.toLocaleString("en-IN")} has been manually verified by the VivahMyntra team.
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowReceiptModal(true)}
                    className="w-full sm:w-auto px-5 py-3 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md cursor-pointer shrink-0"
                  >
                    <FaFileInvoice className="text-[#C9A45C]" /> View / Download Receipt
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-[#FFF8ED]/50 p-4 rounded-2xl border border-[#E8D5B5]">
                  <div>
                    <span className="text-[#252126]/60 font-bold uppercase block">UTR / Reference No.</span>
                    <span className="font-mono font-bold text-[#641B2E] text-sm">
                      {payment?.utrNumber || booking.paymentId || "Verified"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#252126]/60 font-bold uppercase block">Receipt Number</span>
                    <span className="font-mono font-bold text-[#252126] text-sm">
                      {payment?.receiptNumber || booking.receiptNumber || "Issued"}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#252126]/60 font-bold uppercase block">Verified On</span>
                    <span className="font-semibold text-[#252126]">
                      {payment?.verifiedAt || booking.paymentVerifiedAt
                        ? new Date(payment?.verifiedAt || booking.paymentVerifiedAt).toLocaleString("en-IN")
                        : "Verified"}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Case 3: Verification Pending */}
            {isVerificationPending && !isPaid && (
              <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-8 border border-amber-200 shadow-sm space-y-5">
                <div className="bg-amber-50 border border-amber-200 p-5 rounded-2xl flex items-start gap-3">
                  <FaClock className="text-2xl sm:text-3xl text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] font-black uppercase tracking-widest text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full inline-block mb-1.5">
                      Verification Pending
                    </span>
                    <h2 className="text-lg font-bold font-heading text-[#3B101D]">
                      Payment Proof Under Review
                    </h2>
                    <p className="text-xs sm:text-sm text-amber-950 mt-1 leading-relaxed">
                      {submitSuccessMsg ||
                        "Your payment proof has been submitted successfully. Our team will verify your transaction and update your payment status."}
                    </p>
                  </div>
                </div>

                {payment && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                    <div className="bg-[#FFF8ED]/50 p-4 rounded-2xl border border-[#E8D5B5] space-y-3 text-xs">
                      <h3 className="font-bold text-sm font-heading text-[#641B2E]">
                        Submitted Transaction Details
                      </h3>
                      <div className="flex flex-wrap justify-between gap-2 border-b border-[#E8D5B5]/60 pb-2">
                        <span className="text-[#252126]/60">Booking Reference:</span>
                        <span className="font-mono font-bold text-[#3B101D] break-all">{bookingRef}</span>
                      </div>
                      {hasCouponApplied && (
                        <>
                          <div className="flex flex-wrap justify-between gap-2 border-b border-[#E8D5B5]/60 pb-2">
                            <span className="text-[#252126]/60">Original Advance:</span>
                            <span className="font-semibold text-[#252126]">₹{originalAdvanceAmount.toLocaleString("en-IN")}</span>
                          </div>
                          <div className="flex flex-wrap justify-between gap-2 border-b border-[#E8D5B5]/60 pb-2">
                            <span className="text-[#252126]/60">Coupon ({appliedCouponCode}):</span>
                            <span className="font-bold text-emerald-700">−₹{couponDiscount.toLocaleString("en-IN")} ({couponStatus})</span>
                          </div>
                        </>
                      )}
                      <div className="flex flex-wrap justify-between gap-2 border-b border-[#E8D5B5]/60 pb-2">
                        <span className="text-[#252126]/60">Amount Paid:</span>
                        <span className="font-bold text-[#641B2E]">₹{advanceAmount.toLocaleString("en-IN")}</span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-2 border-b border-[#E8D5B5]/60 pb-2">
                        <span className="text-[#252126]/60">UTR Number:</span>
                        <span className="font-mono font-bold text-[#252126] break-all">{payment.utrNumber}</span>
                      </div>
                      <div className="flex flex-wrap justify-between gap-2">
                        <span className="text-[#252126]/60">Submitted At:</span>
                        <span className="font-medium text-[#252126]">
                          {new Date(payment.submittedAt || payment.createdAt).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
                      <span className="text-xs font-bold text-slate-600 block">
                        Uploaded Payment Screenshot
                      </span>
                      <div className="max-h-72 overflow-hidden rounded-xl border border-slate-200 bg-white flex items-center justify-center">
                        <ProtectedScreenshot
                          screenshotUrl={payment.screenshotUrl}
                          alt="Submitted UPI payment proof"
                          className="max-h-72 w-auto object-contain"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Case 4: Client Can Pay & Submit Proof (Awaiting Payment / Rejected / Not Initiated) */}
            {canPay && (
              <div className="space-y-6">
                {(isRejected || isAwaitingResubmit) && (
                  <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 sm:p-5 flex items-start gap-3">
                    <FaTimesCircle className="text-2xl text-rose-600 shrink-0 mt-0.5" />
                    <div className="text-xs sm:text-sm">
                      <h3 className="font-bold text-rose-900">
                        {isRejected ? "Previous Payment Proof Rejected" : "New Screenshot Requested by Admin"}
                      </h3>
                      <p className="text-rose-800 mt-1">
                        <strong>Reason:</strong>{" "}
                        {booking.paymentRejectionReason ||
                          payment?.rejectionReason ||
                          "Unable to verify previous proof. Please submit a clear screenshot and valid UTR."}
                      </p>
                      <p className="text-rose-700 text-xs mt-1">
                        Please upload a valid payment screenshot and UTR below to re-submit for verification.
                      </p>
                    </div>
                  </div>
                )}

                {/* Coupon Section (Customer must enter & apply manually — never auto-applied) */}
                <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-[#E8D5B5] shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-8 h-8 rounded-xl bg-[#FFF8ED] border border-[#C9A45C]/50 text-[#641B2E] flex items-center justify-center shrink-0">
                        <FaTag className="text-xs" />
                      </span>
                      <div>
                        <label
                          htmlFor="coupon-code-input"
                          className="text-sm sm:text-base font-bold font-heading text-[#3B101D] block"
                        >
                          Have a coupon code?
                        </label>
                        <p className="text-[11px] text-[#252126]/65">
                          Applies to advance payment only (minimum advance strictly above ₹200 required).
                        </p>
                      </div>
                    </div>
                    {hasCouponApplied && (
                      <span className="self-start sm:self-center text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {couponStatus === "Reserved" ? "Reserved (Pending Payment)" : couponStatus}
                      </span>
                    )}
                  </div>

                  {!hasCouponApplied ? (
                    <form onSubmit={handleApplyCoupon} className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        id="coupon-code-input"
                        type="text"
                        value={couponInput}
                        onChange={(e) => {
                          setCouponInput(e.target.value);
                          if (couponError) setCouponError("");
                        }}
                        placeholder="Enter coupon code (e.g. VIVAH2027)"
                        autoComplete="off"
                        className="flex-1 px-4 py-2.5 rounded-xl border border-[#E8D5B5] bg-[#FFF8ED]/30 focus:bg-white focus:outline-none focus:border-[#641B2E] text-sm font-mono font-semibold text-[#252126] uppercase placeholder:normal-case placeholder:font-body placeholder:font-normal min-h-[44px]"
                      />
                      <button
                        type="submit"
                        disabled={couponLoading}
                        className="px-6 py-2.5 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] disabled:opacity-60 text-white text-xs sm:text-sm font-bold transition cursor-pointer min-h-[44px] shrink-0"
                      >
                        {couponLoading ? "Applying..." : "Apply"}
                      </button>
                    </form>
                  ) : (
                    <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-start gap-2.5">
                          <FaCheckCircle className="text-emerald-600 text-lg shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs sm:text-sm font-bold text-emerald-950">
                              Coupon <span className="font-mono">{appliedCouponCode}</span> applied!
                            </p>
                            <p className="text-[11px] text-emerald-800">
                              You save <strong>₹{couponDiscount.toLocaleString("en-IN")}</strong> on your advance payment. Reserved until payment proof verification.
                              {booking?.couponExpiresAt && couponStatus === "Reserved" && (
                                <span className="block mt-0.5 text-[10px] text-emerald-700">
                                  Reservation held until{" "}
                                  {new Date(booking.couponExpiresAt).toLocaleTimeString("en-IN", {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                  . Permanently redeemed only after admin verifies your payment.
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={handleRemoveCoupon}
                          disabled={couponLoading}
                          className="self-start sm:self-center px-3.5 py-2 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer shrink-0 disabled:opacity-60"
                        >
                          {couponLoading ? "Removing..." : "Remove"}
                        </button>
                      </div>

                      <div className="bg-white/90 rounded-xl border border-emerald-200/80 p-3 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">Original Advance</span>
                          <span className="font-bold text-slate-800">₹{originalAdvanceAmount.toLocaleString("en-IN")}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">Coupon Discount</span>
                          <span className="font-bold text-emerald-700">−₹{couponDiscount.toLocaleString("en-IN")}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block text-[10px] uppercase font-bold">Final Advance Payable</span>
                          <span className="font-black text-[#641B2E] text-sm">₹{advanceAmount.toLocaleString("en-IN")}</span>
                        </div>
                      </div>
                    </div>
                  )}

                  {couponError && (
                    <div
                      role="alert"
                      className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2"
                    >
                      <FaExclamationTriangle className="text-rose-600 shrink-0 mt-0.5" />
                      <span>{couponError}</span>
                    </div>
                  )}

                  {couponSuccess && hasCouponApplied && !reservationExpiredNotice && (
                    <p className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1.5">
                      <FaCheck className="text-emerald-600" /> {couponSuccess}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left: Manual UPI QR Code & Details */}
                  <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-[#E8D5B5] shadow-sm flex flex-col justify-between space-y-5">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <span className="text-[11px] font-bold uppercase tracking-widest text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/40 px-3 py-1 rounded-full inline-flex items-center gap-1.5">
                          <FaQrcode className="text-[#C9A45C] shrink-0" /> Step 1: Pay via UPI QR
                        </span>
                        <span className="text-xs font-bold text-[#641B2E]">
                          Pay Exactly ₹{advanceAmount.toLocaleString("en-IN")}
                        </span>
                      </div>

                      <h2 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D]">
                        Scan & Pay Advance Amount
                      </h2>
                      <p className="text-xs sm:text-sm text-[#252126]/80 mt-1.5 font-medium bg-[#FFF8ED] border border-[#E8D5B5] p-3 rounded-xl">
                        Scan this QR using any UPI application and pay the exact amount.
                      </p>

                      {/* Prominent Payable Amount */}
                      <div className="mt-4 p-4 rounded-2xl bg-[#FFF8ED] border-2 border-[#C9A45C] text-center">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#641B2E] block">
                          Exact Payable Advance Amount
                        </span>
                        <span className="text-3xl sm:text-4xl font-black font-heading text-[#3B101D] mt-0.5 block">
                          ₹{advanceAmount.toLocaleString("en-IN")}
                        </span>
                      </div>

                      {/* Actual UPI QR Image */}
                      <div className="mt-5 flex flex-col items-center">
                        <div className="relative p-3 sm:p-4 bg-white rounded-2xl border-2 border-[#641B2E]/20 shadow-md w-full max-w-[224px] aspect-square sm:max-w-[256px] md:max-w-[288px] flex items-center justify-center overflow-hidden">
                          {qrLoading && !qrLoadError && (
                            <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#FFF8ED]/80 text-xs text-[#641B2E] font-medium gap-2 p-4">
                              <div className="w-8 h-8 border-2 border-[#C9A45C] border-t-[#641B2E] rounded-full animate-spin" />
                              <span>Loading UPI QR code...</span>
                            </div>
                          )}

                          {!qrLoadError ? (
                            <img
                              src={paymentConfig.upiQrImage}
                              alt={`UPI QR Code for ${paymentConfig.upiDisplayName}`}
                              className={`w-full h-full object-contain rounded-lg transition-opacity duration-200 ${
                                qrLoading ? "opacity-0" : "opacity-100"
                              }`}
                              onLoad={() => {
                                setQrLoading(false);
                                setQrLoadError(false);
                              }}
                              onError={() => {
                                setQrLoading(false);
                                setQrLoadError(true);
                              }}
                            />
                          ) : (
                            <div className="text-center p-3 space-y-2 text-xs text-slate-600">
                              <FaQrcode className="text-4xl text-[#641B2E]/40 mx-auto" />
                              <p className="font-bold text-rose-700">Unable to load UPI QR image</p>
                              <p className="text-[11px] leading-relaxed">
                                Expected QR image at{" "}
                                <code className="bg-slate-100 px-1 rounded break-all">
                                  {paymentConfig.upiQrImage}
                                </code>
                                . Please pay using the UPI ID below or contact support.
                              </p>
                            </div>
                          )}
                        </div>
                        <span className="text-[11px] text-[#252126]/60 mt-2 font-medium text-center">
                          Paytm • PhonePe • Google Pay • BHIM • Any UPI App
                        </span>
                      </div>
                    </div>

                    {/* UPI ID & Account Name */}
                    <div className="bg-[#FFF8ED]/70 p-4 rounded-2xl border border-[#E8D5B5] space-y-3 text-xs sm:text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 block">
                            Account Name
                          </span>
                          <span className="font-bold text-[#3B101D] text-sm sm:text-base">
                            {paymentConfig.upiDisplayName}
                          </span>
                        </div>
                        <span className="text-[10px] font-bold uppercase px-2.5 py-1 rounded-full bg-white border border-[#E8D5B5] text-[#641B2E]">
                          {paymentConfig.paymentMethod}
                        </span>
                      </div>

                      <div className="pt-2 border-t border-[#E8D5B5]/70 flex items-center justify-between gap-2 flex-wrap">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 block">
                            UPI ID
                          </span>
                          <span className="font-mono font-bold text-[#641B2E] text-sm sm:text-base break-all">
                            {paymentConfig.upiId}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={handleCopyUpi}
                          className="px-3.5 py-2 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] text-white text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shrink-0 min-h-[40px]"
                        >
                          {copiedUpi ? (
                            <>
                              <FaCheck className="text-[#C9A45C]" /> Copied
                            </>
                          ) : (
                            <>
                              <FaCopy className="text-[#C9A45C]" /> Copy UPI ID
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Right: Payment Proof Submission Form */}
                  <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-7 border border-[#E8D5B5] shadow-sm">
                    <span className="text-[11px] font-bold uppercase tracking-widest text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/40 px-3 py-1 rounded-full inline-flex items-center gap-1.5 mb-3">
                      <FaUpload className="text-[#C9A45C]" /> Step 2: Submit Payment Proof
                    </span>

                    <h2 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D]">
                      Upload Screenshot & UTR
                    </h2>
                    <p className="text-xs text-[#252126]/70 mt-1 mb-4">
                      After completing the UPI transfer, enter your UTR / Transaction Reference Number and upload your payment screenshot for verification.
                    </p>

                    {/* Mini Reference Box */}
                    <div className="bg-[#FFF8ED]/70 border border-[#E8D5B5] rounded-xl p-3.5 mb-4 space-y-2 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[#252126]/60 block">Booking ID</span>
                          <span className="font-mono font-bold text-[#3B101D] break-all">{bookingRef}</span>
                        </div>
                        <div className="text-left sm:text-right">
                          <span className="text-[#252126]/60 block">
                            {hasCouponApplied ? "Final Advance Payable" : "Payable Amount"}
                          </span>
                          <span className="font-black text-[#641B2E] text-sm">
                            ₹{advanceAmount.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                      {hasCouponApplied && (
                        <div className="pt-2 border-t border-[#E8D5B5]/70 flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-emerald-800">
                          <span>
                            Original Advance: <strong>₹{originalAdvanceAmount.toLocaleString("en-IN")}</strong>
                          </span>
                          <span className="font-bold">
                            {appliedCouponCode}: −₹{couponDiscount.toLocaleString("en-IN")}
                          </span>
                        </div>
                      )}
                    </div>

                    {formError && (
                      <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium flex items-start gap-2">
                        <FaExclamationTriangle className="text-rose-600 shrink-0 mt-0.5" />
                        <span>{formError}</span>
                      </div>
                    )}

                    <form onSubmit={handleSubmitProof} className="space-y-4">
                      <div>
                        <label
                          htmlFor="utr-input"
                          className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5"
                        >
                          UTR / UPI Transaction Reference Number *
                        </label>
                        <input
                          id="utr-input"
                          type="text"
                          value={utrNumber}
                          onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                          placeholder="e.g., 412345678901"
                          maxLength={26}
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8D5B5] bg-[#FFF8ED]/30 focus:bg-white focus:outline-none focus:border-[#641B2E] font-mono text-sm font-semibold text-[#252126] min-h-[44px]"
                        />
                        <p className="text-[11px] text-[#252126]/60 mt-1">
                          12–26 alphanumeric characters (shown as UPI Ref No. / UTR in Paytm, GPay, PhonePe).
                        </p>
                      </div>

                      <div>
                        <label
                          htmlFor="screenshot-input"
                          className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5"
                        >
                          Payment Screenshot (JPG, JPEG, PNG • Max 5 MB) *
                        </label>
                        <label
                          htmlFor="screenshot-input"
                          className="block border-2 border-dashed border-[#C9A45C]/70 hover:border-[#641B2E] rounded-2xl p-4 text-center bg-[#FFF8ED]/40 hover:bg-[#FFF8ED] transition cursor-pointer"
                        >
                          <FaUpload className="text-xl text-[#641B2E] mx-auto mb-1.5" />
                          <span className="text-xs font-bold text-[#3B101D] block">
                            {screenshotFile ? screenshotFile.name : "Click to select payment screenshot"}
                          </span>
                          <span className="text-[11px] text-[#252126]/60 block mt-0.5">
                            {screenshotFile
                              ? `${(screenshotFile.size / (1024 * 1024)).toFixed(2)} MB`
                              : "Accepted formats: JPG, JPEG, PNG (up to 5 MB)"}
                          </span>
                          <input
                            id="screenshot-input"
                            type="file"
                            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                            onChange={handleFileChange}
                            className="hidden"
                          />
                        </label>

                        {screenshotPreview && (
                          <div className="mt-3 p-2 bg-slate-50 rounded-xl border border-slate-200">
                            <img
                              src={screenshotPreview}
                              alt="Selected payment screenshot preview"
                              className="max-h-48 w-auto mx-auto rounded-lg object-contain"
                            />
                          </div>
                        )}
                      </div>

                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-[11px] text-slate-600 flex items-start gap-2">
                        <FaLock className="text-[#C9A45C] shrink-0 mt-0.5" />
                        <span>
                          Your payment status will update to <strong>Verification Pending</strong> after submission and will be marked <strong>Paid</strong> only after admin verification.
                        </span>
                      </div>

                      <button
                        type="submit"
                        disabled={submitting}
                        className="w-full py-3.5 px-5 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] disabled:opacity-60 text-white font-bold text-sm shadow-lg shadow-[#3B101D]/15 transition cursor-pointer min-h-[48px]"
                      >
                        {submitting ? "Submitting Payment Proof..." : "Submit Payment Proof"}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {showReceiptModal && (
        <PaymentReceiptModal
          booking={booking}
          payment={payment}
          onClose={() => setShowReceiptModal(false)}
        />
      )}

      <Footer />
    </div>
  );
};

export default BookingPayment;
