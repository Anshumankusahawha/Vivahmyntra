import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import {
  FaBookmark,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaSearch,
  FaHeart,
  FaUserEdit,
  FaArrowRight,
} from "react-icons/fa";
import { useToast } from "../context/ToastContext";

const CustomerDashboard = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [customer, setCustomer] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, accepted: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);

  const token = localStorage.getItem("token");

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    if (savedUser) {
      setCustomer(JSON.parse(savedUser));
    }
  }, []);

  useEffect(() => {
    fetchCustomerBookings();
  }, [token]);

  const fetchCustomerBookings = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/bookings/my-bookings", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        const fetchedBookings = res.data.bookings || [];
        setBookings(fetchedBookings);
        setStats({
          total: fetchedBookings.length,
          pending: fetchedBookings.filter((b) => b.status === "Pending").length,
          accepted: fetchedBookings.filter((b) => b.status === "Accepted").length,
          rejected: fetchedBookings.filter((b) => b.status === "Rejected").length,
        });
      }
    } catch (error) {
      console.error(error);
      showToast("Could not load customer dashboard data", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col font-body">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full flex-grow">
        {/* Welcome Banner */}
        <div className="bg-gradient-to-r from-[#3B101D] via-[#641B2E] to-[#252126] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 lg:p-10 mb-6 sm:mb-8 shadow-xl shadow-[#3B101D]/10 relative overflow-hidden border border-[#C9A45C]/30">
          <div className="absolute top-0 right-0 -mr-16 -mt-16 w-56 h-56 rounded-full bg-[#C9A45C]/10 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <span className="bg-[#C9A45C]/20 border border-[#C9A45C]/40 text-[#C9A45C] px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider inline-block">
              Customer Control Center
            </span>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold font-heading tracking-tight mt-2 sm:mt-3 text-white">
              Welcome back, {customer?.name || "Customer"} 👋
            </h1>
            <p className="mt-2 text-[#E8D5B5] text-xs sm:text-sm lg:text-base max-w-xl leading-relaxed">
              Track your wedding service bookings, review vendor confirmations, pay advances online, and manage your wedding planning seamlessly.
            </p>
          </div>
        </div>

        {/* Clickable Statistics Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-10">
          {/* Card 1: Total Bookings */}
          <div
            onClick={() => navigate("/my-bookings")}
            className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">
                Total Bookings
              </span>
              <span className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D] mt-0.5 sm:mt-1 block">
                {stats.total}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-[#641B2E] mt-1 sm:mt-2 block group-hover:underline">
                View All →
              </span>
            </div>
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-[#641B2E] group-hover:text-white transition-subtle shrink-0">
              <FaBookmark />
            </div>
          </div>

          {/* Card 2: Pending Bookings */}
          <div
            onClick={() => navigate("/my-bookings?status=Pending")}
            className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">
                Pending
              </span>
              <span className="text-2xl sm:text-3xl font-bold font-heading text-amber-600 mt-0.5 sm:mt-1 block">
                {stats.pending}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-amber-700 mt-1 sm:mt-2 block group-hover:underline">
                Filter →
              </span>
            </div>
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-amber-600 group-hover:text-white transition-subtle shrink-0">
              <FaClock />
            </div>
          </div>

          {/* Card 3: Accepted Bookings */}
          <div
            onClick={() => navigate("/my-bookings?status=Accepted")}
            className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">
                Accepted
              </span>
              <span className="text-2xl sm:text-3xl font-bold font-heading text-emerald-700 mt-0.5 sm:mt-1 block">
                {stats.accepted}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-emerald-700 mt-1 sm:mt-2 block group-hover:underline">
                Filter →
              </span>
            </div>
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-emerald-700 group-hover:text-white transition-subtle shrink-0">
              <FaCheckCircle />
            </div>
          </div>

          {/* Card 4: Rejected Bookings */}
          <div
            onClick={() => navigate("/my-bookings?status=Rejected")}
            className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
          >
            <div>
              <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">
                Rejected
              </span>
              <span className="text-2xl sm:text-3xl font-bold font-heading text-rose-700 mt-0.5 sm:mt-1 block">
                {stats.rejected}
              </span>
              <span className="text-[11px] sm:text-xs font-semibold text-rose-700 mt-1 sm:mt-2 block group-hover:underline">
                Filter →
              </span>
            </div>
            <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-rose-700 group-hover:text-white transition-subtle shrink-0">
              <FaTimesCircle />
            </div>
          </div>
        </div>

        {/* Quick Links Navigation Bar */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6 mb-6 sm:mb-10">
          <Link
            to="/services"
            className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-[#E8D5B5]/60 hover:shadow-md hover:border-[#C9A45C] transition-subtle group"
          >
            <FaSearch className="text-xl sm:text-2xl text-[#C9A45C] mb-2 sm:mb-3 group-hover:scale-105 transition-subtle" />
            <h3 className="text-sm sm:text-base font-bold text-[#3B101D] font-heading">Explore Services</h3>
            <p className="text-[#252126]/70 text-[11px] sm:text-xs mt-0.5 line-clamp-1 sm:line-clamp-none">Browse halls, caterers & decor</p>
          </Link>

          <Link
            to="/my-bookings"
            className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-[#E8D5B5]/60 hover:shadow-md hover:border-[#C9A45C] transition-subtle group"
          >
            <FaBookmark className="text-xl sm:text-2xl text-[#641B2E] mb-2 sm:mb-3 group-hover:scale-105 transition-subtle" />
            <h3 className="text-sm sm:text-base font-bold text-[#3B101D] font-heading">My Bookings</h3>
            <p className="text-[#252126]/70 text-[11px] sm:text-xs mt-0.5 line-clamp-1 sm:line-clamp-none">View timeline & receipts</p>
          </Link>

          <Link
            to="/wishlist"
            className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-[#E8D5B5]/60 hover:shadow-md hover:border-[#C9A45C] transition-subtle group"
          >
            <FaHeart className="text-xl sm:text-2xl text-[#641B2E] mb-2 sm:mb-3 group-hover:scale-105 transition-subtle" />
            <h3 className="text-sm sm:text-base font-bold text-[#3B101D] font-heading">My Wishlist</h3>
            <p className="text-[#252126]/70 text-[11px] sm:text-xs mt-0.5 line-clamp-1 sm:line-clamp-none">Saved wedding services</p>
          </Link>

          <Link
            to="/profile"
            className="bg-white rounded-2xl p-4 sm:p-6 shadow-sm border border-[#E8D5B5]/60 hover:shadow-md hover:border-[#C9A45C] transition-subtle group"
          >
            <FaUserEdit className="text-xl sm:text-2xl text-[#C9A45C] mb-2 sm:mb-3 group-hover:scale-105 transition-subtle" />
            <h3 className="text-sm sm:text-base font-bold text-[#3B101D] font-heading">Edit Profile</h3>
            <p className="text-[#252126]/70 text-[11px] sm:text-xs mt-0.5 line-clamp-1 sm:line-clamp-none">Update account details</p>
          </Link>
        </div>

        {/* Recent Bookings Section */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm border border-[#E8D5B5]/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-6 gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#3B101D]">Recent Booking Activity</h2>
              <p className="text-[#252126]/70 text-xs mt-0.5">
                Your latest booked services and confirmation updates
              </p>
            </div>
            <Link
              to="/my-bookings"
              className="text-[#641B2E] hover:text-[#3B101D] text-xs sm:text-sm font-bold flex items-center gap-1 hover:underline self-start sm:self-auto"
            >
              View All Bookings <FaArrowRight className="text-[#C9A45C]" />
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-[#252126]/50 text-xs sm:text-sm">Loading activity...</div>
          ) : bookings.length === 0 ? (
            <div className="py-8 text-center text-[#252126]/60 text-xs sm:text-sm">
              No recent bookings found. Start by exploring our top wedding services!
            </div>
          ) : (
            <>
              {/* Mobile Card View for Recent Bookings (block md:hidden) */}
              <div className="block md:hidden space-y-3">
                {bookings.slice(0, 5).map((b) => (
                  <div key={b._id} className="p-3.5 bg-[#FFF8ED]/30 rounded-xl border border-[#E8D5B5]/60 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-[#252126] truncate">{b.service?.title || "Service"}</h4>
                        <p className="text-xs text-gray-500">{b.vendor?.name || "Verified Vendor"}</p>
                      </div>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          b.status === "Accepted"
                            ? "bg-emerald-100 text-emerald-800"
                            : b.status === "Pending"
                            ? "bg-amber-100 text-amber-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {b.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8D5B5]/40 text-gray-600">
                      <span>Event: {new Date(b.eventDate).toLocaleDateString()}</span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#641B2E]">₹{Number(b.totalAmount || b.service?.price || 0).toLocaleString("en-IN")}</span>
                        {(b.status === "Accepted" || b.status === "Confirmed") && (
                          <Link
                            to={`/payment/${b._id}`}
                            className="px-2.5 py-1 rounded-lg bg-[#641B2E] text-white text-[10px] font-bold"
                          >
                            {b.advancePaid || b.paymentStatus === "Paid"
                              ? "Receipt"
                              : b.paymentStatus === "Verification Pending"
                              ? "Pending Verify"
                              : "Pay Advance"}
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop/Tablet Table (hidden md:block) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FFF8ED]/60 border-b border-[#E8D5B5]/60 text-xs font-bold text-[#3B101D] uppercase tracking-wider">
                      <th className="p-3">Service</th>
                      <th className="p-3">Vendor</th>
                      <th className="p-3">Event Date</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Booking Status</th>
                      <th className="p-3 text-right">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8D5B5]/40 text-sm">
                    {bookings.slice(0, 5).map((b) => (
                      <tr key={b._id} className="hover:bg-[#FFF8ED]/30 transition-subtle">
                        <td className="p-3 font-semibold text-[#252126]">{b.service?.title || "Service"}</td>
                        <td className="p-3 text-[#252126]/70">{b.vendor?.name || "Verified Vendor"}</td>
                        <td className="p-3 text-[#252126]/70 text-xs">
                          {new Date(b.eventDate).toLocaleDateString()}
                        </td>
                        <td className="p-3 font-bold text-[#641B2E]">
                          ₹{Number(b.totalAmount || b.service?.price || 0).toLocaleString("en-IN")}
                        </td>
                        <td className="p-3">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-bold ${
                              b.status === "Accepted" || b.status === "Confirmed"
                                ? "bg-emerald-100 text-emerald-800"
                                : b.status === "Pending"
                                ? "bg-amber-100 text-amber-800"
                                : "bg-rose-100 text-rose-800"
                            }`}
                          >
                            {b.status}
                          </span>
                        </td>
                        <td className="p-3 text-right">
                          {b.advancePaid || b.paymentStatus === "Paid" || b.paymentStatus === "Advance Paid" ? (
                            <Link
                              to={`/payment/${b._id}`}
                              className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            >
                              Paid • Receipt
                            </Link>
                          ) : b.paymentStatus === "Verification Pending" ? (
                            <Link
                              to={`/payment/${b._id}`}
                              className="px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200"
                            >
                              Verification Pending
                            </Link>
                          ) : (b.status === "Accepted" || b.status === "Confirmed") && b.bookingType !== "Offline" ? (
                            <Link
                              to={`/payment/${b._id}`}
                              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-[#641B2E] text-white hover:bg-[#3B101D]"
                            >
                              {b.paymentStatus === "Rejected" ? "Resubmit Proof" : "Pay Advance"}
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-500">
                              {b.paymentStatus || "Not Initiated"}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default CustomerDashboard;
