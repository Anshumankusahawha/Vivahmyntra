import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { Link, useNavigate } from "react-router-dom";
import AdminLayout from "../../components/Admin/AdminLayout";
import {
  FaUsers,
  FaStore,
  FaLayerGroup,
  FaCalendarCheck,
  FaClock,
  FaCheckCircle,
  FaTimesCircle,
  FaCreditCard,
  FaShieldAlt,
  FaArrowRight,
  FaUserCheck,
} from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const AdminDashboard = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  const { showToast } = useToast();
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchAdminAnalytics();
  }, [token]);

  const fetchAdminAnalytics = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/analytics", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setAnalytics(res.data.analytics);
      }
    } catch (error) {
      console.error("Admin Analytics Error:", error);
      showToast("Could not load real admin analytics", "error");
    } finally {
      setLoading(false);
    }
  };

  const a = analytics || {};

  const primaryCards = [
    {
      title: "Clients",
      value: a.totalClients || 0,
      sub: "Registered couples & customers",
      textColor: "text-[#641B2E]",
      bgLight: "bg-[#FFF8ED]",
      icon: <FaUsers />,
      link: "/admin/clients",
      cta: "Manage Clients",
    },
    {
      title: "Vendors",
      value: a.totalVendors || 0,
      sub: `${a.approvedVendors || 0} Approved • ${a.pendingVendorApprovals || 0} Pending`,
      textColor: "text-[#641B2E]",
      bgLight: "bg-[#FFF8ED]",
      icon: <FaStore />,
      link: "/admin/vendors",
      cta: "Manage Vendors",
      badge: (a.pendingVendorApprovals || 0) > 0 ? `${a.pendingVendorApprovals} Pending` : null,
    },
    {
      title: "Services",
      value: a.totalServices || 0,
      sub: "Active wedding service listings",
      textColor: "text-[#641B2E]",
      bgLight: "bg-[#FFF8ED]",
      icon: <FaLayerGroup />,
      link: "/admin/services",
      cta: "Manage Services",
    },
    {
      title: "Bookings",
      value: a.totalBookings || 0,
      sub: `${a.pendingBookings || 0} Pending • ₹${Number(a.totalAdvanceRevenue || 0).toLocaleString("en-IN")} Advance`,
      textColor: "text-[#641B2E]",
      bgLight: "bg-[#FFF8ED]",
      icon: <FaCalendarCheck />,
      link: "/admin/bookings",
      cta: "Monitor Bookings",
    },
  ];

  return (
    <AdminLayout title="Admin Dashboard" subtitle="Clear overview of Clients, Vendors, Services, and Bookings">
      {/* Pending Action Alerts */}
      {((a.pendingVendorApprovals || 0) > 0 || (a.pendingPaymentVerifications || 0) > 0) && (
        <div className="mb-6 bg-[#FFF8ED] border border-[#C9A45C] rounded-2xl p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-[#641B2E] text-[#C9A45C] flex items-center justify-center text-lg shrink-0">
              <FaShieldAlt />
            </span>
            <div>
              <h2 className="text-sm font-bold text-[#3B101D]">Pending Admin Approvals</h2>
              <p className="text-xs text-[#252126]/75">
                Review pending vendor accounts and UPI advance payment proofs promptly.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            {(a.pendingVendorApprovals || 0) > 0 && (
              <Link
                to="/admin/vendors?tab=pending"
                className="flex-1 sm:flex-initial text-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-4 py-2 rounded-xl text-xs transition"
              >
                {a.pendingVendorApprovals} Vendor Approval{a.pendingVendorApprovals > 1 ? "s" : ""} →
              </Link>
            )}
            {(a.pendingPaymentVerifications || 0) > 0 && (
              <Link
                to="/admin/payments?status=Verification+Pending"
                className="flex-1 sm:flex-initial text-center bg-amber-600 hover:bg-amber-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition"
              >
                {a.pendingPaymentVerifications} Payment Verification{a.pendingPaymentVerifications > 1 ? "s" : ""} →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* 1. CLEAN 4-CARD SEPARATION: Clients, Vendors, Services, Bookings */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {primaryCards.map((card, idx) => (
          <div
            key={idx}
            onClick={() => navigate(card.link)}
            className="bg-white p-5 rounded-2xl border border-[#E8D5B5]/80 shadow-xs hover:shadow-md hover:border-[#C9A45C] transition-all cursor-pointer flex flex-col justify-between group relative"
          >
            <div className="flex items-center justify-between mb-3">
              <span className={`p-2.5 rounded-xl text-base border border-[#C9A45C]/30 ${card.bgLight} ${card.textColor}`}>
                {card.icon}
              </span>
              {card.badge ? (
                <span className="text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 px-2.5 py-0.5 rounded-full">
                  {card.badge}
                </span>
              ) : (
                <FaArrowRight className="text-slate-300 group-hover:text-[#641B2E] group-hover:translate-x-0.5 transition-all text-xs" />
              )}
            </div>

            <div>
              <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                {card.title}
              </p>
              <p className="text-2xl sm:text-3xl font-black font-heading text-[#3B101D] mt-0.5">
                {loading ? "..." : card.value}
              </p>
              <p className="text-xs text-slate-500 font-medium mt-1">
                {card.sub}
              </p>
              <span className="inline-block text-[11px] font-bold text-[#641B2E] mt-2.5 group-hover:underline">
                {card.cta} →
              </span>
            </div>
          </div>
        ))}
      </div>

      {/* 2. RECENT REGISTRATIONS (Clients & Vendors) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Latest Clients */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <FaUsers className="text-[#641B2E]" /> Recent Client Registrations
            </h3>
            <Link to="/admin/clients" className="text-xs font-bold text-[#641B2E] hover:text-[#3B101D] hover:underline">
              View All Clients →
            </Link>
          </div>

          {!a.recentClients || a.recentClients.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No recent clients found.</p>
          ) : (
            <div className="space-y-2.5">
              {a.recentClients.map((client) => (
                <div
                  key={client._id}
                  className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 flex items-center justify-between gap-2 text-xs hover:bg-[#FFF8ED]/30 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center font-bold text-xs shrink-0">
                      {(client.name || "C").charAt(0).toUpperCase()}
                    </span>
                    <div className="min-w-0">
                      <span className="font-bold text-slate-900 block truncate">{client.name}</span>
                      <span className="text-[11px] text-slate-500 block truncate">{client.email}</span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      Auto-Active
                    </span>
                    <span className="text-[10px] text-slate-400 block mt-0.5">
                      {new Date(client.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Latest Vendors */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <FaStore className="text-[#641B2E]" /> Recent Vendor Sign-ups
            </h3>
            <Link to="/admin/vendors" className="text-xs font-bold text-[#641B2E] hover:text-[#3B101D] hover:underline">
              Manage Vendors →
            </Link>
          </div>

          {!a.recentVendors || a.recentVendors.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">No recent vendors found.</p>
          ) : (
            <div className="space-y-2.5">
              {a.recentVendors.map((vendor) => {
                const isApproved = vendor.vendorStatus === "Approved" || vendor.verificationStatus === "Verified";
                return (
                  <div
                    key={vendor._id}
                    className="p-3 bg-slate-50/80 rounded-xl border border-slate-100 flex items-center justify-between gap-2 text-xs hover:bg-[#FFF8ED]/30 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-7 h-7 rounded-lg bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center font-bold text-xs shrink-0">
                        <FaStore />
                      </span>
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 block truncate">{vendor.businessName || vendor.name}</span>
                        <span className="text-[11px] text-slate-500 block truncate">
                          {vendor.category || "Wedding Service"} • {vendor.city || "India"}
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                          isApproved
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {isApproved ? "Approved ✓" : "Pending Review"}
                      </span>
                      <span className="text-[10px] text-slate-400 block mt-0.5">
                        {new Date(vendor.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* 3. RECENT BOOKINGS MONITORING FEED */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <FaCalendarCheck className="text-[#641B2E] shrink-0" /> Recent Booking Transactions
            </h3>
            <p className="text-[11px] text-slate-400">Live platform-wide bookings feed with vendor response tracking</p>
          </div>
          <Link to="/admin/bookings" className="text-xs font-bold text-[#641B2E] hover:text-[#3B101D] hover:underline shrink-0">
            View All Platform Bookings →
          </Link>
        </div>

        {!a.recentBookings || a.recentBookings.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">No platform bookings recorded yet.</p>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="block md:hidden space-y-3">
              {a.recentBookings.map((b) => (
                <div
                  key={b._id}
                  className="bg-slate-50/80 rounded-xl border border-slate-100 p-3.5 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">
                        {b.service?.title || (b.bookingType === "Offline" ? "Offline Date Block" : "Wedding Package")}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        Client: {b.customerName}
                      </p>
                    </div>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                        b.status === "Accepted" || b.status === "Confirmed" || b.status === "Advance Paid"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : b.status === "Rejected"
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-amber-50 text-amber-700 border border-amber-200"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-600 space-y-0.5">
                    <p>
                      <span className="text-slate-400 font-medium">Vendor: </span>
                      {b.vendor?.businessName || b.vendor?.name || "Assigned Vendor"}
                    </p>
                    <p>
                      <span className="text-slate-400 font-medium">Date: </span>
                      <strong className="text-[#641B2E]">
                        {new Date(b.eventDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </strong>
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {b.bookingType || "Online"}
                    </span>
                    <span className="font-black text-[#641B2E]">
                      ₹{Number(b.totalAmount || b.service?.price || 0).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FFF8ED]/50 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                    <th className="py-2.5 px-3">Service</th>
                    <th className="py-2.5 px-3">Customer</th>
                    <th className="py-2.5 px-3">Vendor</th>
                    <th className="py-2.5 px-3">Event Date</th>
                    <th className="py-2.5 px-3 text-center">Type</th>
                    <th className="py-2.5 px-3 text-center">Vendor Response</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {a.recentBookings.map((b) => (
                    <tr key={b._id} className="hover:bg-[#FFF8ED]/30 transition">
                      <td className="py-2.5 px-3 font-bold text-slate-900">
                        {b.service?.title || (b.bookingType === "Offline" ? "Offline Date Block" : "Wedding Package")}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-700">{b.customerName}</td>
                      <td className="py-2.5 px-3 text-slate-600 font-medium">
                        {b.vendor?.businessName || b.vendor?.name || "Assigned Vendor"}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-[#641B2E] font-bold">
                        {new Date(b.eventDate).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {b.bookingType || "Online"}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            b.status === "Accepted" || b.status === "Confirmed" || b.status === "Advance Paid"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : b.status === "Rejected"
                              ? "bg-rose-50 text-rose-700 border border-rose-200"
                              : "bg-amber-50 text-amber-700 border border-amber-200"
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-right font-black text-[#641B2E] whitespace-nowrap">
                        ₹{Number(b.totalAmount || b.service?.price || 0).toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
};

export default AdminDashboard;
