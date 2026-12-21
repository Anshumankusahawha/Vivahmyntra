import React, { useEffect, useState } from "react";
import { useLocation, useNavigate, Link } from "react-router-dom";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import BookingReceiptModal from "../components/BookingReceiptModal";
import PaymentReceiptModal from "../components/PaymentReceiptModal";
import {
  FaCalendarAlt,
  FaUser,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaCreditCard,
  FaFileInvoice,
  FaBan,
  FaArrowRight,
  FaLock,
  FaReceipt,
} from "react-icons/fa";
import { useToast } from "../context/ToastContext";
import API from "../services/api";
import {
  isBookingAdvancePaid,
  canClientSubmitPayment,
  PAYMENT_STATUS_META,
} from "../config/paymentConfig";

const MyBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [selectedPaymentReceipt, setSelectedPaymentReceipt] = useState(null);

  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const token = localStorage.getItem("token");

  // Read status query param (e.g. ?status=Pending)
  const queryParams = new URLSearchParams(location.search);
  const initialStatusFilter = queryParams.get("status") || "All";
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter);

  useEffect(() => {
    const statusFromUrl = new URLSearchParams(location.search).get("status");
    if (statusFromUrl) {
      setStatusFilter(statusFromUrl);
    }
  }, [location.search]);

  useEffect(() => {
    fetchBookings();
  }, [token]);

  const fetchBookings = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/bookings/my-bookings");
      if (res.data.success) {
        setBookings(res.data.bookings || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Could not load bookings", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (id) => {
    if (!window.confirm("Are you sure you want to cancel this booking request?")) return;

    try {
      const res = await API.put(`/bookings/${id}/cancel`, {});

      if (res.data.success) {
        showToast("Booking cancelled successfully", "success");
        fetchBookings();
      }
    } catch (error) {
      showToast(error.response?.data?.message || "Could not cancel booking", "error");
    }
  };

  const handleOpenPaymentPage = (booking) => {
    navigate(`/payment/${booking._id}`);
  };

  // Filter bookings based on active status filter
  const filteredBookings = statusFilter === "All"
    ? bookings
    : bookings.filter((b) => b.status === statusFilter);

  const filterTabs = ["All", "Pending", "Accepted", "Advance Paid", "Completed", "Rejected", "Cancelled"];

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col font-body">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full flex-grow">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 pb-4 border-b border-[#E8D5B5]/60 gap-3 sm:gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D]">
              My Wedding Bookings
            </h1>
            <p className="text-[#252126]/70 text-xs sm:text-sm mt-1">
              Track request status, pay advance online, and download official receipts.
            </p>
          </div>

          <Link
            to="/services"
            className="w-full sm:w-auto flex items-center justify-center gap-2 bg-[#641B2E] hover:bg-[#3B101D] text-white px-5 py-2.5 rounded-xl font-semibold text-xs sm:text-sm transition-subtle shadow-md touch-target"
          >
            Book More Services <FaArrowRight className="text-[#C9A45C]" />
          </Link>
        </div>

        {/* Filter Tab Buttons */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 sm:mb-8 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setStatusFilter(tab);
                navigate(tab === "All" ? "/my-bookings" : `/my-bookings?status=${tab}`);
              }}
              className={`px-4 sm:px-5 py-2 sm:py-2.5 rounded-full font-bold text-xs uppercase tracking-wider transition-subtle shrink-0 cursor-pointer touch-target ${
                statusFilter === tab
                  ? "bg-[#641B2E] text-white shadow-md shadow-[#3B101D]/10"
                  : "bg-white text-[#252126]/70 hover:bg-[#FFF8ED] hover:text-[#641B2E] border border-[#E8D5B5]"
              }`}
            >
              {tab} {tab !== "All" && `(${bookings.filter((b) => b.status === tab).length})`}
            </button>
          ))}
        </div>

        {/* Bookings List */}
        {loading ? (
          <div className="space-y-6">
            {[1, 2].map((n) => (
              <div key={n} className="bg-white rounded-3xl h-64 animate-pulse border border-[#E8D5B5]/60" />
            ))}
          </div>
        ) : filteredBookings.length === 0 ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-6 sm:p-12 text-center max-w-md mx-auto shadow-sm border border-[#E8D5B5]/60 my-6 sm:my-8">
            <FaCalendarAlt className="text-5xl text-[#C9A45C] mx-auto mb-4" />
            <h3 className="text-xl font-bold font-heading text-[#3B101D] mb-2">
              No {statusFilter !== "All" ? statusFilter : ""} Bookings Found
            </h3>
            <p className="text-[#252126]/70 text-sm mb-6 leading-relaxed">
              {statusFilter !== "All"
                ? `You have no bookings currently with status '${statusFilter}'.`
                : "You haven't submitted any booking requests yet. Discover top wedding vendors to get started!"}
            </p>
            <Link
              to="/services"
              className="bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-6 py-3 rounded-xl text-sm transition-subtle inline-block shadow-md"
            >
              Browse Wedding Services
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredBookings.map((booking) => {
              const isAdvancePaid = isBookingAdvancePaid(booking);
              const isVerificationPending = booking.paymentStatus === "Verification Pending";
              const isPaymentRejected = booking.paymentStatus === "Rejected";
              const canSubmitPayment = canClientSubmitPayment(booking);
              const isAccepted = (booking.status === "Accepted" || booking.status === "Confirmed") && !isAdvancePaid;
              const isPending = booking.status === "Pending";
              const isRejected = booking.status === "Rejected";
              const isCancelled = booking.status === "Cancelled";
              const paymentStatusLabel = booking.paymentStatus || (isAdvancePaid ? "Paid" : "Not Initiated");
              const paymentMeta = PAYMENT_STATUS_META[paymentStatusLabel] || {
                label: paymentStatusLabel,
                badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
              };

              const servicePrice = booking.totalAmount || booking.service?.price || 0;
              const advanceAmount = Number(booking.advanceAmount || 1000);
              const couponDiscount = Number(booking.couponDiscount || 0);
              const hasCoupon = Boolean(booking.couponCode && couponDiscount > 0);
              const originalAdvanceAmount = Number(
                booking.originalAdvanceAmount ||
                  (hasCoupon ? advanceAmount + couponDiscount : advanceAmount)
              );
              const couponStatusLabel =
                booking.couponStatus && booking.couponStatus !== "None"
                  ? booking.couponStatus
                  : isAdvancePaid && hasCoupon
                  ? "Redeemed"
                  : isVerificationPending && hasCoupon
                  ? "Verification Pending"
                  : hasCoupon
                  ? "Reserved"
                  : "";
              const remainingAmount =
                booking.remainingAmount !== undefined
                  ? Number(booking.remainingAmount)
                  : Math.max(0, Number(servicePrice) - originalAdvanceAmount);

              return (
                <div
                  key={booking._id}
                  className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm border border-[#E8D5B5]/60 hover:shadow-md transition-subtle"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-6 pb-4 sm:pb-6 border-b border-[#E8D5B5]/40">
                    <div className="flex flex-col sm:flex-row items-start gap-3.5 sm:gap-4">
                      <img
                        src={
                          booking.service?.image ||
                          "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80"
                        }
                        alt={booking.service?.title}
                        className="w-full sm:w-28 h-40 sm:h-28 object-cover rounded-xl sm:rounded-2xl shrink-0 shadow-sm border border-[#E8D5B5]/60"
                        loading="lazy"
                      />

                      <div className="min-w-0">
                        <span className="text-[10px] sm:text-xs font-bold text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/30 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full uppercase tracking-wider inline-block">
                          {booking.service?.city || "Local"}
                        </span>
                        <h3 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D] mt-1.5 sm:mt-2">
                          {booking.service?.title || "Wedding Service"}
                        </h3>
                        <p className="text-xs sm:text-sm text-[#252126]/70 mt-1 flex items-center gap-1.5 flex-wrap">
                          <FaUser className="text-[#C9A45C] shrink-0" /> Vendor: <strong>{booking.vendor?.name || "Verified Vendor"}</strong> {booking.vendor?.phone ? `(${booking.vendor.phone})` : ""}
                        </p>
                        <p className="text-xs sm:text-sm text-[#252126]/80 mt-1 flex items-center gap-1.5 font-medium">
                          <FaCalendarAlt className="text-[#641B2E] shrink-0" /> Event Date:{" "}
                          <strong className="text-[#3B101D] font-bold">
                            {new Date(booking.eventDate).toLocaleDateString("en-IN", {
                              weekday: "short",
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </strong>
                        </p>
                      </div>
                    </div>

                    <div className="text-left lg:text-right flex flex-col justify-between pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E8D5B5]/30">
                      <div>
                        <span className="text-[10.5px] sm:text-xs text-[#252126]/60 block font-medium">Service Total Price</span>
                        <span className="text-xl sm:text-2xl font-bold font-heading text-[#641B2E]">
                          ₹{Number(servicePrice).toLocaleString("en-IN")}
                        </span>
                      </div>

                      <div className="mt-2.5 sm:mt-3 flex items-center lg:justify-end gap-1.5 sm:gap-2 flex-wrap">
                        <span className={`px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold flex items-center gap-1 ${
                          isAdvancePaid
                            ? "bg-emerald-100 text-emerald-800"
                            : isAccepted
                            ? "bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]"
                            : isPending
                            ? "bg-amber-100 text-amber-800"
                            : isRejected
                            ? "bg-rose-100 text-rose-800"
                            : "bg-gray-100 text-gray-700"
                        }`}>
                          {isAdvancePaid && <FaCheckCircle className="text-emerald-600" />}
                          {isAccepted && <FaCheckCircle className="text-[#641B2E]" />}
                          {isPending && <FaClock className="text-amber-600" />}
                          {isRejected && <FaTimesCircle className="text-rose-600" />}
                          {isCancelled && <FaBan />}
                          {booking.status}
                        </span>

                        <span className={`px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold border ${paymentMeta.badgeClass}`}>
                          Payment: {paymentMeta.label}
                        </span>

                        <span className={`px-2.5 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-bold ${
                          isAdvancePaid
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : isAccepted
                            ? "bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40"
                            : isPending
                            ? "bg-amber-50 text-amber-700 border border-amber-200"
                            : "bg-gray-100 text-gray-600"
                        }`}>
                          {isAdvancePaid
                            ? "Date Locked & Confirmed"
                            : isAccepted
                            ? "Accepted — Pay Advance to Lock Date"
                            : isPending
                            ? "Waiting for Vendor Response"
                            : isRejected
                            ? "Declined by Vendor"
                            : "Cancelled"}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Selected Options & Price Breakdown Box */}
                  <div className="my-3.5 sm:my-4 p-3.5 sm:p-4 rounded-2xl bg-[#FFF8ED]/40 border border-[#E8D5B5]/60 space-y-2.5 sm:space-y-3 text-xs">
                    <div className="flex flex-wrap justify-between items-center pb-2 border-b border-[#E8D5B5]/60 gap-2">
                      <div>
                        <span className="text-[#252126]/60 font-bold uppercase tracking-wider block text-[10px]">Base Service Price</span>
                        <span className="font-bold text-[#252126] text-xs sm:text-sm">₹{Number(booking.basePrice || booking.service?.price || 0).toLocaleString("en-IN")}</span>
                      </div>

                      <div>
                        <span className="text-[#252126]/60 font-bold uppercase tracking-wider block text-[10px]">Total Booking Amount</span>
                        <span className="font-bold text-[#641B2E] text-sm sm:text-base">₹{Number(servicePrice).toLocaleString("en-IN")}</span>
                      </div>
                    </div>

                    {booking.selectedOptions && booking.selectedOptions.length > 0 ? (
                      <div>
                        <span className="text-[#641B2E] font-bold uppercase tracking-wider text-[10px] block mb-1.5">
                          Selected Add-on Options ({booking.selectedOptions.length})
                        </span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {booking.selectedOptions.map((opt, idx) => (
                            <div key={idx} className="bg-white p-2 rounded-xl border border-[#E8D5B5]/60 flex items-center justify-between gap-2 font-medium">
                              <span className="text-[#252126] font-semibold flex items-center gap-1.5 min-w-0 truncate">
                                <FaCheckCircle className="text-emerald-600 text-xs shrink-0" /> {opt.name}
                              </span>
                              <span className="text-[#641B2E] font-bold shrink-0">+₹{Number(opt.price).toLocaleString("en-IN")}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <p className="text-[#252126]/50 italic text-[11px]">No add-on options selected for this booking.</p>
                    )}

                    {(isPending || isAccepted || isAdvancePaid) && (
                      <div className="pt-2 border-t border-[#E8D5B5]/60 space-y-2 text-xs">
                        {hasCoupon && (
                          <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-900">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-mono font-bold bg-white border border-emerald-300 px-2 py-0.5 rounded-full text-emerald-800">
                                {booking.couponCode}
                              </span>
                              <span>
                                Original Advance: <strong>₹{originalAdvanceAmount.toLocaleString("en-IN")}</strong>
                              </span>
                              <span className="font-bold text-emerald-700">
                                Discount: −₹{couponDiscount.toLocaleString("en-IN")}
                              </span>
                              <span>
                                Final Advance: <strong>₹{advanceAmount.toLocaleString("en-IN")}</strong>
                              </span>
                            </div>
                            <span className="font-bold uppercase tracking-wider text-[10px] px-2 py-0.5 rounded-full bg-white border border-emerald-300 text-emerald-800">
                              Coupon: {couponStatusLabel}
                            </span>
                          </div>
                        )}
                        <div className="flex flex-wrap justify-between items-center gap-2 sm:gap-3">
                          <div>
                            <span className="text-[#252126]/60 block text-[11px]">
                              {isAdvancePaid ? "Advance Paid (Online):" : isAccepted ? "Advance Payable Now (Online):" : "Advance (After Acceptance):"}
                            </span>
                            <span className="font-bold text-emerald-800 text-xs sm:text-sm">
                              ₹{Number(advanceAmount).toLocaleString("en-IN")}
                              {hasCoupon && (
                                <span className="ml-1.5 text-[11px] text-slate-400 line-through font-normal">
                                  ₹{originalAdvanceAmount.toLocaleString("en-IN")}
                                </span>
                              )}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#252126]/60 block text-[11px]">Remaining Balance (Pay at Event):</span>
                            <span className="font-bold text-amber-800 text-xs sm:text-sm">₹{Number(remainingAmount).toLocaleString("en-IN")}</span>
                          </div>
                          {isAdvancePaid && booking.paymentId && (
                            <div className="max-w-full truncate">
                              <span className="text-[#252126]/60 block text-[11px]">Transaction ID:</span>
                              <span className="font-mono font-bold text-[#641B2E] text-[11px] truncate block">{booking.paymentId}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions Footer */}
                  <div className="pt-3 sm:pt-4 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
                    {/* Receipts Buttons section */}
                    <div>
                      {isAdvancePaid ? (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3">
                          <button
                            onClick={() => setSelectedReceipt(booking)}
                            className="w-full sm:w-auto px-4 py-2.5 bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 text-[#641B2E] border border-[#C9A45C]/50 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-subtle cursor-pointer touch-target"
                          >
                            <FaFileInvoice className="text-[#C9A45C]" /> Booking Receipt
                          </button>
                          <button
                            onClick={() => setSelectedPaymentReceipt(booking)}
                            className="w-full sm:w-auto px-4 py-2.5 bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 text-[#3B101D] border border-[#C9A45C]/50 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-subtle cursor-pointer touch-target"
                          >
                            <FaReceipt className="text-[#C9A45C]" /> Payment Receipt
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 text-xs text-[#252126]/50 font-medium">
                          <FaLock className="text-[#C9A45C] text-sm shrink-0" />
                          <span>Receipt locked. Complete advance payment to unlock.</span>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3">
                      {isPending && (
                        <button
                          onClick={() => handleCancelBooking(booking._id)}
                          className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-700 border border-rose-200 hover:bg-rose-50 transition-subtle cursor-pointer touch-target flex items-center justify-center"
                        >
                          Cancel Booking
                        </button>
                      )}

                      {canSubmitPayment && (
                        <button
                          onClick={() => handleOpenPaymentPage(booking)}
                          className="w-full sm:w-auto px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-[#641B2E] hover:bg-[#3B101D] shadow-md transition-subtle flex items-center justify-center gap-1.5 cursor-pointer touch-target"
                        >
                          <FaCreditCard className="text-[#C9A45C]" />{" "}
                          {isPaymentRejected
                            ? "Resubmit Payment Proof"
                            : booking.paymentRejectionReason
                            ? "Upload New Screenshot"
                            : `Pay Advance ₹${Number(advanceAmount).toLocaleString("en-IN")}`}
                        </button>
                      )}

                      {isVerificationPending && !isAdvancePaid && (
                        <button
                          onClick={() => handleOpenPaymentPage(booking)}
                          className="w-full sm:w-auto px-5 py-2.5 rounded-xl text-xs font-bold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 transition-subtle flex items-center justify-center gap-1.5 cursor-pointer touch-target"
                        >
                          <FaClock className="text-amber-600" /> Verification Pending • View Status
                        </button>
                      )}

                      {isAdvancePaid && (
                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <span className="text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3.5 py-2 rounded-xl flex items-center justify-center gap-1.5">
                            <FaCheckCircle className="text-emerald-600" /> Advance Paid
                          </span>

                          {booking.service?._id && (
                            <Link
                              to={`/service/${booking.service._id}`}
                              className="px-4 py-2 bg-[#C9A45C] hover:bg-[#B8924B] text-white rounded-xl text-xs font-bold transition-subtle shadow-sm touch-target flex items-center justify-center"
                            >
                              ⭐ Leave Review
                            </Link>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Printable Booking Receipt Modal */}
      {selectedReceipt && (
        <BookingReceiptModal
          booking={selectedReceipt}
          onClose={() => setSelectedReceipt(null)}
        />
      )}

      {/* Printable Payment Receipt Modal */}
      {selectedPaymentReceipt && (
        <PaymentReceiptModal
          booking={selectedPaymentReceipt}
          onClose={() => setSelectedPaymentReceipt(null)}
        />
      )}

      <Footer />
    </div>
  );
};

export default MyBookings;
