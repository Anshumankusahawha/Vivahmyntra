import React, { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../../components/Admin/AdminLayout";
import ProtectedScreenshot from "../../components/ProtectedScreenshot";
import PaymentReceiptModal from "../../components/PaymentReceiptModal";
import API from "../../services/api";
import { PAYMENT_STATUS_META } from "../../config/paymentConfig";
import { useToast } from "../../context/ToastContext";
import {
  FaCheckCircle,
  FaClock,
  FaEye,
  FaFileInvoice,
  FaHistory,
  FaImage,
  FaRedo,
  FaSearch,
  FaShieldAlt,
  FaTimes,
  FaTimesCircle,
} from "react-icons/fa";

const STATUS_TABS = [
  "All",
  "Verification Pending",
  "Paid",
  "Rejected",
  "Awaiting Payment",
  "Refund Pending",
  "Refunded",
];

const ManagePayments = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "All";

  const [payments, setPayments] = useState([]);
  const [stats, setStats] = useState({
    totalTransactions: 0,
    verificationPending: 0,
    totalPaid: 0,
    rejectedCount: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState(initialStatus);
  const [searchQuery, setSearchQuery] = useState("");

  // Modals
  const [screenshotModalPayment, setScreenshotModalPayment] = useState(null);
  const [bookingModalPayment, setBookingModalPayment] = useState(null);
  const [approveModalPayment, setApproveModalPayment] = useState(null);
  const [rejectModalPayment, setRejectModalPayment] = useState(null);
  const [resubmitModalPayment, setResubmitModalPayment] = useState(null);
  const [receiptModalPayment, setReceiptModalPayment] = useState(null);

  // Action Inputs
  const [approveConfirmed, setApproveConfirmed] = useState(false);
  const [adminNote, setAdminNote] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [resubmitMessage, setResubmitMessage] = useState(
    "Screenshot is unclear or UTR is not visible. Please upload a clearer UPI payment screenshot."
  );
  const [actionLoading, setActionLoading] = useState(false);

  const { showToast } = useToast();

  const fetchPayments = useCallback(async (overrideSearch = searchQuery) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "All") params.append("status", statusFilter);
      if (overrideSearch.trim()) params.append("search", overrideSearch.trim());

      const res = await API.get(`/admin/payments?${params.toString()}`);
      if (res.data.success) {
        setPayments(res.data.payments || []);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to fetch payments", "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, showToast]);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const params = new URLSearchParams();
        if (statusFilter && statusFilter !== "All") params.append("status", statusFilter);
        const res = await API.get(`/admin/payments?${params.toString()}`);
        if (active && res.data.success) {
          setPayments(res.data.payments || []);
          if (res.data.stats) setStats(res.data.stats);
        }
      } catch (error) {
        console.error(error);
        if (active) showToast("Failed to fetch payments", "error");
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => {
      active = false;
    };
  }, [statusFilter, showToast]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchPayments();
  };

  const handleStatusTabChange = (tab) => {
    setStatusFilter(tab);
    if (tab === "All") {
      setSearchParams({});
    } else {
      setSearchParams({ status: tab });
    }
  };

  const handleApproveSubmit = async () => {
    if (!approveModalPayment || !approveConfirmed) return;
    try {
      setActionLoading(true);
      const res = await API.put(`/admin/payments/${approveModalPayment._id}/approve`, {
        adminNote,
      });
      if (res.data.success) {
        showToast("Payment approved and marked as Paid. Receipt generated.", "success");
        setApproveModalPayment(null);
        setApproveConfirmed(false);
        setAdminNote("");
        fetchPayments();
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to approve payment", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalPayment) return;
    if (!rejectionReason.trim() || rejectionReason.trim().length < 3) {
      showToast("Please enter a valid rejection reason (at least 3 characters).", "error");
      return;
    }
    try {
      setActionLoading(true);
      const res = await API.put(`/admin/payments/${rejectModalPayment._id}/reject`, {
        reason: rejectionReason.trim(),
      });
      if (res.data.success) {
        showToast("Payment rejected. Client notified to submit new proof.", "success");
        setRejectModalPayment(null);
        setRejectionReason("");
        fetchPayments();
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to reject payment", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestNewScreenshotSubmit = async (e) => {
    e.preventDefault();
    if (!resubmitModalPayment) return;
    try {
      setActionLoading(true);
      const res = await API.put(`/admin/payments/${resubmitModalPayment._id}/request-screenshot`, {
        reason: resubmitMessage.trim(),
      });
      if (res.data.success) {
        showToast("Client notified to upload a new payment screenshot.", "success");
        setResubmitModalPayment(null);
        fetchPayments();
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to request new screenshot", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const getBadgeClass = (status) => {
    if (PAYMENT_STATUS_META[status]) return PAYMENT_STATUS_META[status].badgeClass;
    if (status === "Advance Paid") return "bg-emerald-50 text-emerald-700 border-emerald-200";
    return "bg-slate-100 text-slate-700 border-slate-200";
  };

  return (
    <AdminLayout
      title="Manual UPI Payment Verification"
      subtitle="Verify UTR numbers and payment screenshots against your receiving UPI account before approving"
    >
      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Submissions</p>
          <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalTransactions}</p>
        </div>
        <div className="bg-amber-50/70 p-4 sm:p-5 rounded-2xl border border-amber-200 shadow-xs">
          <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Verification Pending</p>
          <p className="text-2xl font-black text-amber-700 mt-1">{stats.verificationPending || 0}</p>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Approved (Paid)</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{stats.totalPaid || 0}</p>
        </div>
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Rejected</p>
          <p className="text-2xl font-black text-rose-600 mt-1">{stats.rejectedCount || 0}</p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Verified Volume</p>
          <p className="text-2xl font-black text-[#641B2E] mt-1">
            ₹{Number(stats.totalRevenue || 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Status Filter Tabs & Search */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 mb-6 shadow-xs space-y-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab}
              onClick={() => handleStatusTabChange(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                statusFilter === tab
                  ? "bg-[#641B2E] text-white shadow-sm"
                  : "bg-slate-50 text-slate-600 hover:bg-[#FFF8ED] hover:text-[#641B2E] border border-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-96">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Booking ID, UTR, customer, vendor, service..."
              className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition min-h-[40px]"
            />
          </div>
          <div className="flex items-center gap-2 justify-between sm:justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#641B2E] text-white text-xs font-bold hover:bg-[#3B101D] transition cursor-pointer min-h-[40px]"
            >
              Search
            </button>
            <span className="text-xs font-bold text-slate-500">
              Showing {payments.length} records
            </span>
          </div>
        </form>
      </div>

      {/* Records List (Mobile Cards + Desktop Table) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading payment verification queue...</div>
        ) : payments.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No payment verification records found for the selected filter.
          </div>
        ) : (
          <>
            {/* Mobile Cards (< lg) */}
            <div className="block lg:hidden p-3.5 space-y-4">
              {payments.map((pay) => {
                const bookingId = pay.booking?._id || pay.booking || "";
                const bookingRef = bookingId ? `#VIV-${String(bookingId).slice(0, 8).toUpperCase()}` : "N/A";
                const canVerify = pay.status === "Verification Pending";
                const isPaid = pay.status === "Paid" || pay.status === "Advance Paid";

                return (
                  <div
                    key={pay._id}
                    className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono font-black text-[#641B2E] block">{bookingRef}</span>
                        <span className="font-mono font-bold text-slate-800 block mt-0.5">
                          UTR: {pay.utrNumber || pay.transactionId || "N/A"}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full border shrink-0 ${getBadgeClass(
                          pay.status
                        )}`}
                      >
                        {pay.status}
                      </span>
                    </div>

                    <div className="bg-white p-3 rounded-xl border border-slate-100 space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Customer:</span>
                        <span className="font-semibold text-slate-800 text-right">
                          {pay.customer?.name || pay.booking?.customerName || "Client"} (
                          {pay.customer?.phone || pay.booking?.customerPhone || "N/A"})
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Vendor:</span>
                        <span className="font-semibold text-slate-800 text-right">
                          {pay.vendor?.businessName || pay.vendor?.name || "Vendor"}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Service:</span>
                        <span className="font-semibold text-slate-800 text-right truncate max-w-[180px]">
                          {pay.service?.title || "Wedding Service"}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Advance Payable:</span>
                        <span className="font-black text-[#641B2E]">
                          ₹{Number(pay.advanceAmount || pay.amount || 0).toLocaleString("en-IN")}
                        </span>
                      </div>
                      {pay.couponCode && Number(pay.couponDiscount || 0) > 0 && (
                        <div className="flex justify-between gap-2 text-[11px] text-emerald-700">
                          <span className="font-semibold">Coupon ({pay.couponCode}):</span>
                          <span className="font-bold">
                            Orig ₹{Number(pay.originalAdvanceAmount || Number(pay.advanceAmount || 0) + Number(pay.couponDiscount || 0)).toLocaleString("en-IN")} • −₹{Number(pay.couponDiscount).toLocaleString("en-IN")} ({pay.couponStatus || "Applied"})
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-400">Submitted:</span>
                        <span className="text-slate-600">
                          {new Date(pay.submittedAt || pay.createdAt).toLocaleString("en-IN")}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 pt-1">
                      {pay.hasScreenshot && (
                        <button
                          onClick={() => setScreenshotModalPayment(pay)}
                          className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <FaImage className="text-[#641B2E]" /> View Screenshot
                        </button>
                      )}
                      <button
                        onClick={() => setBookingModalPayment(pay)}
                        className="flex-1 px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FaEye className="text-[#C9A45C]" /> View Booking
                      </button>
                    </div>

                    {canVerify && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => {
                            setApproveConfirmed(false);
                            setAdminNote("");
                            setApproveModalPayment(pay);
                          }}
                          className="flex-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => {
                            setRejectionReason("");
                            setRejectModalPayment(pay);
                          }}
                          className="flex-1 px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                        >
                          Reject
                        </button>
                        <button
                          onClick={() => setResubmitModalPayment(pay)}
                          className="w-full px-3 py-2 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 font-bold cursor-pointer"
                        >
                          Request New Screenshot
                        </button>
                      </div>
                    )}

                    {isPaid && (
                      <button
                        onClick={() => setReceiptModalPayment(pay)}
                        className="w-full px-3 py-2 rounded-xl bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C] font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <FaFileInvoice /> View Receipt
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= lg) */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FFF8ED]/70 border-b border-slate-200 text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Booking & UTR</th>
                    <th className="py-3.5 px-4">Customer Details</th>
                    <th className="py-3.5 px-4">Vendor & Service</th>
                    <th className="py-3.5 px-4">Payable Amount</th>
                    <th className="py-3.5 px-4">Submitted At</th>
                    <th className="py-3.5 px-4 text-center">Status</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((pay) => {
                    const bookingId = pay.booking?._id || pay.booking || "";
                    const bookingRef = bookingId
                      ? `#VIV-${String(bookingId).slice(0, 8).toUpperCase()}`
                      : "N/A";
                    const canVerify = pay.status === "Verification Pending";
                    const isPaid = pay.status === "Paid" || pay.status === "Advance Paid";

                    return (
                      <tr key={pay._id} className="hover:bg-[#FFF8ED]/30 transition">
                        <td className="py-3.5 px-4">
                          <span className="font-mono font-bold text-[#641B2E] block">{bookingRef}</span>
                          <span className="font-mono font-bold text-slate-900 block mt-0.5">
                            UTR: {pay.utrNumber || pay.transactionId || "N/A"}
                          </span>
                          {pay.receiptNumber && (
                            <span className="font-mono text-[10px] text-emerald-700 block">
                              {pay.receiptNumber}
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-bold text-slate-900">
                            {pay.customer?.name || pay.booking?.customerName || "Client"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {pay.customer?.phone || pay.booking?.customerPhone || "N/A"}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate max-w-[180px]">
                            {pay.customer?.email || pay.booking?.customerEmail || ""}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <p className="font-semibold text-slate-800">
                            {pay.vendor?.businessName || pay.vendor?.name || "Vendor"}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate max-w-[190px]">
                            {pay.service?.title || "Wedding Service"}
                          </p>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-black text-[#641B2E] text-sm block">
                            ₹{Number(pay.advanceAmount || pay.amount || 0).toLocaleString("en-IN")}
                          </span>
                          <span className="text-[10px] text-slate-400 block">
                            of ₹{Number(pay.totalAmount || pay.booking?.totalAmount || 0).toLocaleString("en-IN")}
                          </span>
                          {pay.couponCode && Number(pay.couponDiscount || 0) > 0 && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-[10px] font-bold text-emerald-800">
                              {pay.couponCode} (−₹{Number(pay.couponDiscount).toLocaleString("en-IN")})
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          {new Date(pay.submittedAt || pay.createdAt).toLocaleString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full inline-flex items-center gap-1 border ${getBadgeClass(
                              pay.status
                            )}`}
                          >
                            {isPaid ? (
                              <FaCheckCircle />
                            ) : pay.status === "Verification Pending" ? (
                              <FaClock />
                            ) : (
                              <FaTimesCircle />
                            )}
                            {pay.status}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                            {pay.hasScreenshot && (
                              <button
                                onClick={() => setScreenshotModalPayment(pay)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                                title="View Screenshot"
                              >
                                <FaImage className="text-[#641B2E]" /> Screenshot
                              </button>
                            )}
                            <button
                              onClick={() => setBookingModalPayment(pay)}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                              title="View Booking & Audit Trail"
                            >
                              <FaEye className="text-[#C9A45C]" /> Booking
                            </button>

                            {canVerify && (
                              <>
                                <button
                                  onClick={() => {
                                    setApproveConfirmed(false);
                                    setAdminNote("");
                                    setApproveModalPayment(pay);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold cursor-pointer"
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => {
                                    setRejectionReason("");
                                    setRejectModalPayment(pay);
                                  }}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
                                >
                                  Reject
                                </button>
                                <button
                                  onClick={() => setResubmitModalPayment(pay)}
                                  className="px-2.5 py-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-bold inline-flex items-center gap-1 cursor-pointer"
                                  title="Request New Screenshot"
                                >
                                  <FaRedo className="text-[10px]" /> Re-upload
                                </button>
                              </>
                            )}

                            {isPaid && (
                              <button
                                onClick={() => setReceiptModalPayment(pay)}
                                className="px-2.5 py-1.5 rounded-lg bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 text-[#641B2E] border border-[#C9A45C] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <FaFileInvoice /> Receipt
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 1. View Screenshot Modal */}
      {screenshotModalPayment && (
        <div className="fixed inset-0 z-[60] bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-[#E8D5B5] space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold font-heading text-[#3B101D]">
                  Submitted Payment Screenshot
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  UTR: {screenshotModalPayment.utrNumber} • Amount: ₹
                  {Number(screenshotModalPayment.advanceAmount || 0).toLocaleString("en-IN")}
                </p>
              </div>
              <button
                onClick={() => setScreenshotModalPayment(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <FaTimes />
              </button>
            </div>

            <div className="bg-slate-50 rounded-2xl border border-slate-200 p-3 flex items-center justify-center max-h-[65vh] overflow-auto">
              <ProtectedScreenshot
                screenshotUrl={screenshotModalPayment.screenshotUrl}
                alt="Client UPI Payment Screenshot"
                className="max-h-[60vh] w-auto object-contain rounded-xl"
              />
            </div>

            {screenshotModalPayment.status === "Verification Pending" && (
              <div className="flex flex-wrap gap-2 justify-end pt-2 border-t border-slate-100">
                <button
                  onClick={() => {
                    const target = screenshotModalPayment;
                    setScreenshotModalPayment(null);
                    setResubmitModalPayment(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold cursor-pointer"
                >
                  Request New Screenshot
                </button>
                <button
                  onClick={() => {
                    const target = screenshotModalPayment;
                    setScreenshotModalPayment(null);
                    setRejectionReason("");
                    setRejectModalPayment(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Reject Payment
                </button>
                <button
                  onClick={() => {
                    const target = screenshotModalPayment;
                    setScreenshotModalPayment(null);
                    setApproveConfirmed(false);
                    setAdminNote("");
                    setApproveModalPayment(target);
                  }}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                >
                  Approve Payment
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. View Booking & Audit Trail Modal */}
      {bookingModalPayment && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-[#E8D5B5] space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="min-w-0">
                <h3 className="text-base sm:text-lg font-bold font-heading text-[#3B101D]">
                  Booking & Payment Audit Details
                </h3>
                <p className="text-xs text-slate-500 font-mono break-all">
                  Booking ID: {bookingModalPayment.booking?._id || "N/A"}
                </p>
              </div>
              <button
                onClick={() => setBookingModalPayment(null)}
                className="p-2 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <FaTimes />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-[#FFF8ED]/70 p-3.5 rounded-xl border border-[#E8D5B5]">
                <span className="font-bold text-[#641B2E] uppercase text-[10px] block mb-1">
                  Customer Details
                </span>
                <p className="font-bold text-slate-900">
                  {bookingModalPayment.customer?.name || bookingModalPayment.booking?.customerName}
                </p>
                <p className="text-slate-600">
                  {bookingModalPayment.customer?.phone || bookingModalPayment.booking?.customerPhone}
                </p>
                <p className="text-slate-500">
                  {bookingModalPayment.customer?.email || bookingModalPayment.booking?.customerEmail}
                </p>
              </div>

              <div className="bg-[#FFF8ED]/70 p-3.5 rounded-xl border border-[#E8D5B5]">
                <span className="font-bold text-[#641B2E] uppercase text-[10px] block mb-1">
                  Vendor & Service
                </span>
                <p className="font-bold text-slate-900">
                  {bookingModalPayment.vendor?.businessName || bookingModalPayment.vendor?.name}
                </p>
                <p className="text-slate-600">{bookingModalPayment.service?.title}</p>
                <p className="text-slate-500">
                  Event:{" "}
                  {bookingModalPayment.booking?.eventDate
                    ? new Date(bookingModalPayment.booking.eventDate).toLocaleDateString("en-IN")
                    : "N/A"}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-3.5 sm:p-4 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-slate-400 block">Total Booking</span>
                <span className="font-bold text-slate-900">
                  ₹{Number(bookingModalPayment.totalAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Advance Payable</span>
                <span className="font-black text-[#641B2E]">
                  ₹{Number(bookingModalPayment.advanceAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block">Remaining</span>
                <span className="font-bold text-amber-800">
                  ₹{Number(bookingModalPayment.remainingAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            {bookingModalPayment.rejectionReason && (
              <div className="bg-rose-50 border border-rose-200 p-3 rounded-xl text-xs text-rose-800">
                <strong>Rejection / Resubmission Note:</strong> {bookingModalPayment.rejectionReason}
              </div>
            )}

            {/* Audit Trail */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2 flex items-center gap-1.5">
                <FaHistory className="text-[#C9A45C]" /> Audit Trail
              </h4>
              {bookingModalPayment.auditLogs && bookingModalPayment.auditLogs.length > 0 ? (
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {bookingModalPayment.auditLogs.map((log, i) => (
                    <div
                      key={i}
                      className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[11px] flex flex-col gap-0.5"
                    >
                      <div className="flex flex-wrap justify-between gap-1 font-bold text-slate-800">
                        <span>{log.action}</span>
                        <span className="text-slate-400 font-normal">
                          {new Date(log.timestamp).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <span className="text-slate-600">
                        By: {log.performedByName || log.performedByRole} ({log.previousStatus || "—"} →{" "}
                        {log.newStatus})
                      </span>
                      {(log.reason || log.note) && (
                        <span className="text-slate-500 italic">{log.reason || log.note}</span>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400">No audit entries recorded yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. Approve Payment Modal */}
      {approveModalPayment && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-[#E8D5B5] space-y-4 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-heading text-[#3B101D] flex items-center gap-2">
                <FaShieldAlt className="text-emerald-600" /> Approve Manual UPI Payment
              </h3>
              <button
                onClick={() => setApproveModalPayment(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <FaTimes />
              </button>
            </div>

            <div className="bg-[#FFF8ED] border border-[#E8D5B5] rounded-2xl p-4 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Customer:</span>
                <span className="font-bold text-slate-900">
                  {approveModalPayment.customer?.name || approveModalPayment.booking?.customerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">UTR Number:</span>
                <span className="font-mono font-bold text-[#641B2E]">{approveModalPayment.utrNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Advance Amount:</span>
                <span className="font-black text-emerald-700 text-sm">
                  ₹{Number(approveModalPayment.advanceAmount || 0).toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <label className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 cursor-pointer">
              <input
                type="checkbox"
                checked={approveConfirmed}
                onChange={(e) => setApproveConfirmed(e.target.checked)}
                className="mt-0.5 accent-[#641B2E]"
              />
              <span>
                I confirm that I have manually verified the actual credit of{" "}
                <strong>₹{Number(approveModalPayment.advanceAmount || 0).toLocaleString("en-IN")}</strong>{" "}
                with UTR <strong>{approveModalPayment.utrNumber}</strong> in the receiving bank / Paytm UPI account.
              </span>
            </label>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Verification Note (Optional)
              </label>
              <input
                type="text"
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="e.g., Verified in Paytm Business / HDFC statement"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#641B2E]"
              />
            </div>

            <div className="flex gap-2 justify-end pt-2">
              <button
                onClick={() => setApproveModalPayment(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleApproveSubmit}
                disabled={!approveConfirmed || actionLoading}
                className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {actionLoading ? "Approving..." : "Confirm & Mark Paid"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Reject Payment Modal */}
      {rejectModalPayment && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleRejectSubmit}
            className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-rose-200 space-y-4 my-auto max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-heading text-rose-800">Reject Payment Proof</h3>
              <button
                type="button"
                onClick={() => setRejectModalPayment(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <FaTimes />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              UTR: <strong className="font-mono">{rejectModalPayment.utrNumber}</strong>. Enter the reason for rejection. The client will be notified and allowed to submit new proof.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Rejection Reason *
              </label>
              <textarea
                rows={3}
                required
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="e.g., UTR not found in bank statement, or paid amount does not match advance amount."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-rose-500"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setRejectModalPayment(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {actionLoading ? "Rejecting..." : "Reject Payment"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 5. Request New Screenshot Modal */}
      {resubmitModalPayment && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <form
            onSubmit={handleRequestNewScreenshotSubmit}
            className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl border border-amber-200 space-y-4 my-auto max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold font-heading text-[#3B101D]">
                Request New Screenshot
              </h3>
              <button
                type="button"
                onClick={() => setResubmitModalPayment(null)}
                className="p-1.5 rounded-full hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <FaTimes />
              </button>
            </div>

            <p className="text-xs text-slate-600">
              Ask the client to upload a clearer screenshot for UTR{" "}
              <strong className="font-mono">{resubmitModalPayment.utrNumber}</strong>.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Message to Client
              </label>
              <textarea
                rows={3}
                value={resubmitMessage}
                onChange={(e) => setResubmitMessage(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-[#641B2E]"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => setResubmitModalPayment(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoading}
                className="px-5 py-2.5 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {actionLoading ? "Sending..." : "Send Request"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. Receipt Modal */}
      {receiptModalPayment && (
        <PaymentReceiptModal
          booking={{
            ...receiptModalPayment.booking,
            service: receiptModalPayment.service,
            vendor: receiptModalPayment.vendor,
            customerName:
              receiptModalPayment.booking?.customerName || receiptModalPayment.customer?.name,
            customerEmail:
              receiptModalPayment.booking?.customerEmail || receiptModalPayment.customer?.email,
          }}
          payment={receiptModalPayment}
          onClose={() => setReceiptModalPayment(null)}
        />
      )}
    </AdminLayout>
  );
};

export default ManagePayments;
