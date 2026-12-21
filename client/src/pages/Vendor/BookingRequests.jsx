import React, { useEffect, useState, useMemo } from "react";
import API from "../../services/api";
import VendorLayout from "../../components/Vendor/VendorLayout";
import {
  FaCalendarCheck,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaUser,
  FaSearch,
  FaFilter,
  FaPlus,
  FaEye,
  FaPrint,
  FaDownload,
  FaCreditCard,
  FaMoneyBillWave,
  FaExclamationTriangle,
  FaTimes,
  FaStore,
  FaCalendarAlt,
  FaLayerGroup,
} from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

import OfflineBookingModal from "../../components/Vendor/OfflineBookingModal";
import BookingDetailsModal from "../../components/Vendor/BookingDetailsModal";
import BookingReceiptModal from "../../components/BookingReceiptModal";

const BookingRequests = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isOfflineModalOpen, setIsOfflineModalOpen] = useState(false);
  const [selectedBookingForDetails, setSelectedBookingForDetails] = useState(null);
  const [selectedBookingForReceipt, setSelectedBookingForReceipt] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  // Filters & Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("All"); // All, Online, Offline
  const [statusFilter, setStatusFilter] = useState("All"); // All, Pending, Accepted, Advance Paid, Rejected
  const [dateFilter, setDateFilter] = useState("");

  const { showToast } = useToast();
  const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

  const currentVendor =
    typeof window !== "undefined" && localStorage.getItem("vendor")
      ? JSON.parse(localStorage.getItem("vendor"))
      : null;

  useEffect(() => {
    fetchBookings();
  }, [token, refreshKey]);

  const fetchBookings = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/bookings/vendor", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.data.success) {
        setBookings(res.data.bookings || []);
      }
    } catch (error) {
      console.error("Fetch bookings error:", error);
      showToast("Failed to fetch booking requests", "error");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id, status) => {
    try {
      const res = await API.patch(
        `/bookings/${id}`,
        { status },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (res.data.success) {
        showToast(`Booking ${status.toLowerCase()} successfully`, "success");
        // Update local state immediately
        setBookings((prev) =>
          prev.map((b) => (b._id === id ? { ...b, status: status } : b))
        );
        // If modal is open for this booking, update selected modal data too
        setSelectedBookingForDetails((prev) =>
          prev && prev._id === id ? { ...prev, status: status } : prev
        );
        fetchBookings();
      }
    } catch (error) {
      console.error("Update status error:", error);
      showToast(
        error.response?.data?.message || "Failed to update booking status",
        "error"
      );
    }
  };

  // Helper to check if another accepted booking exists for this vendor on the same date
  const isDateConflicted = (booking) => {
    const bookingDateKey =
      booking.eventDateKey ||
      (booking.eventDate ? new Date(booking.eventDate).toISOString().split("T")[0] : "");
    if (!bookingDateKey) return false;

    return bookings.some(
      (b) =>
        b._id !== booking._id &&
        (b.status === "Accepted" ||
          b.status === "Confirmed" ||
          b.status === "Advance Paid" ||
          b.status === "Completed") &&
        (b.eventDateKey === bookingDateKey ||
          (b.eventDate && new Date(b.eventDate).toISOString().split("T")[0] === bookingDateKey))
    );
  };

  // Filtered Bookings calculation
  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      // Type Filter
      if (typeFilter !== "All") {
        const bType = b.bookingType || "Online";
        if (bType.toLowerCase() !== typeFilter.toLowerCase()) return false;
      }

      // Status Filter
      if (statusFilter !== "All") {
        if (statusFilter === "Advance Paid") {
          const isAdv =
            b.status === "Advance Paid" ||
            b.paymentStatus === "Advance Paid" ||
            b.advancePaid;
          if (!isAdv) return false;
        } else if (statusFilter === "Accepted") {
          const isAcc =
            b.status === "Accepted" ||
            b.status === "Confirmed" ||
            b.status === "Advance Paid";
          if (!isAcc) return false;
        } else if (statusFilter === "Pending") {
          const isPend =
            b.status !== "Accepted" &&
            b.status !== "Confirmed" &&
            b.status !== "Advance Paid" &&
            b.status !== "Rejected" &&
            b.status !== "Cancelled";
          if (!isPend) return false;
        } else if (statusFilter === "Rejected") {
          if (b.status !== "Rejected" && b.status !== "Cancelled") return false;
        }
      }

      // Date Filter
      if (dateFilter) {
        const bDateKey =
          b.eventDateKey ||
          (b.eventDate ? new Date(b.eventDate).toISOString().split("T")[0] : "");
        if (bDateKey !== dateFilter) return false;
      }

      // Search Query (Client Name, Service Title, Phone, Booking ID)
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const custName = (b.customerName || "").toLowerCase();
        const servTitle = (b.service?.title || "").toLowerCase();
        const phone = (b.customerPhone || "").toLowerCase();
        const idStr = (b._id || "").toLowerCase();
        if (
          !custName.includes(query) &&
          !servTitle.includes(query) &&
          !phone.includes(query) &&
          !idStr.includes(query)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [bookings, typeFilter, statusFilter, dateFilter, searchQuery]);

  // Quick Metrics
  const totalCount = bookings.length;
  const pendingCount = bookings.filter(
    (b) =>
      b.status !== "Accepted" &&
      b.status !== "Confirmed" &&
      b.status !== "Advance Paid" &&
      b.status !== "Rejected" &&
      b.status !== "Cancelled"
  ).length;
  const acceptedCount = bookings.filter(
    (b) =>
      b.status === "Accepted" ||
      b.status === "Confirmed" ||
      b.status === "Advance Paid" ||
      b.status === "Completed"
  ).length;
  const advancePaidCount = bookings.filter(
    (b) =>
      b.status === "Advance Paid" ||
      b.paymentStatus === "Advance Paid" ||
      b.advancePaid
  ).length;

  const clearAllFilters = () => {
    setSearchQuery("");
    setTypeFilter("All");
    setStatusFilter("All");
    setDateFilter("");
  };

  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    typeFilter !== "All" ||
    statusFilter !== "All" ||
    dateFilter !== "";

  return (
    <VendorLayout>
      {/* 1. TOP HEADER & ACTION */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 font-body">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D] tracking-tight flex items-center gap-3">
            <FaCalendarCheck className="text-[#641B2E]" /> Booking Requests Management
          </h1>
          <p className="text-[#252126]/70 text-xs sm:text-sm mt-1">
            Compact list overview of online client reservations and offline blocked dates.
          </p>
        </div>

        <button
          onClick={() => setIsOfflineModalOpen(true)}
          className="w-full sm:w-auto justify-center bg-[#C9A45C] hover:bg-[#B8924B] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition-subtle shadow-md flex items-center gap-2 shrink-0 cursor-pointer min-h-[44px]"
        >
          <FaPlus /> + Block Date (Offline)
        </button>
      </div>

      {/* 2. STATS OVERVIEW CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 mb-6 font-body">
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E8D5B5]/60 shadow-xs flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold text-[#252126]/60 uppercase tracking-wider leading-tight">Total Bookings</p>
            <p className="text-xl sm:text-2xl font-bold font-heading text-[#3B101D] mt-0.5">{totalCount}</p>
          </div>
          <span className="p-2 sm:p-3 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded-xl text-base sm:text-lg self-start sm:self-auto shrink-0">
            <FaCalendarCheck />
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E8D5B5]/60 shadow-xs flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold text-[#252126]/60 uppercase tracking-wider leading-tight">Pending Action</p>
            <p className="text-xl sm:text-2xl font-bold font-heading text-amber-600 mt-0.5">{pendingCount}</p>
          </div>
          <span className="p-2 sm:p-3 bg-amber-50 text-amber-600 border border-amber-200 rounded-xl text-base sm:text-lg self-start sm:self-auto shrink-0">
            <FaClock />
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E8D5B5]/60 shadow-xs flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold text-[#252126]/60 uppercase tracking-wider leading-tight">Accepted / Confirmed</p>
            <p className="text-xl sm:text-2xl font-bold font-heading text-emerald-700 mt-0.5">{acceptedCount}</p>
          </div>
          <span className="p-2 sm:p-3 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-xl text-base sm:text-lg self-start sm:self-auto shrink-0">
            <FaCheckCircle />
          </span>
        </div>

        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E8D5B5]/60 shadow-xs flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2 min-w-0">
          <div className="min-w-0">
            <p className="text-[10px] sm:text-[11px] font-bold text-[#252126]/60 uppercase tracking-wider leading-tight">Advance Paid</p>
            <p className="text-xl sm:text-2xl font-bold font-heading text-[#641B2E] mt-0.5">{advancePaidCount}</p>
          </div>
          <span className="p-2 sm:p-3 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded-xl text-base sm:text-lg self-start sm:self-auto shrink-0">
            <FaCreditCard />
          </span>
        </div>
      </div>

      {/* 3. SEARCH & FILTER CONTROLS BAR */}
      <div className="bg-white rounded-2xl border border-[#E8D5B5]/60 p-4 mb-6 shadow-xs font-body">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          {/* Search Box */}
          <div className="md:col-span-4 relative">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 text-xs" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by customer, service, phone..."
              className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-[#FFF8ED]/30 border border-[#E8D5B5] rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition-subtle"
            />
          </div>

          {/* Type Filter */}
          <div className="md:col-span-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#FFF8ED]/30 border border-[#E8D5B5] rounded-xl text-gray-700 focus:outline-none focus:border-[#C9A45C]"
            >
              <option value="All">All Types (Online & Offline)</option>
              <option value="Online">Online Requests</option>
              <option value="Offline">Offline Blocked Dates</option>
            </select>
          </div>

          {/* Status Filter */}
          <div className="md:col-span-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#FFF8ED]/30 border border-[#E8D5B5] rounded-xl text-gray-700 focus:outline-none focus:border-[#C9A45C]"
            >
              <option value="All">All Statuses</option>
              <option value="Pending">Pending Only</option>
              <option value="Accepted">Accepted / Confirmed</option>
              <option value="Advance Paid">Advance Paid</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>

          {/* Event Date Filter */}
          <div className="md:col-span-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full py-2 px-3 text-xs font-semibold bg-[#FFF8ED]/30 border border-[#E8D5B5] rounded-xl text-gray-700 focus:outline-none focus:border-[#C9A45C]"
              title="Filter by event date"
            />
          </div>

          {/* Reset Filters */}
          <div className="md:col-span-1 text-center md:text-right">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs text-rose-600 hover:text-rose-800 font-bold inline-flex items-center gap-1 cursor-pointer"
                title="Reset all filters"
              >
                <FaTimes /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 4. COMPACT BOOKINGS LIST / TABLE */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center text-gray-400 font-medium text-sm">
          <FaClock className="text-3xl text-gray-300 mx-auto mb-2 animate-spin" />
          Loading booking requests...
        </div>
      ) : filteredBookings.length === 0 ? (
        <div className="bg-white rounded-3xl shadow-xs border border-gray-100 p-12 text-center max-w-lg mx-auto my-8">
          <FaCalendarCheck className="text-5xl text-gray-300 mx-auto mb-3" />
          <h2 className="text-lg font-bold text-gray-900 mb-1">
            {hasActiveFilters ? "No Bookings Match Your Filters" : "No Booking Requests Yet"}
          </h2>
          <p className="text-gray-500 text-xs mb-4">
            {hasActiveFilters
              ? "Try adjusting your search criteria or resetting active filters."
              : "When customers book your wedding services or you block dates offline, they will appear here in a clean compact table."}
          </p>
          {hasActiveFilters && (
            <button
              onClick={clearAllFilters}
              className="bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer"
            >
              Clear All Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* DESKTOP COMPACT TABLE (visible on md screens and up) */}
          <div className="hidden md:block bg-white rounded-2xl shadow-xs border border-gray-100 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-100 text-[11px] font-extrabold text-gray-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Vendor</th>
                    <th className="py-3 px-4">Client / Customer</th>
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4">Event Date</th>
                    <th className="py-3 px-4 text-center">Type</th>
                    <th className="py-3 px-4 text-center">Booking Status</th>
                    <th className="py-3 px-4 text-center">Payment Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 text-xs">
                  {filteredBookings.map((booking) => {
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

                    const vendorDisplayName =
                      booking.vendor?.businessName ||
                      booking.vendor?.name ||
                      currentVendor?.businessName ||
                      currentVendor?.name ||
                      "My Business";

                    const hasConflict = isDateConflicted(booking);

                    const paymentStatusDisplay =
                      booking.paymentStatus ||
                      (isAdvancePaid
                        ? "Advance Paid"
                        : booking.bookingType === "Offline"
                        ? "Paid Offline"
                        : "Unpaid");

                    return (
                      <tr
                        key={booking._id}
                        className="hover:bg-[#FFF8ED]/40 transition-colors group"
                      >
                        {/* 1. Vendor Name */}
                        <td className="py-3 px-4 font-semibold text-gray-800 max-w-[130px] truncate" title={vendorDisplayName}>
                          <div className="flex items-center gap-1.5">
                            <FaStore className="text-gray-400 text-[10px] shrink-0" />
                            <span className="truncate">{vendorDisplayName}</span>
                          </div>
                        </td>

                        {/* 2. Client / Customer Name */}
                        <td className="py-3 px-4 font-bold text-gray-900 max-w-[140px] truncate">
                          <div className="flex items-center gap-1.5">
                            <span className="w-5 h-5 rounded-full bg-[#FFF8ED] text-[#641B2E] border border-[#E8D5B5] flex items-center justify-center text-[10px] font-black shrink-0">
                              {(booking.customerName || "C").charAt(0).toUpperCase()}
                            </span>
                            <span className="truncate" title={booking.customerName}>
                              {booking.customerName || "Offline Booking"}
                            </span>
                          </div>
                        </td>

                        {/* 3. Service Name */}
                        <td className="py-3 px-4 max-w-[180px]">
                          <span
                            className="font-semibold text-gray-800 truncate block text-xs"
                            title={booking.service?.title || "Service"}
                          >
                            {booking.service?.title || (booking.bookingType === "Offline" ? "Date Block (Offline)" : "Wedding Service")}
                          </span>
                          <span className="text-[10px] text-[#641B2E] font-semibold block">
                            {booking.service?.category || "General"}
                          </span>
                        </td>

                        {/* 4. Event Date */}
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className="font-extrabold text-[#3B101D] block">
                            {booking.eventDate
                              ? new Date(booking.eventDate).toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "N/A"}
                          </span>
                          <span className="text-[10px] text-gray-400 font-medium">
                            {booking.eventDate
                              ? new Date(booking.eventDate).toLocaleDateString("en-IN", { weekday: "short" })
                              : ""}
                          </span>
                        </td>

                        {/* 5. Booking Type */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md border ${
                              booking.bookingType === "Offline"
                                ? "bg-amber-50 text-amber-800 border-amber-200"
                                : "bg-blue-50 text-blue-800 border-blue-200"
                            }`}
                          >
                            {booking.bookingType || "Online"}
                          </span>
                        </td>

                        {/* 6. Booking Status */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full inline-flex items-center gap-1 border ${
                              isAdvancePaid
                                ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                                : isAccepted
                                ? "bg-sky-50 text-sky-800 border-sky-200"
                                : isRejected
                                ? "bg-rose-50 text-rose-800 border-rose-200"
                                : "bg-amber-50 text-amber-800 border-amber-200"
                            }`}
                          >
                            {isAdvancePaid && <FaCheckCircle className="text-emerald-600 text-[10px]" />}
                            {isAccepted && !isAdvancePaid && <FaCheckCircle className="text-sky-600 text-[10px]" />}
                            {isRejected && <FaTimesCircle className="text-rose-600 text-[10px]" />}
                            {isPending && <FaClock className="text-amber-600 text-[10px]" />}
                            {booking.status}
                          </span>
                        </td>

                        {/* 7. Payment Status */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              isAdvancePaid
                                ? "bg-emerald-100 text-emerald-900"
                                : paymentStatusDisplay === "Paid Offline"
                                ? "bg-amber-100 text-amber-900"
                                : "bg-gray-100 text-gray-600"
                            }`}
                          >
                            {paymentStatusDisplay}
                          </span>
                        </td>

                        {/* 8. Actions (Compact Row Buttons) */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Details Button */}
                            <button
                              type="button"
                              onClick={() => setSelectedBookingForDetails(booking)}
                              className="bg-[#FFF8ED] hover:bg-[#E8D5B5]/50 text-[#641B2E] font-bold px-3 py-1.5 rounded-xl text-xs transition border border-[#C9A45C]/40 flex items-center gap-1 cursor-pointer shadow-2xs"
                              title="View Complete Booking Details"
                            >
                              <FaEye className="text-[#C9A45C]" /> View Details
                            </button>

                            {/* Quick Accept/Reject if pending */}
                            {isPending && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => updateStatus(booking._id, "Accepted")}
                                  disabled={hasConflict}
                                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 transition ${
                                    hasConflict
                                      ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                      : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                                  }`}
                                  title={hasConflict ? "Date already booked by another reservation" : "Accept Booking"}
                                >
                                  <FaCheckCircle /> Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateStatus(booking._id, "Rejected")}
                                  className="px-2.5 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 transition cursor-pointer"
                                  title="Reject Booking"
                                >
                                  <FaTimesCircle /> Reject
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* MOBILE COMPACT CARDS (visible on < md screens) */}
          <div className="md:hidden space-y-3">
            {filteredBookings.map((booking) => {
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
              const hasConflict = isDateConflicted(booking);

              return (
                <div
                  key={booking._id}
                  className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-2 border-b border-gray-100 pb-2.5 mb-2.5">
                    <div>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${
                            booking.bookingType === "Offline"
                              ? "bg-amber-100 text-amber-900"
                              : "bg-blue-100 text-blue-900"
                          }`}
                        >
                          {booking.bookingType || "Online"}
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                            isAdvancePaid
                              ? "bg-emerald-100 text-emerald-900"
                              : isAccepted
                              ? "bg-sky-100 text-sky-900"
                              : isRejected
                              ? "bg-rose-100 text-rose-900"
                              : "bg-amber-100 text-amber-900"
                          }`}
                        >
                          {booking.status}
                        </span>
                      </div>

                      <h3 className="font-extrabold text-gray-900 text-sm mt-1.5">
                        {booking.customerName || "Offline Booking"}
                      </h3>
                      <p className="text-xs text-gray-500 font-medium">
                        {booking.service?.title || "Wedding Service Package"}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="text-xs font-black text-[#641B2E]">
                        {booking.eventDate
                          ? new Date(booking.eventDate).toLocaleDateString("en-IN", {
                              day: "numeric",
                              month: "short",
                            })
                          : "N/A"}
                      </p>
                      <p className="text-[10px] text-gray-400">
                        {booking.eventDate
                          ? new Date(booking.eventDate).toLocaleDateString("en-IN", { year: "numeric" })
                          : ""}
                      </p>
                      <p className="text-xs font-black text-[#641B2E] mt-1">
                        ₹{Number(booking.totalAmount || booking.service?.price || 0).toLocaleString("en-IN")}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2.5 pt-1">
                    <span className="text-[11px] font-semibold text-gray-500">
                      Payment: <strong className="text-gray-800">{booking.paymentStatus || (isAdvancePaid ? "Advance Paid" : "Unpaid")}</strong>
                    </span>

                    <div className="flex items-center gap-2 flex-wrap">
                      {isPending && (
                        <>
                          <button
                            type="button"
                            onClick={() => updateStatus(booking._id, "Accepted")}
                            disabled={hasConflict}
                            className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 min-h-[40px] ${
                              hasConflict
                                ? "bg-gray-100 text-gray-400 cursor-not-allowed"
                                : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                            }`}
                          >
                            <FaCheckCircle /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() => updateStatus(booking._id, "Rejected")}
                            className="flex-1 py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 cursor-pointer min-h-[40px]"
                          >
                            <FaTimesCircle /> Reject
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => setSelectedBookingForDetails(booking)}
                        className="flex-1 bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-3.5 py-2 rounded-xl text-xs transition flex items-center justify-center gap-1 cursor-pointer min-h-[40px] border border-[#C9A45C]/30"
                      >
                        <FaEye className="text-[#C9A45C]" /> View Details
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. VIEW DETAILS MODAL */}
      {selectedBookingForDetails && (
        <BookingDetailsModal
          booking={selectedBookingForDetails}
          onClose={() => setSelectedBookingForDetails(null)}
          onUpdateStatus={updateStatus}
          hasConflictingAcceptedBooking={isDateConflicted(selectedBookingForDetails)}
          currentVendor={currentVendor}
        />
      )}

      {/* 6. OFFLINE BOOKING MODAL */}
      <OfflineBookingModal
        isOpen={isOfflineModalOpen}
        onClose={() => setIsOfflineModalOpen(false)}
        onSuccess={() => {
          setRefreshKey((k) => k + 1);
          showToast("Offline date reservation saved successfully!", "success");
        }}
      />

      {/* 7. LEGACY PRINT SLIP MODAL (optional fallback) */}
      {selectedBookingForReceipt && (
        <BookingReceiptModal
          booking={selectedBookingForReceipt}
          isVendorView={true}
          onClose={() => setSelectedBookingForReceipt(null)}
        />
      )}
    </VendorLayout>
  );
};

export default BookingRequests;
