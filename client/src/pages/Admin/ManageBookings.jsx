import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { useSearchParams } from "react-router-dom";
import AdminLayout from "../../components/Admin/AdminLayout";
import {
  FaCalendarCheck,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaUser,
  FaStore,
  FaPhone,
  FaSearch,
  FaEye,
  FaDownload,
  FaPrint,
  FaCopy,
  FaCheck,
  FaCreditCard,
  FaTimes,
  FaWhatsapp,
  FaRedo,
  FaExclamationTriangle,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { useToast } from "../../context/ToastContext";
import { generateBookingPDF } from "../../utils/generateBookingPDF";

const ManageBookings = () => {
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({
    totalBookings: 0,
    pendingResponse: 0,
    acceptedByVendor: 0,
    rejectedByVendor: 0,
    advancePaid: 0,
    unpaid: 0,
    onlineBookings: 0,
    offlineBookings: 0,
  });
  const [loading, setLoading] = useState(true);

  // Filters & Search
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilter = searchParams.get("filter") || "all";
  const [statusFilter, setStatusFilter] = useState(initialFilter); // "all", "Pending", "Accepted", "Rejected", "Advance Paid"
  const [typeFilter, setTypeFilter] = useState("all"); // "all", "Online", "Offline"
  const [paymentFilter, setPaymentFilter] = useState("all"); // "all", "Advance Paid", "Unpaid", "Paid"
  const [eventDateFilter, setEventDateFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");

  // Detailed View Modal
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const [copiedBookingId, setCopiedBookingId] = useState(false);
  const [retryLoading, setRetryLoading] = useState(false);

  const { showToast } = useToast();
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchBookings();
  }, [token, statusFilter, typeFilter, paymentFilter, eventDateFilter]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (typeFilter !== "all") params.append("type", typeFilter);
      if (paymentFilter !== "all") params.append("paymentStatus", paymentFilter);
      if (eventDateFilter) params.append("date", eventDateFilter);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());

      const res = await API.get(`/admin/bookings?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        setBookings(res.data.bookings || []);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (error) {
      console.error("Fetch admin bookings error:", error);
      showToast("Failed to fetch platform bookings", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchBookings();
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setTypeFilter("all");
    setPaymentFilter("all");
    setEventDateFilter("");
    setSearchQuery("");
    setSearchParams({});
  };

  const hasActiveFilters =
    statusFilter !== "all" ||
    typeFilter !== "all" ||
    paymentFilter !== "all" ||
    eventDateFilter !== "" ||
    searchQuery.trim() !== "";

  // Helper: Waiting duration calculation
  const getWaitingDurationText = (createdAt) => {
    if (!createdAt) return "N/A";
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    if (diffHours < 1) return "Just now (<1h)";
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago (${diffHours}h)`;
  };

  const handleCopyVendorPhone = (phone) => {
    if (!phone) return;
    navigator.clipboard.writeText(phone);
    setCopiedPhone(true);
    showToast("Vendor phone copied to clipboard", "success");
    setTimeout(() => setCopiedPhone(false), 2000);
  };

  const handleCopyBookingId = (id) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopiedBookingId(true);
    showToast("Booking ID copied", "success");
    setTimeout(() => setCopiedBookingId(false), 2000);
  };

  const handleRetryWhatsApp = async (bookingId) => {
    if (!bookingId) return;
    try {
      setRetryLoading(true);
      const res = await API.post(
        `/admin/bookings/${bookingId}/retry-whatsapp`,
        {},
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.data.success) {
        showToast("WhatsApp notification sent to vendor successfully!", "success");
        if (res.data.booking) {
          setSelectedBooking(res.data.booking);
          setBookings((prev) =>
            prev.map((b) => (b._id === bookingId ? res.data.booking : b))
          );
        }
      } else {
        showToast(res.data.message || "Failed to retry WhatsApp message", "error");
      }
    } catch (err) {
      console.error("Retry WhatsApp error:", err);
      showToast(
        err.response?.data?.message || "Failed to retry WhatsApp notification",
        "error"
      );
    } finally {
      setRetryLoading(false);
    }
  };

  const handleDownloadPDF = (booking) => {
    generateBookingPDF(booking, booking.vendor);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <AdminLayout title="Platform Bookings Audit" subtitle="Live tracking of all client requests, vendor responses, and advance payments">
      {/* 1. CLEAN 4-CARD SUMMARY ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <button
          onClick={() => { setStatusFilter("all"); setPaymentFilter("all"); setTypeFilter("all"); }}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            statusFilter === "all" && paymentFilter === "all" && typeFilter === "all"
              ? "bg-[#641B2E] text-white border-[#641B2E] shadow-sm"
              : "bg-white border-slate-200/80 hover:border-[#C9A45C]"
          }`}
        >
          <span className="text-[11px] font-bold uppercase block opacity-80">Total Bookings</span>
          <span className="text-2xl font-black mt-1 block">{stats.totalBookings}</span>
          <span className="text-[10.5px] opacity-75 block mt-0.5">
            {stats.onlineBookings} Online • {stats.offlineBookings} Offline
          </span>
        </button>

        <button
          onClick={() => { setStatusFilter("Pending"); setPaymentFilter("all"); }}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            statusFilter === "Pending"
              ? "bg-amber-500 text-white border-amber-500 shadow-sm"
              : "bg-white border-slate-200/80 hover:border-amber-300"
          }`}
        >
          <span className={`text-[11px] font-bold uppercase block ${statusFilter === "Pending" ? "text-white" : "text-amber-600"}`}>
            Pending Vendor Action
          </span>
          <span className={`text-2xl font-black mt-1 block ${statusFilter === "Pending" ? "text-white" : "text-amber-700"}`}>
            {stats.pendingResponse}
          </span>
          <span className="text-[10.5px] opacity-75 block mt-0.5">Awaiting confirmation</span>
        </button>

        <button
          onClick={() => { setStatusFilter("Accepted"); setPaymentFilter("all"); }}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            statusFilter === "Accepted"
              ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
              : "bg-white border-slate-200/80 hover:border-emerald-300"
          }`}
        >
          <span className={`text-[11px] font-bold uppercase block ${statusFilter === "Accepted" ? "text-white" : "text-emerald-600"}`}>
            Accepted Bookings
          </span>
          <span className={`text-2xl font-black mt-1 block ${statusFilter === "Accepted" ? "text-white" : "text-emerald-700"}`}>
            {stats.acceptedByVendor}
          </span>
          <span className="text-[10.5px] opacity-75 block mt-0.5">{stats.rejectedByVendor} Rejected</span>
        </button>

        <button
          onClick={() => { setStatusFilter("all"); setPaymentFilter("Advance Paid"); }}
          className={`p-4 rounded-2xl border text-left transition cursor-pointer ${
            paymentFilter === "Advance Paid"
              ? "bg-[#3B101D] text-[#C9A45C] border-[#C9A45C] shadow-sm"
              : "bg-white border-slate-200/80 hover:border-[#C9A45C]"
          }`}
        >
          <span className={`text-[11px] font-bold uppercase block ${paymentFilter === "Advance Paid" ? "text-[#E8D5B5]" : "text-[#641B2E]"}`}>
            Advance Paid
          </span>
          <span className={`text-2xl font-black mt-1 block ${paymentFilter === "Advance Paid" ? "text-[#C9A45C]" : "text-[#641B2E]"}`}>
            {stats.advancePaid}
          </span>
          <span className="text-[10.5px] opacity-75 block mt-0.5">{stats.unpaid} Unpaid</span>
        </button>
      </div>

      {/* 2. SEARCH & MULTI-FILTER BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-6 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="md:col-span-4 relative">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search booking ID, customer, vendor, service..."
              className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition"
            />
          </div>

          {/* Status Filter */}
          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#641B2E]"
            >
              <option value="all">All Statuses</option>
              <option value="Pending">Pending Vendor Response</option>
              <option value="Accepted">Accepted by Vendor</option>
              <option value="Advance Paid">Advance Paid</option>
              <option value="Rejected">Rejected by Vendor</option>
            </select>
          </div>

          {/* Type Filter */}
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#641B2E]"
            >
              <option value="all">All Booking Types</option>
              <option value="Online">Online Requests</option>
              <option value="Offline">Offline Direct Blocks</option>
            </select>
          </div>

          {/* Payment Filter */}
          <div className="md:col-span-2">
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#641B2E]"
            >
              <option value="all">All Payments</option>
              <option value="Advance Paid">Advance Paid</option>
              <option value="Paid">Fully Paid</option>
              <option value="Unpaid">Unpaid / Pending</option>
            </select>
          </div>

          {/* Event Date Picker */}
          <div className="md:col-span-2">
            <input
              type="date"
              value={eventDateFilter}
              onChange={(e) => setEventDateFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#641B2E]"
              title="Filter by event date"
            />
          </div>
        </form>

        {hasActiveFilters && (
          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">Filters active. Showing {bookings.length} matching bookings.</span>
            <button
              type="button"
              onClick={clearFilters}
              className="text-rose-600 hover:text-rose-800 font-bold flex items-center gap-1 cursor-pointer"
            >
              <FaTimes /> Reset All Filters
            </button>
          </div>
        )}
      </div>

      {/* 3. BOOKINGS DUAL VIEW (Mobile Cards + Desktop Table) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            <FaClock className="text-3xl text-slate-300 mx-auto mb-2 animate-spin" />
            Loading platform bookings...
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            <FaCalendarCheck className="text-4xl text-slate-300 mx-auto mb-2" />
            No bookings found matching current criteria.
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="block md:hidden p-3.5 space-y-3.5">
              {bookings.map((b) => {
                const isAdvancePaid =
                  b.status === "Advance Paid" ||
                  b.paymentStatus === "Advance Paid" ||
                  b.paymentStatus === "Paid" ||
                  b.advancePaid;
                const isAccepted =
                  b.status === "Accepted" || b.status === "Confirmed" || isAdvancePaid;
                const isRejected = b.status === "Rejected" || b.status === "Cancelled";
                const vendorName =
                  b.vendor?.businessName || b.vendor?.name || "Assigned Vendor";
                const shortId = b._id?.substring(0, 8).toUpperCase();

                return (
                  <div
                    key={b._id}
                    className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-mono font-bold text-slate-900 text-sm">#{shortId}</span>
                          <span
                            className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md border ${
                              b.bookingType === "Offline"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-blue-50 text-blue-800 border-blue-200"
                            }`}
                          >
                            {b.bookingType || "Online"}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm mt-0.5 truncate">
                          {b.service?.title || (b.bookingType === "Offline" ? "Offline Date Block" : "Wedding Package")}
                        </h4>
                      </div>

                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full shrink-0 border ${
                          isAccepted
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : isRejected
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {isAccepted ? "Accepted" : isRejected ? "Rejected" : "Pending"}
                      </span>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-slate-100 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Customer:</span>
                        <span className="font-semibold text-slate-800 truncate max-w-[180px]">{b.customerName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Vendor:</span>
                        <span className="font-semibold text-slate-800 truncate max-w-[180px]">{vendorName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Event Date:</span>
                        <strong className="text-[#641B2E]">
                          {b.eventDate
                            ? new Date(b.eventDate).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })
                            : "N/A"}
                        </strong>
                      </div>
                      <div className="flex justify-between items-center pt-1 border-t border-slate-100">
                        <span className="text-slate-400">Payment:</span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            isAdvancePaid
                              ? "bg-emerald-100 text-emerald-900"
                              : b.paymentStatus === "Verification Pending"
                              ? "bg-amber-100 text-amber-900"
                              : b.paymentStatus === "Rejected"
                              ? "bg-rose-100 text-rose-900"
                              : b.paymentStatus === "Paid Offline"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {b.paymentStatus || (isAdvancePaid ? "Paid" : "Not Initiated")}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-200/60">
                      <div>
                        <span className="text-[10px] text-slate-400 block">Total Value</span>
                        <span className="text-sm font-black text-[#641B2E]">
                          ₹{Number(b.totalAmount || b.service?.price || 0).toLocaleString("en-IN")}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSelectedBooking(b)}
                        className="bg-white hover:bg-[#FFF8ED] text-slate-800 hover:text-[#641B2E] border border-slate-200 font-bold px-3 py-2 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
                      >
                        <FaEye /> View Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FFF8ED]/50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Booking ID</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Vendor / Shop</th>
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">Event Date</th>
                    <th className="py-3 px-4 text-center">Type</th>
                    <th className="py-3 px-4 text-center">WhatsApp & Response</th>
                    <th className="py-3 px-4 text-center">Payment</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {bookings.map((b) => {
                    const isAdvancePaid =
                      b.status === "Advance Paid" ||
                      b.paymentStatus === "Advance Paid" ||
                      b.paymentStatus === "Paid" ||
                      b.advancePaid;
                    const isAccepted =
                      b.status === "Accepted" || b.status === "Confirmed" || isAdvancePaid;
                    const isRejected = b.status === "Rejected" || b.status === "Cancelled";

                    const vendorName =
                      b.vendor?.businessName || b.vendor?.name || "Assigned Vendor";
                    const shortId = b._id?.substring(0, 8).toUpperCase();

                    return (
                      <tr key={b._id} className="hover:bg-[#FFF8ED]/30 transition">
                        {/* Booking ID */}
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                          #{shortId}
                        </td>

                        {/* Customer */}
                        <td className="py-3 px-4 font-bold text-slate-900 max-w-[130px] truncate" title={b.customerName}>
                          <div className="flex items-center gap-1.5">
                            <FaUser className="text-slate-400 text-[10px] shrink-0" />
                            <span className="truncate">{b.customerName || "Customer"}</span>
                          </div>
                        </td>

                        {/* Vendor */}
                        <td className="py-3 px-4 font-semibold text-slate-800 max-w-[140px] truncate" title={vendorName}>
                          <div className="flex items-center gap-1.5">
                            <FaStore className="text-[#641B2E] text-[10px] shrink-0" />
                            <span className="truncate">{vendorName}</span>
                          </div>
                        </td>

                        {/* Service */}
                        <td className="py-3 px-4 max-w-[160px] truncate" title={b.service?.title || "Service"}>
                          <span className="font-semibold text-slate-900 truncate block">
                            {b.service?.title || (b.bookingType === "Offline" ? "Offline Date Block" : "Wedding Package")}
                          </span>
                          <span className="text-[10px] text-[#641B2E] font-semibold block">
                            ₹{Number(b.totalAmount || b.service?.price || 0).toLocaleString("en-IN")}
                          </span>
                        </td>

                        {/* Event Date */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-extrabold text-[#641B2E] block">
                            {b.eventDate
                              ? new Date(b.eventDate).toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "N/A"}
                          </span>
                        </td>

                        {/* Type */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                              b.bookingType === "Offline"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-blue-50 text-blue-800 border-blue-200"
                            }`}
                          >
                            {b.bookingType || "Online"}
                          </span>
                        </td>

                        {/* WhatsApp & Vendor Response Monitoring System */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <div className="flex flex-col items-center gap-1">
                            {isAccepted ? (
                              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 inline-flex items-center gap-1">
                                <FaCheckCircle className="text-[10px] text-emerald-600" /> Accepted
                              </span>
                            ) : isRejected ? (
                              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-200 inline-flex items-center gap-1">
                                <FaTimesCircle className="text-[10px] text-rose-600" /> Rejected
                              </span>
                            ) : (
                              <div className="inline-flex flex-col items-center">
                                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 inline-flex items-center gap-1">
                                  <FaClock className="text-[10px] text-amber-600" /> Pending Resp
                                </span>
                                <span className="text-[9px] text-amber-700 font-bold mt-0.5">
                                  Waiting {getWaitingDurationText(b.createdAt)}
                                </span>
                              </div>
                            )}

                            {/* WhatsApp Notification & Response Source Status */}
                            <div className="flex items-center gap-1 text-[9px] font-semibold mt-0.5">
                              <FaWhatsapp
                                className={`text-xs ${
                                  b.whatsappTracking?.vendorNotification?.status === "delivered" ||
                                  b.whatsappTracking?.vendorNotification?.status === "read"
                                    ? "text-emerald-600"
                                    : b.whatsappTracking?.vendorNotification?.status === "sent"
                                    ? "text-blue-600"
                                    : b.whatsappTracking?.vendorNotification?.status === "failed"
                                    ? "text-rose-600"
                                    : "text-slate-400"
                                }`}
                                title={`WhatsApp Notification: ${b.whatsappTracking?.vendorNotification?.status || "not sent"}`}
                              />
                              <span className="text-slate-500 capitalize">
                                {b.whatsappTracking?.vendorNotification?.status || "WA Pending"}
                              </span>
                              {b.vendorResponseSource === "whatsapp" && (
                                <span className="bg-emerald-100 text-emerald-800 text-[8px] font-black px-1.5 py-0.2 rounded">
                                  WA Button
                                </span>
                              )}
                            </div>
                          </div>
                        </td>

                        {/* Payment Status */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              isAdvancePaid
                                ? "bg-emerald-100 text-emerald-900"
                                : b.paymentStatus === "Verification Pending"
                                ? "bg-amber-100 text-amber-900"
                                : b.paymentStatus === "Rejected"
                                ? "bg-rose-100 text-rose-900"
                                : b.paymentStatus === "Paid Offline"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {b.paymentStatus || (isAdvancePaid ? "Paid" : "Not Initiated")}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => setSelectedBooking(b)}
                            className="bg-slate-100 hover:bg-[#FFF8ED] text-slate-700 hover:text-[#641B2E] font-bold px-2.5 py-1.5 rounded-lg text-xs transition flex items-center gap-1 cursor-pointer ml-auto min-h-[36px]"
                            title="View Full Booking Details & Contact Vendor"
                          >
                            <FaEye /> View Details
                          </button>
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

      {/* 4. COMPLETE ADMIN BOOKING DETAILS MODAL */}
      {selectedBooking && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div
            id="booking-detail-modal-card"
            className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full shadow-2xl relative border border-slate-100 my-auto flex flex-col max-h-[92vh] overflow-hidden"
          >
            {/* Modal Header */}
            <div className="bg-[#3B101D] text-white p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shrink-0 border-b border-[#C9A45C]/30">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#641B2E] text-[#C9A45C] border border-[#C9A45C]/40">
                    {selectedBooking.service?.category || "Wedding Service"}
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                    {selectedBooking.bookingType || "Online"} Booking
                  </span>
                  <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Status: {selectedBooking.status}
                  </span>
                </div>
                <h3 className="text-lg sm:text-2xl font-heading font-black text-white break-words">
                  {selectedBooking.service?.title || "Wedding Service Reservation"}
                </h3>
                <div className="flex items-center gap-2 mt-1 text-xs text-white/70 min-w-0">
                  <span className="break-all">Booking ID: <strong className="font-mono text-white">#{selectedBooking._id}</strong></span>
                  <button
                    onClick={() => handleCopyBookingId(selectedBooking._id)}
                    className="hover:text-white p-1 cursor-pointer"
                    title="Copy Booking ID"
                  >
                    {copiedBookingId ? <FaCheck className="text-emerald-400 text-xs" /> : <FaCopy className="text-xs" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center print:hidden">
                <button
                  type="button"
                  onClick={() => handleDownloadPDF(selectedBooking)}
                  className="bg-[#641B2E] hover:bg-[#250811] text-[#C9A45C] border border-[#C9A45C]/40 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="Download Voucher PDF"
                >
                  <FaDownload /> PDF
                </button>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="bg-[#641B2E] hover:bg-[#250811] text-white border border-[#C9A45C]/40 px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
                  title="Print Slip"
                >
                  <FaPrint /> Print
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedBooking(null)}
                  className="text-white/60 hover:text-white p-2 rounded-full hover:bg-white/10 transition cursor-pointer"
                >
                  <FaTimes className="text-lg" />
                </button>
              </div>
            </div>

            {/* Scrollable Modal Content */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-4 text-slate-800 text-xs">
              {/* VENDOR FOLLOW-UP ALERT BOX */}
              {selectedBooking.status === "Pending" && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <FaClock className="text-amber-600 text-base mt-0.5 shrink-0" />
                    <div>
                      <p className="font-extrabold text-amber-900 text-sm">
                        This booking is awaiting vendor confirmation.
                      </p>
                      <p className="text-[11px] text-amber-800 mt-0.5">
                        Client placed this booking request {getWaitingDurationText(selectedBooking.createdAt)}.
                      </p>
                    </div>
                  </div>
                  {selectedBooking.vendor?.phone && (
                    <button
                      type="button"
                      onClick={() => handleCopyVendorPhone(selectedBooking.vendor.phone)}
                      className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-3 py-1.5 rounded-xl text-xs transition shrink-0 flex items-center gap-1.5 shadow-xs"
                    >
                      <FaPhone /> {copiedPhone ? "Copied!" : "Copy Vendor Phone"}
                    </button>
                  )}
                </div>
              )}

              {/* Grid: Customer vs Vendor */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-2">Customer Details</span>
                  <p className="font-bold text-slate-900 text-sm">{selectedBooking.customerName || "N/A"}</p>
                  <p className="text-slate-600 mt-0.5">{selectedBooking.customerEmail || selectedBooking.client?.email || "N/A"}</p>
                  <p className="text-slate-600 font-mono mt-0.5">{selectedBooking.customerPhone || selectedBooking.client?.phone || "N/A"}</p>
                </div>

                <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block mb-2">Vendor Partner</span>
                  <p className="font-bold text-slate-900 text-sm">{selectedBooking.vendor?.businessName || selectedBooking.vendor?.name || "N/A"}</p>
                  <p className="text-slate-600 mt-0.5">{selectedBooking.vendor?.email || "N/A"}</p>
                  <p className="text-slate-600 font-mono mt-0.5">{selectedBooking.vendor?.phone || "N/A"}</p>
                </div>
              </div>

              {/* Financial Breakdown */}
              <div className="p-4 bg-[#FFF8ED]/60 rounded-2xl border border-[#C9A45C]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Total Package Value</span>
                  <p className="text-2xl font-black text-[#641B2E] mt-0.5">
                    ₹{Number(selectedBooking.totalAmount || selectedBooking.service?.price || 0).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">Advance Payment Status</span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200 mt-1 inline-block">
                    {selectedBooking.paymentStatus || (selectedBooking.advancePaid ? "Advance Paid" : "Pending Payment")}
                  </span>
                </div>
              </div>

              {/* WHATSAPP NOTIFICATION & LIVE TRACKING SYSTEM */}
              <div className="p-4 sm:p-5 bg-gradient-to-br from-emerald-50/50 via-white to-slate-50 rounded-2xl border border-emerald-200/80 shadow-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-emerald-100">
                  <div className="flex items-center gap-2">
                    <span className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center text-sm shadow-xs">
                      <FaWhatsapp />
                    </span>
                    <div>
                      <h4 className="font-extrabold text-slate-900 text-sm">WhatsApp Booking Tracking & Notifications</h4>
                      <p className="text-[11px] text-slate-500">Real-time status of automated Meta Cloud API messages and vendor responses</p>
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Manual Fallback WhatsApp Chat */}
                    {selectedBooking.vendor?.phone && (
                      <a
                        href={`https://wa.me/${(selectedBooking.vendor.whatsappNumber || selectedBooking.vendor.phone).replace(/\D/g, "")}?text=${encodeURIComponent(
                          `💍 VivahMyntra Alert: Hello ${selectedBooking.vendor.name}, you have a pending booking request #${selectedBooking._id} on VivahMyntra for ${selectedBooking.eventDate ? new Date(selectedBooking.eventDate).toLocaleDateString() : "your event date"}. Please review it on your vendor portal.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs"
                        title="Open direct manual WhatsApp chat with vendor"
                      >
                        <FaWhatsapp /> Chat (Fallback)
                      </a>
                    )}

                    {/* Admin Retry Button */}
                    <button
                      type="button"
                      onClick={() => handleRetryWhatsApp(selectedBooking._id)}
                      disabled={
                        retryLoading ||
                        selectedBooking.status !== "Pending" ||
                        selectedBooking.whatsappTracking?.vendorNotification?.status === "delivered" ||
                        selectedBooking.whatsappTracking?.vendorResponse?.received
                      }
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-xs ${
                        selectedBooking.status !== "Pending" ||
                        selectedBooking.whatsappTracking?.vendorNotification?.status === "delivered" ||
                        selectedBooking.whatsappTracking?.vendorResponse?.received
                          ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                          : "bg-[#641B2E] hover:bg-[#3B101D] text-[#C9A45C] border border-[#C9A45C]/40 cursor-pointer"
                      }`}
                      title={
                        selectedBooking.status !== "Pending"
                          ? "Booking is already resolved (no retry needed)"
                          : selectedBooking.whatsappTracking?.vendorNotification?.status === "delivered"
                          ? "Notification was already delivered (duplicate retry prevented)"
                          : "Retry sending WhatsApp notification to vendor"
                      }
                    >
                      <FaRedo className={retryLoading ? "animate-spin" : ""} />
                      {retryLoading ? "Retrying..." : "Retry Notification"}
                    </button>
                  </div>
                </div>

                {/* 3-Column Tracking Grid */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {/* Card 1: Vendor WhatsApp Notification */}
                  <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-2xs space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Vendor Notification</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          selectedBooking.whatsappTracking?.vendorNotification?.status === "delivered" ||
                          selectedBooking.whatsappTracking?.vendorNotification?.status === "read"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : selectedBooking.whatsappTracking?.vendorNotification?.status === "sent"
                            ? "bg-blue-50 text-blue-800 border-blue-200"
                            : selectedBooking.whatsappTracking?.vendorNotification?.status === "failed"
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : selectedBooking.whatsappTracking?.vendorNotification?.status === "skipped"
                            ? "bg-amber-50 text-amber-800 border-amber-200"
                            : "bg-slate-50 text-slate-600 border-slate-200"
                        }`}
                      >
                        {selectedBooking.whatsappTracking?.vendorNotification?.status || "Not Sent"}
                      </span>
                      {selectedBooking.whatsappTracking?.vendorNotification?.retryCount > 0 && (
                        <span className="text-[9px] text-slate-500 font-semibold">
                          ({selectedBooking.whatsappTracking.vendorNotification.retryCount} retries)
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 truncate">
                      <strong>To:</strong> {selectedBooking.whatsappTracking?.vendorNotification?.recipientPhone || selectedBooking.vendor?.whatsappNumber || selectedBooking.vendor?.phone || "N/A"}
                    </p>

                    {selectedBooking.whatsappTracking?.vendorNotification?.sentAt && (
                      <p className="text-[10px] text-slate-500">
                        Sent: {new Date(selectedBooking.whatsappTracking.vendorNotification.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}

                    {selectedBooking.whatsappTracking?.vendorNotification?.deliveredAt && (
                      <p className="text-[10px] text-emerald-600 font-semibold">
                        Delivered: {new Date(selectedBooking.whatsappTracking.vendorNotification.deliveredAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}

                    {selectedBooking.whatsappTracking?.vendorNotification?.error && (
                      <p className="text-[10px] text-rose-600 bg-rose-50 p-1.5 rounded border border-rose-100">
                        Error: {selectedBooking.whatsappTracking.vendorNotification.error}
                      </p>
                    )}
                  </div>

                  {/* Card 2: Vendor Response Source & Action */}
                  <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-2xs space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Vendor Response</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          selectedBooking.status === "Accepted" || selectedBooking.status === "Confirmed" || selectedBooking.status === "Advance Paid"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : selectedBooking.status === "Rejected"
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-amber-50 text-amber-800 border-amber-200"
                        }`}
                      >
                        {selectedBooking.status === "Accepted" || selectedBooking.status === "Confirmed" || selectedBooking.status === "Advance Paid"
                          ? "Accepted"
                          : selectedBooking.status === "Rejected"
                          ? "Rejected"
                          : "Awaiting Action"}
                      </span>

                      {selectedBooking.vendorResponseSource && selectedBooking.vendorResponseSource !== "none" && (
                        <span
                          className={`text-[9px] font-black uppercase px-1.5 py-0.5 rounded ${
                            selectedBooking.vendorResponseSource === "whatsapp"
                              ? "bg-emerald-100 text-emerald-900 border border-emerald-200"
                              : "bg-[#FFF8ED] text-[#641B2E] border border-[#E8D5B5]"
                          }`}
                        >
                          Source: {selectedBooking.vendorResponseSource === "whatsapp" ? "WA Button" : "Web Dashboard"}
                        </span>
                      )}
                    </div>

                    {selectedBooking.vendorRespondedAt ? (
                      <p className="text-[10px] text-slate-600">
                        Responded: {new Date(selectedBooking.vendorRespondedAt).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}
                      </p>
                    ) : (
                      <p className="text-[10px] text-amber-700 italic">No response received yet</p>
                    )}

                    {selectedBooking.whatsappTracking?.vendorResponse?.senderPhone && (
                      <p className="text-[10px] text-slate-500 font-mono">
                        From: +{selectedBooking.whatsappTracking.vendorResponse.senderPhone}
                      </p>
                    )}
                  </div>

                  {/* Card 3: Customer WhatsApp Notification */}
                  <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-2xs space-y-1.5">
                    <span className="text-[10px] font-bold uppercase text-slate-400 block">Customer Notification</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full border ${
                          selectedBooking.whatsappTracking?.customerNotification?.status === "sent" ||
                          selectedBooking.whatsappTracking?.customerNotification?.status === "delivered"
                            ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                            : selectedBooking.whatsappTracking?.customerNotification?.status === "failed"
                            ? "bg-rose-50 text-rose-800 border-rose-200"
                            : "bg-slate-50 text-slate-500 border-slate-200"
                        }`}
                      >
                        {selectedBooking.whatsappTracking?.customerNotification?.status || "Pending Vendor Action"}
                      </span>

                      {selectedBooking.whatsappTracking?.customerNotification?.type && selectedBooking.whatsappTracking.customerNotification.type !== "none" && (
                        <span className="text-[9px] text-slate-600 font-bold capitalize">
                          ({selectedBooking.whatsappTracking.customerNotification.type})
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-600 truncate">
                      <strong>To:</strong> {selectedBooking.customerPhone || "N/A"}
                    </p>

                    {selectedBooking.whatsappTracking?.customerNotification?.sentAt && (
                      <p className="text-[10px] text-slate-500">
                        Notified: {new Date(selectedBooking.whatsappTracking.customerNotification.sentAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}

                    {selectedBooking.whatsappTracking?.paymentNotification?.status && selectedBooking.whatsappTracking.paymentNotification.status !== "not_sent" && (
                      <div className="pt-1 mt-1 border-t border-slate-100 text-[10px]">
                        <span className="text-emerald-700 font-bold">Payment WA: </span>
                        <span className="capitalize">{selectedBooking.whatsappTracking.paymentNotification.status}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setSelectedBooking(null)}
                className="bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default ManageBookings;
