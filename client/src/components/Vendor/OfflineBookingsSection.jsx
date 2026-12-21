import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { FaCalendarAlt, FaPlus, FaTrash, FaEdit, FaLock } from "react-icons/fa";
import OfflineBookingModal from "./OfflineBookingModal";
import { useToast } from "../../context/ToastContext";

const OfflineBookingsSection = ({ onBookingChanged }) => {
  const [offlineBookings, setOfflineBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedBookingForEdit, setSelectedBookingForEdit] = useState(null);

  const { showToast } = useToast();
  const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

  useEffect(() => {
    fetchOfflineBookings();
  }, [token]);

  const fetchOfflineBookings = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/bookings/vendor/offline", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setOfflineBookings(res.data.bookings || []);
      }
    } catch (err) {
      console.error("Fetch offline bookings error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateNew = () => {
    setSelectedBookingForEdit(null);
    setIsModalOpen(true);
  };

  const handleEdit = (booking) => {
    setSelectedBookingForEdit(booking);
    setIsModalOpen(true);
  };

  const handleDelete = async (bookingId) => {
    if (!window.confirm("Are you sure you want to unblock this date? Clients will be able to book it again.")) {
      return;
    }

    try {
      const res = await API.delete(`/bookings/offline/${bookingId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        showToast("Date unblocked successfully! It is now available again.", "success");
        fetchOfflineBookings();
        if (onBookingChanged) onBookingChanged();
      }
    } catch (err) {
      console.error("Delete offline booking error:", err);
      showToast(err.response?.data?.message || "Failed to unblock date", "error");
    }
  };

  const handleModalSuccess = () => {
    fetchOfflineBookings();
    if (onBookingChanged) onBookingChanged();
  };

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xs border border-stone-200/80 font-body">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-stone-100 pb-4 mb-6">
        <div>
          <h3 className="text-lg sm:text-xl font-heading font-black text-stone-900 flex items-center gap-2">
            <FaCalendarAlt className="text-[#641B2E]" /> Offline Booked Dates (Date Blocks)
          </h3>
          <p className="text-xs text-stone-500 mt-1">
            Dates marked here are shown as <strong className="text-rose-600">UNAVAILABLE</strong> to couples on all your wedding service listings.
          </p>
        </div>

        <button
          onClick={handleCreateNew}
          className="w-full sm:w-auto justify-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-xs flex items-center gap-2 shrink-0 cursor-pointer min-h-[44px]"
        >
          <FaPlus /> + Block a Date
        </button>
      </div>

      {loading ? (
        <div className="text-center py-10 text-stone-400 text-xs font-medium">Loading blocked dates...</div>
      ) : offlineBookings.length === 0 ? (
        <div className="bg-[#FFF8ED]/60 rounded-2xl p-6 sm:p-8 text-center border border-[#C9A45C]/30 max-w-lg mx-auto">
          <FaCalendarAlt className="text-4xl text-[#C9A45C] mx-auto mb-3" />
          <h4 className="font-heading font-black text-[#3B101D] text-sm mb-1">No Dates Blocked Yet</h4>
          <p className="text-xs text-stone-700 mb-4">
            If you take an offline booking directly or have personal plans, block the date here so clients cannot book it on VivahMyntra.
          </p>
          <button
            onClick={handleCreateNew}
            className="w-full sm:w-auto justify-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-4 py-2.5 rounded-xl text-xs transition inline-flex items-center gap-1.5 shadow-xs cursor-pointer min-h-[44px]"
          >
            <FaPlus /> + Block a Date
          </button>
        </div>
      ) : (
        <>
          {/* Mobile Card View (< md) */}
          <div className="block md:hidden space-y-3">
            {offlineBookings.map((b) => (
              <div
                key={b._id}
                className="bg-white rounded-2xl border border-stone-200 p-4 shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-black text-stone-900 text-sm flex items-center gap-1.5">
                      <span className="p-1 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded text-xs shrink-0">
                        <FaLock />
                      </span>
                      <span className="truncate">
                        {new Date(b.eventDate).toLocaleDateString("en-IN", {
                          weekday: "short",
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                    <span className="text-[11px] text-stone-400 font-mono block mt-0.5">
                      {b.eventDateKey || new Date(b.eventDate).toISOString().split("T")[0]}
                    </span>
                  </div>

                  <span className="bg-rose-50 text-rose-800 font-extrabold text-[10px] px-2 py-0.5 rounded-full inline-flex items-center shrink-0 border border-rose-200">
                    🔴 Blocked
                  </span>
                </div>

                <div className="bg-[#FFF8ED]/30 p-2.5 rounded-xl text-xs space-y-1">
                  <p className="font-medium text-stone-800">
                    <span className="text-stone-400 font-bold">Reason: </span>
                    {b.message || "Offline Booking"}
                  </p>
                  {b.customerName && b.customerName !== "Offline Booking" && (
                    <p className="text-[11px] text-stone-500">
                      <span className="text-stone-400 font-bold">Client: </span>
                      {b.customerName} {b.customerPhone && b.customerPhone !== "N/A" ? `(${b.customerPhone})` : ""}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-end gap-2 pt-1 border-t border-stone-100">
                  <button
                    onClick={() => handleEdit(b)}
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-stone-100 hover:bg-[#FFF8ED] text-stone-700 hover:text-[#641B2E] transition font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FaEdit /> Edit Date
                  </button>
                  <button
                    onClick={() => handleDelete(b._id)}
                    className="flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-stone-100 hover:bg-rose-50 text-stone-700 hover:text-rose-700 transition font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FaTrash /> Unblock
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table View (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FFF8ED]/50 border-b border-stone-200 text-xs font-bold text-stone-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Blocked Date</th>
                  <th className="py-3 px-4">Client Visibility</th>
                  <th className="py-3 px-4">Note / Reason</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-xs">
                {offlineBookings.map((b) => (
                  <tr key={b._id} className="hover:bg-[#FFF8ED]/30 transition">
                    <td className="py-3.5 px-4">
                      <div className="font-black text-stone-900 text-sm flex items-center gap-2">
                        <span className="p-1.5 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded-lg text-xs">
                          <FaLock />
                        </span>
                        {new Date(b.eventDate).toLocaleDateString("en-IN", {
                          weekday: "short",
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                        })}
                      </div>
                      <span className="text-[11px] text-stone-400 font-mono ml-7">
                        {b.eventDateKey || new Date(b.eventDate).toISOString().split("T")[0]}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="bg-rose-50 text-rose-800 font-extrabold text-[11px] px-2.5 py-1 rounded-full inline-flex items-center gap-1 border border-rose-200">
                        🔴 Unavailable (Booked)
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-stone-800">
                        {b.message || "Offline Booking"}
                      </span>
                      {b.customerName && b.customerName !== "Offline Booking" && (
                        <span className="block text-[11px] text-stone-400 mt-0.5">
                          Client: {b.customerName} {b.customerPhone && b.customerPhone !== "N/A" ? `(${b.customerPhone})` : ""}
                        </span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 font-bold text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md inline-block">
                        Offline Block
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(b)}
                          className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-stone-100 hover:bg-[#FFF8ED] text-stone-600 hover:text-[#641B2E] transition cursor-pointer"
                          title="Edit Date"
                        >
                          <FaEdit />
                        </button>

                        <button
                          onClick={() => handleDelete(b._id)}
                          className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-xl bg-stone-100 hover:bg-rose-50 text-stone-600 hover:text-rose-700 transition cursor-pointer"
                          title="Unblock Date (Make Available)"
                        >
                          <FaTrash />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal component */}
      <OfflineBookingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={handleModalSuccess}
        initialBooking={selectedBookingForEdit}
      />
    </div>
  );
};

export default OfflineBookingsSection;
