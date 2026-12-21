import React, { useState, useEffect } from "react";
import API from "../services/api";
import { FaChevronLeft, FaChevronRight, FaCalendarAlt, FaCheckCircle, FaTimesCircle, FaLock } from "react-icons/fa";

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December"
];

const DAYS_OF_WEEK = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// Helper to convert Date to YYYY-MM-DD
const formatDateKey = (year, month, day) => {
  const m = String(month + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
};

const AvailabilityCalendar = ({
  vendorId,
  selectedDate = "",
  onDateSelect,
  unavailableDates: externalUnavailableDates,
  dateDetails: externalDateDetails,
  readOnly = false,
  isVendorView = false,
}) => {
  const today = new Date();
  const todayKey = formatDateKey(today.getFullYear(), today.getMonth(), today.getDate());

  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [unavailableDates, setUnavailableDates] = useState(externalUnavailableDates || []);
  const [dateDetails, setDateDetails] = useState(externalDateDetails || {});
  const [loading, setLoading] = useState(false);
  const [activeDateModal, setActiveDateModal] = useState(null);

  useEffect(() => {
    if (externalUnavailableDates) {
      setUnavailableDates(externalUnavailableDates);
      if (externalDateDetails) setDateDetails(externalDateDetails);
    } else if (vendorId) {
      fetchUnavailableDates();
    }
  }, [vendorId, externalUnavailableDates, externalDateDetails]);

  const fetchUnavailableDates = async () => {
    if (!vendorId) return;
    try {
      setLoading(true);
      const res = await API.get(`/bookings/unavailable-dates/${vendorId}`);
      if (res.data.success) {
        setUnavailableDates(res.data.dates || []);
        if (res.data.dateDetails) {
          setDateDetails(res.data.dateDetails);
        }
      }
    } catch (err) {
      console.error("Error fetching unavailable dates:", err);
    } finally {
      setLoading(false);
    }
  };

  const handlePrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(currentYear - 1);
    } else {
      setCurrentMonth(currentMonth - 1);
    }
  };

  const handleNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(currentYear + 1);
    } else {
      setCurrentMonth(currentMonth + 1);
    }
  };

  // Calendar matrix calculation
  const firstDayOfMonth = new Date(currentYear, currentMonth, 1).getDay();
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

  const calendarCells = [];
  for (let i = 0; i < firstDayOfMonth; i++) {
    calendarCells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    calendarCells.push(day);
  }

  const handleDayClick = (day) => {
    if (!day) return;
    const dateKey = formatDateKey(currentYear, currentMonth, day);

    const isBooked = unavailableDates.includes(dateKey);
    const detail = dateDetails[dateKey];

    if (isVendorView && isBooked && detail) {
      setActiveDateModal({ dateKey, detail });
      return;
    }

    if (readOnly) return;
    if (dateKey < todayKey) return;

    if (onDateSelect) {
      onDateSelect(dateKey, !isBooked);
    }
  };

  const isSelectedDateBooked = selectedDate ? unavailableDates.includes(selectedDate) : false;

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-3.5 sm:p-6 shadow-sm border border-gray-100 space-y-4">
      {/* Calendar Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[#E8D5B5]/60 pb-3">
        <div className="flex items-center gap-2 min-w-0">
          <FaCalendarAlt className="text-[#C9A45C] text-sm sm:text-base shrink-0" />
          <h3 className="font-heading font-bold text-[#252126] text-sm sm:text-base truncate">
            {MONTH_NAMES[currentMonth]} {currentYear}
          </h3>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1.5 sm:p-2 rounded-xl bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 hover:text-[#641B2E] border border-[#E8D5B5] text-[#524B54] transition cursor-pointer touch-target flex items-center justify-center"
            title="Previous Month"
            aria-label="Previous Month"
          >
            <FaChevronLeft className="text-xs" />
          </button>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1.5 sm:p-2 rounded-xl bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 hover:text-[#641B2E] border border-[#E8D5B5] text-[#524B54] transition cursor-pointer touch-target flex items-center justify-center"
            title="Next Month"
            aria-label="Next Month"
          >
            <FaChevronRight className="text-xs" />
          </button>
        </div>
      </div>

      {loading && (
        <div className="text-xs text-center py-2 text-[#641B2E] font-medium">
          Checking availability...
        </div>
      )}

      {/* Days of Week Row */}
      <div className="grid grid-cols-7 gap-1 text-center text-[9px] sm:text-[11px] font-bold text-gray-400 uppercase tracking-tight sm:tracking-wider">
        {DAYS_OF_WEEK.map((d) => (
          <div key={d} className="py-1 min-w-0">
            {d}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
        {calendarCells.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="h-10 sm:h-12 rounded-xl bg-transparent" />;
          }

          const dateKey = formatDateKey(currentYear, currentMonth, day);
          const isPast = dateKey < todayKey;
          const isBooked = unavailableDates.includes(dateKey);
          const isSelected = selectedDate === dateKey;
          const detail = dateDetails[dateKey];
          const bookingType = detail?.bookingType || "Online";

          let cellStyle = "bg-emerald-50/70 text-emerald-900 border-emerald-200 hover:bg-emerald-100 hover:border-emerald-400 cursor-pointer";
          let badge = <span className="text-[8px] sm:text-[9px] font-extrabold text-emerald-600 block leading-tight">Free</span>;

          if (isPast) {
            cellStyle = "bg-gray-100 text-gray-400 border-gray-200 cursor-not-allowed opacity-60";
            badge = <span className="text-[8px] sm:text-[9px] font-medium text-gray-400 block leading-tight">Past</span>;
          } else if (isBooked) {
            if (isVendorView && bookingType === "Offline") {
              cellStyle = "bg-amber-50 text-amber-900 border-amber-300 hover:border-amber-400 cursor-pointer shadow-xs";
              badge = <span className="text-[8px] sm:text-[9px] font-extrabold text-amber-700 block leading-tight">Offline</span>;
            } else {
              cellStyle = "bg-rose-50 text-rose-900 border-rose-200 hover:border-rose-400 cursor-pointer shadow-xs";
              badge = (
                <span className="text-[8px] sm:text-[9px] font-extrabold text-rose-700 block leading-tight">
                  {isVendorView ? "Online" : "Booked"}
                </span>
              );
            }
          }

          if (isSelected) {
            cellStyle += " ring-2 ring-[#C9A45C] ring-offset-1 font-black shadow-md border-[#C9A45C]";
          }

          return (
            <button
              key={dateKey}
              type="button"
              disabled={!isVendorView && isPast}
              onClick={() => handleDayClick(day)}
              className={`w-full min-w-0 min-h-[42px] h-11 sm:h-13 rounded-lg sm:rounded-2xl border flex flex-col items-center justify-center transition p-0.5 sm:p-1 text-xs ${cellStyle}`}
            >
              <span className="font-bold text-[11px] sm:text-sm leading-none">{day}</span>
              {badge}
            </button>
          );
        })}
      </div>

      {/* Legend & Availability Status Callout */}
      <div className="pt-3 border-t border-gray-100 space-y-3">
        <div className="flex items-center justify-between text-[11px] sm:text-xs text-gray-600 font-medium flex-wrap gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap">
            <span className="flex items-center gap-1 text-emerald-700 font-bold">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-emerald-500 inline-block"></span> 🟢 Available
            </span>
            <span className="flex items-center gap-1 text-rose-700 font-bold">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-rose-500 inline-block"></span> 🔴 Online Booked
            </span>
            <span className="flex items-center gap-1 text-amber-700 font-bold">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-amber-500 inline-block"></span> 🟠 Offline Booked
            </span>
            <span className="flex items-center gap-1 text-gray-400">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-gray-300 inline-block"></span> Past Date
            </span>
          </div>
        </div>

        {/* Dynamic Status Alert Box for Selected Date */}
        {selectedDate && !readOnly && (
          <div
            className={`p-3 sm:p-3.5 rounded-2xl border text-xs font-semibold flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 sm:gap-3 ${
              isSelectedDateBooked
                ? "bg-rose-50 text-rose-800 border-rose-200"
                : "bg-emerald-50 text-emerald-900 border-emerald-200"
            }`}
          >
            <div className="flex items-center gap-2">
              {isSelectedDateBooked ? (
                <FaTimesCircle className="text-rose-600 text-lg shrink-0" />
              ) : (
                <FaCheckCircle className="text-emerald-600 text-lg shrink-0" />
              )}
              <div>
                <span className="font-bold block text-sm">
                  {new Date(selectedDate + "T00:00:00").toLocaleDateString("en-IN", {
                    weekday: "short",
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </span>
                <span>
                  {isSelectedDateBooked
                    ? "❌ Not Available — Vendor is already booked on this date."
                    : "✓ Available — You can proceed with booking!"}
                </span>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider shrink-0 ${
                isSelectedDateBooked
                  ? "bg-rose-100 text-rose-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {isSelectedDateBooked ? "Booked" : "Available"}
            </span>
          </div>
        )}
      </div>

      {/* Booked Date Detail Modal (For Vendor View) */}
      {activeDateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 max-w-md w-full shadow-2xl border border-gray-100 space-y-4 animate-scale-up my-auto max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
              <span
                className={`px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${
                  activeDateModal.detail.bookingType === "Offline"
                    ? "bg-amber-100 text-amber-800"
                    : "bg-rose-100 text-rose-800"
                }`}
              >
                {activeDateModal.detail.bookingType === "Offline" ? "🟠 Offline Booking" : "🔴 Online Booking"}
              </span>

              <button
                onClick={() => setActiveDateModal(null)}
                className="text-gray-400 hover:text-gray-600 text-xl font-bold min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full hover:bg-gray-100 cursor-pointer"
                aria-label="Close details"
              >
                ✕
              </button>
            </div>

            <div>
              <h4 className="text-lg font-extrabold text-gray-900">
                {new Date(activeDateModal.dateKey + "T00:00:00").toLocaleDateString("en-IN", {
                  weekday: "long",
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </h4>
              <p className="text-xs text-gray-500 mt-0.5">Service: <strong>{activeDateModal.detail.serviceTitle}</strong></p>
            </div>

            <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 text-xs space-y-2">
              <p><strong className="text-gray-900">Customer Name:</strong> {activeDateModal.detail.customerName || "N/A"}</p>
              <p><strong className="text-gray-900">Phone:</strong> {activeDateModal.detail.customerPhone || "N/A"}</p>
              {activeDateModal.detail.address && <p><strong className="text-gray-900">Venue Address:</strong> {activeDateModal.detail.address}</p>}
              {activeDateModal.detail.totalAmount > 0 && (
                <p><strong className="text-gray-900">Booking Amount:</strong> ₹{Number(activeDateModal.detail.totalAmount).toLocaleString("en-IN")}</p>
              )}
              {activeDateModal.detail.paymentType && (
                <p><strong className="text-gray-900">Payment Type / Status:</strong> {activeDateModal.detail.paymentType} ({activeDateModal.detail.paymentStatus || "N/A"})</p>
              )}
            </div>

            <button
              onClick={() => setActiveDateModal(null)}
              className="w-full bg-gray-900 hover:bg-gray-800 text-white font-bold py-2.5 rounded-xl text-xs transition"
            >
              Close Details
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AvailabilityCalendar;
