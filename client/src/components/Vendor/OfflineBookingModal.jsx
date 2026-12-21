import React, { useState, useEffect } from "react";
import API from "../../services/api";
import { FaCalendarAlt, FaTimes, FaLock, FaExclamationTriangle } from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const OfflineBookingModal = ({ isOpen, onClose, onSuccess, initialBooking = null }) => {
  const { showToast } = useToast();
  const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

  const [eventDate, setEventDate] = useState("");
  const [notes, setNotes] = useState("");
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [optionalCustomerName, setOptionalCustomerName] = useState("");
  const [optionalCustomerPhone, setOptionalCustomerPhone] = useState("");
  const [optionalAmount, setOptionalAmount] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [conflictError, setConflictError] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  useEffect(() => {
    if (isOpen) {
      setConflictError("");
      if (initialBooking) {
        const d = initialBooking.eventDateKey || (initialBooking.eventDate ? new Date(initialBooking.eventDate).toISOString().split("T")[0] : "");
        setEventDate(d);
        setNotes(initialBooking.message || "");
        setOptionalCustomerName(initialBooking.customerName !== "Offline Booking" ? initialBooking.customerName || "" : "");
        setOptionalCustomerPhone(initialBooking.customerPhone !== "N/A" ? initialBooking.customerPhone || "" : "");
        setOptionalAmount(initialBooking.totalAmount ? String(initialBooking.totalAmount) : "");
        if (initialBooking.customerName && initialBooking.customerName !== "Offline Booking") {
          setShowOptionalDetails(true);
        } else {
          setShowOptionalDetails(false);
        }
      } else {
        setEventDate("");
        setNotes("");
        setOptionalCustomerName("");
        setOptionalCustomerPhone("");
        setOptionalAmount("");
        setShowOptionalDetails(false);
      }
    }
  }, [isOpen, initialBooking]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setConflictError("");

    if (!eventDate) {
      showToast("Please select a date to block", "error");
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        eventDate,
        notes: notes.trim() || "Offline Booking",
        customerName: optionalCustomerName.trim() || "Offline Booking",
        customerPhone: optionalCustomerPhone.trim() || "N/A",
        bookingAmount: optionalAmount ? Number(optionalAmount) : 0,
      };

      let res;
      if (initialBooking && initialBooking._id) {
        res = await API.put(
          `/bookings/offline/${initialBooking._id}`,
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      } else {
        res = await API.post(
          "/bookings/offline",
          payload,
          { headers: { Authorization: `Bearer ${token}` } }
        );
      }

      if (res.data.success) {
        showToast(
          initialBooking ? "Blocked date updated successfully!" : "Date marked as booked! Clients will see it as Unavailable.",
          "success"
        );
        onClose();
        if (onSuccess) onSuccess();
      }
    } catch (error) {
      console.error("Save offline booking error:", error);
      const msg = error.response?.data?.message || "Failed to block date";
      if (error.response?.status === 409) {
        setConflictError(msg);
      } else {
        showToast(msg, "error");
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const formattedDate = eventDate
    ? new Date(eventDate + "T00:00:00").toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto font-body">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full p-4 sm:p-8 shadow-2xl border border-stone-200 relative my-auto max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-100 pb-3.5 sm:pb-4 mb-4 sm:mb-6">
          <div className="flex items-center gap-2.5 sm:gap-3">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-lg sm:text-xl font-bold shrink-0">
              <FaCalendarAlt />
            </div>
            <div>
              <h2 className="text-base sm:text-xl font-heading font-black text-stone-900">
                {initialBooking ? "Edit Blocked Date" : "Block Date (Offline Booking)"}
              </h2>
              <p className="text-[11px] sm:text-xs text-stone-500 mt-0.5">
                Mark date as booked so clients cannot book it on VivahMyntra.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            type="button"
            className="p-2 rounded-xl text-stone-400 hover:text-stone-600 hover:bg-stone-100 transition cursor-pointer touch-target flex items-center justify-center"
            aria-label="Close"
          >
            <FaTimes className="text-lg" />
          </button>
        </div>

        {/* Backend Date Conflict Error Box */}
        {conflictError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-900 text-xs font-semibold flex items-center gap-3">
            <FaExclamationTriangle className="text-rose-600 text-xl shrink-0" />
            <div>
              <span className="font-extrabold block text-sm">Date Conflict</span>
              <span>{conflictError}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Main Date Input */}
          <div className="bg-[#FFF8ED]/60 p-5 rounded-2xl border border-[#C9A45C]/30 space-y-3">
            <label className="block text-xs font-extrabold text-[#641B2E] uppercase tracking-wider">
              Select Date to Mark as Booked *
            </label>
            <input
              type="date"
              name="eventDate"
              min={todayStr}
              value={eventDate}
              onChange={(e) => {
                setEventDate(e.target.value);
                setConflictError("");
              }}
              required
              className="w-full p-3.5 rounded-xl border-2 border-[#C9A45C]/50 bg-white text-base font-bold text-stone-900 focus:outline-none focus:border-[#641B2E] shadow-xs"
            />

            {formattedDate && (
              <div className="flex items-center gap-2 text-xs font-bold text-[#641B2E] bg-[#FFF8ED] py-2 px-3 rounded-xl border border-[#C9A45C]/30">
                <span>📅 Selected:</span>
                <span className="text-[#3B101D] font-black">{formattedDate}</span>
              </div>
            )}

            <div className="p-3 bg-white/90 rounded-xl border border-stone-200 text-[11px] text-stone-600 space-y-1">
              <p className="flex items-center gap-1.5 font-bold text-rose-700">
                <span className="w-2 h-2 rounded-full bg-rose-600 inline-block"></span>
                Client Status: Marked as 🔴 UNAVAILABLE / BOOKED
              </p>
              <p className="text-stone-500 pl-3.5">
                Couples and customers will see this date as unavailable across all your services.
              </p>
            </div>
          </div>

          {/* Optional Note */}
          <div>
            <label className="block font-bold text-stone-700 uppercase mb-1.5">
              Reason / Note (Optional)
            </label>
            <input
              type="text"
              name="notes"
              placeholder="e.g. Booked directly via call, Hall booked offline, Personal leave"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full p-3 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#641B2E]"
            />
          </div>

          {/* Optional Customer Details Accordion */}
          <div className="pt-1 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setShowOptionalDetails(!showOptionalDetails)}
              className="text-xs font-bold text-stone-600 hover:text-[#641B2E] transition flex items-center gap-1.5 py-1 cursor-pointer"
            >
              <span>{showOptionalDetails ? "▼ Hide Extra Customer Details" : "▶ + Add Customer Details (Optional)"}</span>
            </button>

            {showOptionalDetails && (
              <div className="mt-3 p-4 bg-stone-50 rounded-2xl border border-stone-200 space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-stone-600 mb-1">Customer Name (Optional)</label>
                  <input
                    type="text"
                    placeholder="e.g. Rahul Kumar"
                    value={optionalCustomerName}
                    onChange={(e) => setOptionalCustomerName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#641B2E]"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-stone-600 mb-1">Phone (Optional)</label>
                    <input
                      type="tel"
                      placeholder="e.g. 9876543210"
                      value={optionalCustomerPhone}
                      onChange={(e) => setOptionalCustomerPhone(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#641B2E]"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-stone-600 mb-1">Amount ₹ (Optional)</label>
                    <input
                      type="number"
                      placeholder="Amount"
                      value={optionalAmount}
                      onChange={(e) => setOptionalAmount(e.target.value)}
                      className="w-full p-2.5 rounded-xl border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#641B2E]"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Submit Action Buttons */}
          <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3 border-t border-stone-100">
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-stone-200 text-stone-700 font-bold text-xs hover:bg-stone-100 transition cursor-pointer min-h-[44px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || !eventDate}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] text-white font-black text-xs shadow-xs transition disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer min-h-[44px]"
            >
              <FaLock />
              {submitting ? "Saving Blocked Date..." : initialBooking ? "Update Blocked Date" : "🔒 Mark Date as Booked"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default OfflineBookingModal;
