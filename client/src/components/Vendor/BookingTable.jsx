import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { FaPrint } from "react-icons/fa";
import BookingReceiptModal from "../BookingReceiptModal";

const BookingTable = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBookingForReceipt, setSelectedBookingForReceipt] = useState(null);

  const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

  useEffect(() => {
    fetchBookings();
  }, [token]);

  const fetchBookings = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/bookings/vendor", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setBookings(res.data.bookings || []);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 p-4 sm:p-6 mt-6">
      <h2 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D] mb-4">
        Recent Booking Requests
      </h2>

      {loading ? (
        <div className="py-6 text-center text-[#252126]/50 text-sm">Loading bookings...</div>
      ) : bookings.length === 0 ? (
        <div className="py-6 text-center text-[#252126]/60 text-sm">No recent bookings found.</div>
      ) : (
        <>
          {/* Mobile Cards (< md) */}
          <div className="block md:hidden space-y-3">
            {bookings.slice(0, 5).map((item) => (
              <div
                key={item._id}
                className="bg-[#FFF8ED]/30 border border-[#E8D5B5]/60 rounded-xl p-3.5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-[#252126] text-sm truncate">{item.customerName}</p>
                    <p className="text-xs text-[#252126]/70 truncate">{item.service?.title || "Service"}</p>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                      item.status === "Accepted" || item.status === "Confirmed" || item.status === "Advance Paid" || item.status === "Completed"
                        ? "bg-emerald-100 text-emerald-800"
                        : item.status === "Pending"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-rose-100 text-rose-800"
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8D5B5]/40">
                  <span className="text-[#252126]/60 font-medium">
                    📅 {new Date(item.eventDate).toLocaleDateString()}
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedBookingForReceipt(item)}
                    className="px-3 py-1.5 text-xs font-bold text-[#641B2E] bg-white hover:bg-[#FFF8ED] border border-[#C9A45C]/40 rounded-lg inline-flex items-center gap-1.5 cursor-pointer transition-subtle shadow-xs min-h-[36px]"
                    title="Print or Download Booking Slip"
                  >
                    <FaPrint className="text-[#C9A45C] text-xs" /> View Slip
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table (>= md) */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#FFF8ED]/60 border-b border-[#E8D5B5]/60 text-xs font-bold text-[#3B101D] uppercase tracking-wider">
                  <th className="p-3">Customer</th>
                  <th className="p-3">Service</th>
                  <th className="p-3">Event Date</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8D5B5]/40 text-sm">
                {bookings.slice(0, 5).map((item) => (
                  <tr key={item._id} className="hover:bg-[#FFF8ED]/30 transition-subtle">
                    <td className="p-3 font-semibold text-[#252126]">{item.customerName}</td>
                    <td className="p-3 text-[#252126]/70">{item.service?.title || "Service"}</td>
                    <td className="p-3 text-[#252126]/70 text-xs">{new Date(item.eventDate).toLocaleDateString()}</td>
                    <td className="p-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-bold ${
                          item.status === "Accepted" || item.status === "Confirmed" || item.status === "Advance Paid" || item.status === "Completed"
                            ? "bg-emerald-100 text-emerald-800"
                            : item.status === "Pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedBookingForReceipt(item)}
                        className="px-2.5 py-1 text-xs font-bold text-[#641B2E] bg-[#FFF8ED] hover:bg-[#E8D5B5]/50 border border-[#C9A45C]/40 rounded-lg inline-flex items-center gap-1 cursor-pointer transition-subtle shadow-xs"
                        title="Print or Download Booking Slip"
                      >
                        <FaPrint className="text-[#C9A45C] text-xs" /> Slip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {selectedBookingForReceipt && (
        <BookingReceiptModal
          booking={selectedBookingForReceipt}
          onClose={() => setSelectedBookingForReceipt(null)}
          isVendorView={true}
        />
      )}
    </div>
  );
};

export default BookingTable;
