import React, { useEffect, useState } from "react";
import API from "../../services/api";
import VendorLayout from "../../components/Vendor/VendorLayout";
import StatsCard from "../../components/Vendor/StatsCard";
import BookingTable from "../../components/Vendor/BookingTable";
import AvailabilityCalendar from "../../components/AvailabilityCalendar";
import { useVendorAuth } from "../../context/VendorAuthContext";
import { Link, useLocation } from "react-router-dom";
import {
  FaBoxOpen,
  FaCalendarCheck,
  FaMoneyBillWave,
  FaClock,
  FaTimesCircle,
  FaCheckCircle,
  FaPlusCircle,
  FaList,
  FaUserCircle,
  FaChartLine,
  FaExclamationTriangle,
  FaShieldAlt,
  FaUserEdit,
  FaCheck,
} from "react-icons/fa";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";

import OfflineBookingsSection from "../../components/Vendor/OfflineBookingsSection";

const COLORS = ["#10b981", "#f59e0b", "#ef4444", "#6b7280"];

const VendorDashboard = () => {
  const { vendor: authVendor } = useVendorAuth();
  const location = useLocation();
  const [analytics, setAnalytics] = useState(null);
  const [vendorData, setVendorData] = useState(null);
  const [completion, setCompletion] = useState({ percentage: 0, checklist: [] });
  const [loading, setLoading] = useState(true);
  const [calendarRefreshKey, setCalendarRefreshKey] = useState(0);

  const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

  useEffect(() => {
    if (location.hash === "#availability") {
      const el = document.getElementById("availability");
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 150);
      }
    }
  }, [location.hash]);

  useEffect(() => {
    fetchAnalytics();
    fetchVendorProfileData();
  }, [token, calendarRefreshKey]);

  const fetchAnalytics = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/bookings/vendor/analytics", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setAnalytics(res.data.analytics);
      }
    } catch (error) {
      console.error("Vendor analytics error:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchVendorProfileData = async () => {
    if (!token) return;
    try {
      const res = await API.get("/vendor/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setVendorData(res.data.vendor);
        setCompletion(res.data.completion || { percentage: 0, checklist: [] });
      }
    } catch (error) {
      console.error("Fetch vendor profile error:", error);
    }
  };

  const currentVendor = vendorData || authVendor;
  const verificationStatus = currentVendor?.verificationStatus || "Pending";

  const statusPieData = analytics
    ? [
        { name: "Accepted", value: analytics.acceptedBookings },
        { name: "Pending", value: analytics.pendingBookings },
        { name: "Rejected", value: analytics.rejectedBookings },
        { name: "Cancelled", value: analytics.cancelledBookings },
      ].filter((item) => item.value > 0)
    : [];

  return (
    <VendorLayout>
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-[#3B101D] via-[#641B2E] to-[#252126] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 mb-6 shadow-xl shadow-[#3B101D]/10 relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-[#C9A45C]/30">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-56 h-56 rounded-full bg-[#C9A45C]/10 blur-2xl pointer-events-none" />

        <div className="relative z-10">
          <span className="bg-[#C9A45C]/20 border border-[#C9A45C]/40 text-[#C9A45C] px-3 py-0.5 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider inline-block mb-1.5 sm:mb-2">
            Vendor Control Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading tracking-tight text-white">
            Welcome back, {currentVendor?.businessName || currentVendor?.name || "Partner"} 👋
          </h1>
          <p className="mt-1.5 sm:mt-2 text-[#E8D5B5] text-xs sm:text-sm max-w-xl leading-relaxed">
            Here is an overview of your wedding service listings, booking requests, and verification credentials.
          </p>
        </div>

        <Link
          to="/vendor/edit-profile"
          className="relative z-10 w-full sm:w-auto bg-white/10 hover:bg-white/20 text-[#FFF8ED] border border-[#C9A45C]/40 font-bold px-5 py-2.5 rounded-xl text-xs transition-subtle flex items-center justify-center gap-2 shrink-0 cursor-pointer touch-target"
        >
          <FaUserEdit className="text-[#C9A45C]" /> View Profile
        </Link>
      </div>

      {/* Quick Actions Grid (Top priority for first-time vendors) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-5 mb-6">
        <Link
          to="/vendor/add-service"
          className="bg-white rounded-2xl p-3 sm:p-5 shadow-sm border border-[#E8D5B5]/70 hover:shadow-md hover:border-[#C9A45C] transition-subtle group min-w-0"
        >
          <FaPlusCircle className="text-xl sm:text-2xl text-[#641B2E] mb-2 group-hover:scale-105 transition-subtle" />
          <h3 className="text-xs sm:text-base font-bold font-heading text-[#3B101D] leading-snug">Add New Service</h3>
          <p className="text-[#252126]/65 text-[10.5px] sm:text-xs mt-0.5 leading-snug">Publish packages & photos</p>
        </Link>

        <Link
          to="/vendor/services"
          className="bg-white rounded-2xl p-3 sm:p-5 shadow-sm border border-[#E8D5B5]/70 hover:shadow-md hover:border-[#C9A45C] transition-subtle group min-w-0"
        >
          <FaList className="text-xl sm:text-2xl text-[#C9A45C] mb-2 group-hover:scale-105 transition-subtle" />
          <h3 className="text-xs sm:text-base font-bold font-heading text-[#3B101D] leading-snug">Manage Services</h3>
          <p className="text-[#252126]/65 text-[10.5px] sm:text-xs mt-0.5 leading-snug">Edit prices & add-ons</p>
        </Link>

        <Link
          to="/vendor/bookings"
          className="bg-white rounded-2xl p-3 sm:p-5 shadow-sm border border-[#E8D5B5]/70 hover:shadow-md hover:border-[#C9A45C] transition-subtle group min-w-0"
        >
          <FaCalendarCheck className="text-xl sm:text-2xl text-[#641B2E] mb-2 group-hover:scale-105 transition-subtle" />
          <h3 className="text-xs sm:text-base font-bold font-heading text-[#3B101D] leading-snug">Booking Requests</h3>
          <p className="text-[#252126]/65 text-[10.5px] sm:text-xs mt-0.5 leading-snug">Accept or reject requests</p>
        </Link>

        <a
          href="#availability"
          className="bg-white rounded-2xl p-3 sm:p-5 shadow-sm border border-[#E8D5B5]/70 hover:shadow-md hover:border-[#C9A45C] transition-subtle group min-w-0"
        >
          <FaClock className="text-xl sm:text-2xl text-[#C9A45C] mb-2 group-hover:scale-105 transition-subtle" />
          <h3 className="text-xs sm:text-base font-bold font-heading text-[#3B101D] leading-snug">Manage Availability</h3>
          <p className="text-[#252126]/65 text-[10.5px] sm:text-xs mt-0.5 leading-snug">Block offline dates</p>
        </a>
      </div>

      {/* Admin Verification Status Banner */}
      <div className="mb-6 sm:mb-8">
        {verificationStatus === "Verified" && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-emerald-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-emerald-500 text-white flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-sm">
                <FaCheckCircle />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base flex items-center gap-2 text-emerald-900 flex-wrap">
                  Verified Vendor Account <span className="bg-emerald-600 text-white text-[9.5px] sm:text-[10px] px-2 py-0.5 rounded-full uppercase">Active Badge ✓</span>
                </h3>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Your business credentials have been verified by Admin. The <strong>✓ Verified Vendor</strong> badge is displayed on your services and public profile!
                </p>
              </div>
            </div>
          </div>
        )}

        {verificationStatus === "Under Review" && (
          <div className="bg-blue-50 border border-blue-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-blue-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-blue-600 text-white flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-sm">
                <FaClock />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-blue-900">Account Under Review ⏳</h3>
                <p className="text-xs text-blue-700 mt-0.5">
                  Your verification documents have been submitted and are currently being reviewed by our Admin team.
                </p>
              </div>
            </div>
          </div>
        )}

        {verificationStatus === "Pending" && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-amber-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-amber-500 text-white flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-sm">
                <FaExclamationTriangle />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-amber-900">Verification Pending ⚠️</h3>
                <p className="text-xs text-amber-800 mt-0.5">
                  Upload your business proof, Aadhaar, PAN, or GST details to get your official <strong>✓ Verified Vendor</strong> badge.
                </p>
              </div>
            </div>
            <Link
              to="/vendor/edit-profile"
              className="w-full sm:w-auto text-center bg-amber-600 hover:bg-amber-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition shrink-0 shadow-xs touch-target"
            >
              Upload Documents →
            </Link>
          </div>
        )}

        {verificationStatus === "Rejected" && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl sm:rounded-3xl p-4 sm:p-5 text-rose-900 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-rose-600 text-white flex items-center justify-center text-lg sm:text-xl shrink-0 shadow-sm">
                <FaTimesCircle />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-rose-900">Verification Rejected ❌</h3>
                <p className="text-xs text-rose-700 mt-0.5">
                  <strong>Reason:</strong> {currentVendor?.rejectionReason || "Uploaded proof document could not be validated. Please re-upload clear proof."}
                </p>
              </div>
            </div>
            <Link
              to="/vendor/edit-profile"
              className="w-full sm:w-auto text-center bg-rose-600 hover:bg-rose-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition shrink-0 shadow-xs touch-target"
            >
              Resubmit Details →
            </Link>
          </div>
        )}
      </div>

      {/* Profile Completion Checklist & Progress Widget */}
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm border border-[#E8D5B5]/60 mb-6 sm:mb-8">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 border-b border-[#E8D5B5]/40 pb-4 mb-5 sm:mb-6">
          <div>
            <h2 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D] flex items-center gap-2">
              <FaShieldAlt className="text-[#C9A45C]" /> Vendor Profile Completion: {completion.percentage}%
            </h2>
            <p className="text-xs text-[#252126]/70 mt-0.5">
              Complete your profile and upload verification credentials to build trust and increase customer bookings.
            </p>
          </div>

          <Link
            to="/vendor/edit-profile"
            className="w-full sm:w-auto text-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-5 py-2.5 rounded-xl text-xs transition-subtle shadow-md shrink-0 cursor-pointer touch-target"
          >
            Complete Profile →
          </Link>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#FFF8ED] rounded-full h-3 mb-5 sm:mb-6 overflow-hidden border border-[#E8D5B5]/40">
          <div
            className={`h-full transition-all duration-700 rounded-full ${
              completion.percentage >= 80 ? "bg-emerald-600" : completion.percentage >= 50 ? "bg-[#C9A45C]" : "bg-rose-500"
            }`}
            style={{ width: `${completion.percentage}%` }}
          />
        </div>

        {/* Checklist Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 sm:gap-3 text-xs">
          {completion.checklist?.map((item) => (
            <div
              key={item.key}
              className={`p-2.5 sm:p-3 rounded-xl sm:rounded-2xl border flex items-center gap-2 transition-subtle ${
                item.completed
                  ? "bg-emerald-50/60 border-emerald-200 text-emerald-800"
                  : "bg-[#FFF8ED]/30 border-[#E8D5B5]/40 text-[#252126]/50"
              }`}
            >
              {item.completed ? (
                <FaCheck className="text-emerald-600 shrink-0" />
              ) : (
                <span className="w-3.5 h-3.5 rounded-full border border-gray-300 inline-block shrink-0" />
              )}
              <span className="font-semibold truncate text-[11px] sm:text-xs">{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Key Summary Stats (Clean 4-Card Row) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 mb-6 sm:mb-8">
        <StatsCard
          title="My Services"
          value={analytics ? analytics.totalServices : "..."}
          icon={<FaBoxOpen />}
          color="text-[#641B2E]"
        />
        <StatsCard
          title="Pending Requests"
          value={analytics ? analytics.pendingBookings : "..."}
          icon={<FaClock />}
          color="text-amber-600"
        />
        <StatsCard
          title="Confirmed Bookings"
          value={analytics ? analytics.acceptedBookings : "..."}
          icon={<FaCheckCircle />}
          color="text-emerald-600"
        />
        <StatsCard
          title="Total Earnings"
          value={analytics ? `₹${Number(analytics.totalRevenue).toLocaleString("en-IN")}` : "..."}
          icon={<FaMoneyBillWave />}
          color="text-[#3B101D]"
        />
      </div>

      {/* Recharts Analytics Visualization Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 mb-6 sm:mb-8">
        {/* Monthly Performance Chart */}
        <div className="lg:col-span-8 min-w-0 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60">
          <div className="flex items-center justify-between mb-4 sm:mb-6">
            <div>
              <h3 className="text-base sm:text-lg font-bold font-heading text-[#3B101D] flex items-center gap-2">
                <FaChartLine className="text-[#641B2E]" /> Booking Performance & Revenue
              </h3>
              <p className="text-xs text-[#252126]/60 mt-0.5">Monthly breakdown of received bookings</p>
            </div>
          </div>

          <div className="h-64 sm:h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.monthlyData || []}>
                <XAxis dataKey="month" stroke="#9ca3af" fontSize={11} />
                <YAxis stroke="#9ca3af" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#ffffff", borderRadius: "12px", border: "1px solid #E8D5B5", boxShadow: "0 10px 15px -3px rgba(0, 0, 0, 0.05)" }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar dataKey="bookings" fill="#641B2E" radius={[6, 6, 0, 0]} name="Bookings" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Distribution Pie Chart */}
        <div className="lg:col-span-4 min-w-0 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">Status Breakdown</h3>
            <p className="text-xs text-gray-500 mb-4">Distribution of all booking requests</p>
          </div>

          <div className="h-48 sm:h-56 w-full flex items-center justify-center">
            {statusPieData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusPieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={4}
                    dataKey="value"
                  >
                    {statusPieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="text-center text-gray-400 text-xs py-10">No status data yet</div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-gray-100 text-[11px] sm:text-xs">
            <span className="flex items-center gap-1.5 text-gray-600 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"></span> Accepted</span>
            <span className="flex items-center gap-1.5 text-gray-600 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block"></span> Pending</span>
            <span className="flex items-center gap-1.5 text-gray-600 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block"></span> Rejected</span>
            <span className="flex items-center gap-1.5 text-gray-600 font-medium"><span className="w-2.5 h-2.5 rounded-full bg-gray-500 inline-block"></span> Cancelled</span>
          </div>
        </div>
      </div>

      {/* Manage Availability Calendar & Offline Bookings */}
      <div id="availability" className="mb-6 sm:mb-8 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 sm:mb-4">
          <div>
            <h3 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D] flex items-center gap-2">
              <FaCalendarCheck className="text-[#641B2E]" /> Manage Availability & Offline Dates
            </h3>
            <p className="text-xs text-[#252126]/65 mt-0.5">
              Green dates are free. Red (Online) or Orange (Offline) dates are booked. Click any booked date to see details.
            </p>
          </div>
        </div>
        <AvailabilityCalendar
          key={calendarRefreshKey}
          vendorId={currentVendor?._id || authVendor?._id}
          readOnly={true}
          isVendorView={true}
        />
      </div>

      {/* Offline Bookings / Manual Date Blocking Management Section */}
      <div className="mb-6 sm:mb-8">
        <OfflineBookingsSection onBookingChanged={() => setCalendarRefreshKey((k) => k + 1)} />
      </div>

      {/* Recent Bookings Table */}
      <BookingTable />
    </VendorLayout>
  );
};

export default VendorDashboard;