import React, { useState, useEffect } from "react";
import API from "../services/api";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { useNavigate } from "react-router-dom";
import { FaCheckCircle, FaTimesCircle, FaLayerGroup, FaCalendarCheck, FaLock } from "react-icons/fa";

const BookingModal = ({
  serviceId,
  vendorId,
  selectedOptions = [],
  basePrice = 0,
  totalAmount = 0,
  onSuccess,
  selectedEventDate = "",
  onDateChange,
}) => {
  const todayStr = new Date().toISOString().split("T")[0];
  const { user, isClientLoggedIn, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const isVendorLoggedIn = Boolean(
    localStorage.getItem("vendorToken") || localStorage.getItem("role") === "vendor"
  );

  const [form, setForm] = useState({
    customerName: user?.name || "",
    customerEmail: user?.email || "",
    customerPhone: user?.phone || "",
    eventDate: selectedEventDate || "",
    address: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [availabilityChecking, setAvailabilityChecking] = useState(false);
  const [isAvailable, setIsAvailable] = useState(null);
  const [availabilityMsg, setAvailabilityMsg] = useState("");

  // Populate user data if available or updated
  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        customerName: prev.customerName || user.name || "",
        customerEmail: prev.customerEmail || user.email || "",
        customerPhone: prev.customerPhone || user.phone || "",
      }));
    }
  }, [user]);

  useEffect(() => {
    if (selectedEventDate) {
      setForm((prev) => ({ ...prev, eventDate: selectedEventDate }));
    }
  }, [selectedEventDate]);

  useEffect(() => {
    if (form.eventDate && vendorId) {
      checkAvailability(form.eventDate);
    } else {
      setIsAvailable(null);
      setAvailabilityMsg("");
    }
  }, [form.eventDate, vendorId]);

  const checkAvailability = async (dateStr) => {
    if (!vendorId || !dateStr) return;
    if (dateStr < todayStr) {
      setIsAvailable(false);
      setAvailabilityMsg("Past dates cannot be selected.");
      return;
    }

    try {
      setAvailabilityChecking(true);
      const res = await API.get(`/bookings/availability/${vendorId}?date=${dateStr}`);
      if (res.data.success) {
        setIsAvailable(res.data.available);
        setAvailabilityMsg(res.data.message || (res.data.available ? "Available" : "Vendor is already booked for this date"));
      }
    } catch (err) {
      console.error("Check availability error:", err);
    } finally {
      setAvailabilityChecking(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm({
      ...form,
      [name]: value,
    });

    if (name === "eventDate" && onDateChange) {
      onDateChange(value);
    }
  };

  const handleRedirectToAuth = () => {
    showToast("Please log in or register to continue booking", "warning");
    const targetUrl = `/service/${serviceId}?action=book`;
    navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`, {
      state: {
        from: targetUrl,
        message: "Please log in or register to continue booking.",
      },
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    // Strictly ensure client authentication (not vendor or admin)
    const isClient = Boolean(token && role !== "vendor" && role !== "admin");

    if (!isClient) {
      handleRedirectToAuth();
      return;
    }

    if (!form.customerName || !form.customerEmail || !form.customerPhone || !form.eventDate || !form.address) {
      showToast("Please fill in all required fields", "error");
      return;
    }

    if (form.eventDate < todayStr) {
      showToast("Event date cannot be in the past", "error");
      return;
    }

    if (isAvailable === false) {
      showToast("Vendor is already booked on this date. Please select another event date.", "error");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        serviceId,
        ...form,
        selectedOptions: selectedOptions.map((opt) => ({
          optionId: opt._id || undefined,
          name: opt.name,
          price: Number(opt.price),
          image: opt.image || "",
          description: opt.description || "",
        })),
      };

      const res = await API.post(
        "/bookings",
        payload,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (res.data.success) {
        showToast("Booking Request Sent Successfully! Check My Bookings for updates.", "success");
        if (onSuccess) onSuccess();
      }
    } catch (error) {
      console.error(error);
      const status = error.response?.status;
      const msg = error.response?.data?.message || "Failed to send booking request";

      if (status === 401) {
        showToast("Your session has expired. Please log in again to continue booking.", "error");
        logout();
        const targetUrl = `/service/${serviceId}?action=book`;
        navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`, {
          state: {
            from: targetUrl,
            message: "Session expired. Please log in or register to continue booking.",
          },
        });
        return;
      }

      showToast(msg, "error");
      if (status === 409) {
        setIsAvailable(false);
        setAvailabilityMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const optionsTotal = selectedOptions.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const calculatedTotal = totalAmount || (basePrice + optionsTotal);
  const advanceAmount = calculatedTotal > 0 ? Math.min(calculatedTotal, 1000) : 1000;
  const remainingAmount = Math.max(0, calculatedTotal - advanceAmount);

  return (
    <form
      id="booking-section"
      onSubmit={handleSubmit}
      className="space-y-5 mt-6 bg-[#FFF8ED]/50 p-4 sm:p-8 rounded-2xl sm:rounded-3xl border border-[#E8D5B5] scroll-mt-28"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E8D5B5] pb-4 gap-2">
        <div>
          <h3 className="text-xl font-bold font-heading text-[#3B101D] flex items-center gap-2">
            <FaCalendarCheck className="text-[#641B2E]" /> Book This Service
          </h3>
          <p className="text-xs text-gray-600 mt-0.5">
            Fill in your event details below to send a free booking request.
          </p>
        </div>

        <div className="sm:text-right">
          <span className="text-[11px] text-gray-500 font-semibold uppercase tracking-wider block">Total Service Price</span>
          <span className="text-2xl font-bold font-heading text-[#641B2E]">
            ₹{Number(calculatedTotal).toLocaleString("en-IN")}
          </span>
        </div>
      </div>

      {/* Clear Advance vs Remaining Payment Explanation */}
      <div className="bg-white rounded-2xl p-4 border border-[#C9A45C]/50 shadow-xs space-y-2.5">
        <p className="text-xs font-bold text-[#641B2E] uppercase tracking-wider">
          Simple Payment Breakdown
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="bg-[#FFF8ED] p-3 rounded-xl border border-[#E8D5B5]">
            <span className="text-gray-500 block font-medium">1. Advance Payment (Online)</span>
            <span className="text-base font-bold font-heading text-[#641B2E]">
              ₹{Number(advanceAmount).toLocaleString("en-IN")}
            </span>
            <span className="text-[11px] text-gray-600 block mt-0.5">
              Pay online <strong>only after</strong> the vendor accepts your request to lock your date.
            </span>
          </div>
          <div className="bg-[#FFF8ED]/50 p-3 rounded-xl border border-[#E8D5B5]">
            <span className="text-gray-500 block font-medium">2. Remaining Payment (At Event)</span>
            <span className="text-base font-bold font-heading text-[#252126]">
              ₹{Number(remainingAmount).toLocaleString("en-IN")}
            </span>
            <span className="text-[11px] text-gray-600 block mt-0.5">
              Pay the remaining balance directly to the vendor on or before your event.
            </span>
          </div>
        </div>
      </div>

      {/* Prominent Login/Register Callout if not logged in as client */}
      {!isClientLoggedIn && (
        <div className="bg-[#FFF8ED] border border-[#C9A45C] rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-[#641B2E] text-xs sm:text-sm">
          <div className="flex items-center gap-2.5">
            <FaLock className="text-[#641B2E] text-lg shrink-0" />
            <div>
              <p className="font-bold">Client Account Login Required</p>
              <p className="text-xs text-[#524B54]">Please sign in or create an account to reserve this auspicious wedding date.</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRedirectToAuth}
            className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-4 py-2 rounded-xl text-xs transition shadow-xs cursor-pointer whitespace-nowrap border border-[#C9A45C]/40"
          >
            Sign In / Register
          </button>
        </div>
      )}

      {/* Selected Add-ons Summary Box */}
      {selectedOptions.length > 0 ? (
        <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E8D5B5] space-y-2">
          <h4 className="text-xs font-bold text-[#641B2E] uppercase tracking-wider flex items-center gap-1.5">
            <FaLayerGroup className="text-[#C9A45C]" /> Selected Add-on Options ({selectedOptions.length})
          </h4>
          <div className="divide-y divide-[#E8D5B5]/50 text-xs">
            <div className="py-1.5 flex justify-between text-gray-600 font-medium">
              <span>Base Service Package</span>
              <span className="font-bold text-gray-900">₹{Number(basePrice).toLocaleString("en-IN")}</span>
            </div>
            {selectedOptions.map((opt, idx) => (
              <div key={idx} className="py-1.5 flex justify-between items-center gap-2 text-gray-700">
                <span className="flex items-center gap-1.5 font-semibold min-w-0">
                  <FaCheckCircle className="text-emerald-500 text-xs shrink-0" /> <span className="truncate">{opt.name}</span>
                </span>
                <span className="font-bold text-[#641B2E] shrink-0">+₹{Number(opt.price).toLocaleString("en-IN")}</span>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white p-3 rounded-2xl border border-gray-200 text-xs text-gray-500 flex items-center justify-between">
          <span>Standard Base Service (No extra add-ons selected)</span>
          <span className="font-bold text-gray-900">₹{Number(basePrice).toLocaleString("en-IN")}</span>
        </div>
      )}

      {/* Customer Form Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div>
          <label className="block text-[11px] sm:text-xs font-bold text-gray-600 uppercase mb-1">Your Full Name *</label>
          <input
            name="customerName"
            placeholder="e.g. Anshuman Kushwaha"
            value={form.customerName}
            onChange={handleChange}
            required
            className="border border-gray-300 w-full p-2.5 sm:p-3 rounded-xl bg-white focus:outline-none focus:border-[#C9A45C] text-sm min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-[11px] sm:text-xs font-bold text-gray-600 uppercase mb-1">Email Address *</label>
          <input
            type="email"
            name="customerEmail"
            placeholder="e.g. customer@example.com"
            value={form.customerEmail}
            onChange={handleChange}
            required
            className="border border-gray-300 w-full p-2.5 sm:p-3 rounded-xl bg-white focus:outline-none focus:border-[#C9A45C] text-sm min-h-[44px]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div>
          <label className="block text-[11px] sm:text-xs font-bold text-gray-600 uppercase mb-1">Phone Number *</label>
          <input
            type="tel"
            name="customerPhone"
            placeholder="e.g. +91 9876543210"
            value={form.customerPhone}
            onChange={handleChange}
            required
            className="border border-gray-300 w-full p-2.5 sm:p-3 rounded-xl bg-white focus:outline-none focus:border-[#C9A45C] text-sm min-h-[44px]"
          />
        </div>

        <div>
          <label className="block text-[11px] sm:text-xs font-bold text-gray-600 uppercase mb-1">Event Date *</label>
          <input
            type="date"
            name="eventDate"
            min={todayStr}
            value={form.eventDate}
            onChange={handleChange}
            required
            className={`border w-full p-2.5 sm:p-3 rounded-xl bg-white focus:outline-none text-sm transition min-h-[44px] ${
              isAvailable === false
                ? "border-rose-500 text-rose-700 bg-rose-50/50"
                : isAvailable === true
                ? "border-emerald-500 text-emerald-900 bg-emerald-50/30"
                : "border-gray-300 focus:border-[#C9A45C]"
            }`}
          />

          {/* Live Availability Status Indicator */}
          {form.eventDate && (
            <div className="mt-2 text-xs font-bold">
              {availabilityChecking ? (
                <span className="text-gray-400 font-normal">Checking vendor availability...</span>
              ) : isAvailable === true ? (
                <span className="text-emerald-600 flex items-center gap-1">
                  <FaCheckCircle /> ✓ Available for this date
                </span>
              ) : isAvailable === false ? (
                <span className="text-rose-600 flex items-center gap-1">
                  <FaTimesCircle /> ❌ {availabilityMsg || "Not Available — Vendor is already booked for this date"}
                </span>
              ) : null}
            </div>
          )}
        </div>
      </div>

      <div>
        <label className="block text-[11px] sm:text-xs font-bold text-gray-600 uppercase mb-1">Event Venue / Address *</label>
        <textarea
          name="address"
          placeholder="Complete venue address where service is required *"
          value={form.address}
          onChange={handleChange}
          rows="2"
          required
          className="border border-gray-300 w-full p-2.5 sm:p-3 rounded-xl bg-white focus:outline-none focus:border-[#C9A45C] text-sm resize-none"
        />
      </div>

      <div>
        <label className="block text-[11px] sm:text-xs font-bold text-gray-600 uppercase mb-1">Additional Requirements (Optional)</label>
        <textarea
          name="message"
          placeholder="Any special instructions for the vendor..."
          value={form.message}
          onChange={handleChange}
          rows="2"
          className="border border-gray-300 w-full p-2.5 sm:p-3 rounded-xl bg-white focus:outline-none focus:border-[#C9A45C] text-sm resize-none"
        />
      </div>

      <button
        type="submit"
        disabled={loading || isAvailable === false || isVendorLoggedIn}
        className={`font-semibold py-3 sm:py-3.5 px-4 sm:px-6 rounded-xl w-full transition shadow-xs text-xs sm:text-sm flex items-center justify-center gap-2 touch-target ${
          isVendorLoggedIn
            ? "bg-gray-100 text-gray-500 cursor-not-allowed border border-gray-300 shadow-none"
            : isAvailable === false
            ? "bg-gray-200 text-gray-500 cursor-not-allowed shadow-none border border-gray-300"
            : "bg-[#641B2E] hover:bg-[#3B101D] text-white cursor-pointer disabled:opacity-50 border border-[#C9A45C]/40"
        }`}
      >
        {loading ? (
          "Sending Booking Request..."
        ) : isVendorLoggedIn ? (
          "Vendor Preview Mode (Bookings Disabled)"
        ) : isAvailable === false ? (
          "Vendor Unavailable for Selected Date"
        ) : !isClientLoggedIn ? (
          `Book Now (Sign In Required) — ₹${Number(calculatedTotal).toLocaleString("en-IN")}`
        ) : (
          `Book Now (Send Free Request) — ₹${Number(calculatedTotal).toLocaleString("en-IN")}`
        )}
      </button>
    </form>
  );
};

export default BookingModal;
