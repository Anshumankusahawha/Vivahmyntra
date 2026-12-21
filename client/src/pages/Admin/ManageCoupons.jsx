import React, { useCallback, useEffect, useState } from "react";
import AdminLayout from "../../components/Admin/AdminLayout";
import API from "../../services/api";
import { useToast } from "../../context/ToastContext";
import {
  FaCheckCircle,
  FaClock,
  FaSearch,
  FaSync,
  FaTag,
  FaTimesCircle,
} from "react-icons/fa";

const STATUS_TABS = [
  { key: "All", label: "All Records" },
  { key: "REDEEMED", label: "Redeemed" },
  { key: "VERIFICATION_PENDING", label: "Pending Verification" },
  { key: "RESERVED", label: "Reserved" },
  { key: "RELEASED", label: "Released" },
  { key: "EXPIRED", label: "Expired" },
];

const REDEMPTION_BADGE = {
  REDEEMED: "bg-emerald-50 text-emerald-800 border-emerald-200",
  VERIFICATION_PENDING: "bg-amber-50 text-amber-800 border-amber-200",
  RESERVED: "bg-blue-50 text-blue-800 border-blue-200",
  RELEASED: "bg-slate-100 text-slate-700 border-slate-200",
  EXPIRED: "bg-rose-50 text-rose-700 border-rose-200",
};

const ManageCoupons = () => {
  const { showToast } = useToast();
  const [coupons, setCoupons] = useState([]);
  const [redemptions, setRedemptions] = useState([]);
  const [stats, setStats] = useState({
    totalRecords: 0,
    reservedCount: 0,
    verificationPendingCount: 0,
    redeemedCount: 0,
    releasedCount: 0,
    expiredCount: 0,
    totalDiscountRedeemed: 0,
  });
  const [statusFilter, setStatusFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [cleanupLoading, setCleanupLoading] = useState(false);

  const fetchData = useCallback(async (overrideSearch = searchQuery) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "All") params.append("status", statusFilter);
      if (overrideSearch.trim()) params.append("search", overrideSearch.trim());

      const [couponRes, redRes] = await Promise.all([
        API.get("/admin/coupons"),
        API.get(`/admin/coupons/redemptions?${params.toString()}`),
      ]);

      if (couponRes.data.success) {
        setCoupons(couponRes.data.coupons || []);
      }
      if (redRes.data.success) {
        setRedemptions(redRes.data.redemptions || []);
        if (redRes.data.stats) setStats(redRes.data.stats);
      }
    } catch (error) {
      console.error("Failed to fetch coupon data:", error);
      showToast(error.response?.data?.message || "Failed to load coupon usage records", "error");
    } finally {
      setLoading(false);
    }
  }, [statusFilter, searchQuery, showToast]);

  useEffect(() => {
    fetchData("");
  }, [statusFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchData(searchQuery);
  };

  const handleCleanupExpired = async () => {
    try {
      setCleanupLoading(true);
      const res = await API.post("/admin/coupons/expire-stale");
      if (res.data.success) {
        showToast(res.data.message || "Expired reservations released.", "success");
        fetchData(searchQuery);
      }
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to release expired holds", "error");
    } finally {
      setCleanupLoading(false);
    }
  };

  const formatDateTime = (val) => {
    if (!val) return "—";
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <AdminLayout
      title="Coupons & First-Time Offer Usage"
      subtitle="Track coupon reservations, verification locks, permanent redemptions, and released holds"
    >
      {/* Active Coupon Definitions */}
      {coupons.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          {coupons.map((c) => (
            <div
              key={c._id || c.code}
              className="bg-white rounded-2xl border border-[#E8D5B5] p-5 shadow-xs flex flex-col justify-between gap-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-mono font-black text-base text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/50 px-3 py-1 rounded-full">
                    <FaTag className="text-[#C9A45C] text-xs" /> {c.code}
                  </span>
                  <p className="text-xs text-slate-600 mt-2">{c.description}</p>
                </div>
                <span
                  className={`text-[10px] font-bold uppercase px-2.5 py-1 rounded-full border shrink-0 ${
                    c.isActive
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-slate-100 text-slate-600 border-slate-200"
                  }`}
                >
                  {c.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 uppercase font-bold block text-[10px]">Discount</span>
                  <span className="font-bold text-slate-900">₹{c.discountAmount} (Advance)</span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block text-[10px]">Min Advance</span>
                  <span className="font-bold text-slate-900">
                    {c.minAdvanceExclusive !== false ? `> ₹${c.minAdvanceAmount}` : `≥ ₹${c.minAdvanceAmount}`}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-bold block text-[10px]">Limit</span>
                  <span className="font-bold text-slate-900">1 / Customer</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Redeemed</p>
          <p className="text-2xl font-black text-emerald-600 mt-1">{stats.redeemedCount}</p>
        </div>
        <div className="bg-amber-50/70 p-4 rounded-2xl border border-amber-200 shadow-xs">
          <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">Pending Verify</p>
          <p className="text-2xl font-black text-amber-700 mt-1">{stats.verificationPendingCount}</p>
        </div>
        <div className="bg-blue-50/60 p-4 rounded-2xl border border-blue-200 shadow-xs">
          <p className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">Reserved</p>
          <p className="text-2xl font-black text-blue-700 mt-1">{stats.reservedCount}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Released / Expired</p>
          <p className="text-2xl font-black text-slate-700 mt-1">
            {stats.releasedCount + stats.expiredCount}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Discount</p>
          <p className="text-2xl font-black text-[#641B2E] mt-1">
            ₹{Number(stats.totalDiscountRedeemed || 0).toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 mb-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                  statusFilter === tab.key
                    ? "bg-[#641B2E] text-white shadow-sm"
                    : "bg-slate-50 text-slate-600 hover:bg-[#FFF8ED] hover:text-[#641B2E] border border-slate-200"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleCleanupExpired}
            disabled={cleanupLoading}
            className="px-3.5 py-2 rounded-xl bg-[#FFF8ED] hover:bg-[#E8D5B5]/50 text-[#641B2E] border border-[#C9A45C]/60 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            <FaSync className={cleanupLoading ? "animate-spin" : ""} /> Release Expired Holds
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative w-full sm:w-96">
            <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customer name, customer ID, booking ID, code..."
              className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition min-h-[40px]"
            />
          </div>
          <div className="flex items-center gap-2 justify-between sm:justify-end">
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#641B2E] text-white text-xs font-bold hover:bg-[#3B101D] transition cursor-pointer min-h-[40px]"
            >
              Search
            </button>
            <span className="text-xs font-bold text-slate-500">
              Showing {redemptions.length} record(s)
            </span>
          </div>
        </form>
      </div>

      {/* Redemption Records Table (NO sensitive payment proof fields exposed) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading coupon usage records...</div>
        ) : redemptions.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            No coupon usage records found yet.
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="block lg:hidden p-3.5 space-y-3">
              {redemptions.map((rec) => (
                <div
                  key={rec._id}
                  className="p-4 bg-slate-50/70 rounded-2xl border border-slate-200 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="font-mono font-black text-[#641B2E] block">{rec.couponCode}</span>
                      <span className="font-bold text-slate-900 block">{rec.customerName}</span>
                      <span className="font-mono text-[10px] text-slate-500 block break-all">
                        ID: {rec.customerId}
                      </span>
                    </div>
                    <span
                      className={`text-[10px] font-black uppercase px-2 py-1 rounded-full border shrink-0 ${
                        REDEMPTION_BADGE[rec.redemptionStatus] || "bg-slate-100 text-slate-700 border-slate-200"
                      }`}
                    >
                      {rec.redemptionStatus}
                    </span>
                  </div>
                  <div className="bg-white p-3 rounded-xl border border-slate-100 space-y-1">
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Booking ID:</span>
                      <span className="font-mono text-slate-800 break-all">{rec.bookingId}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Original Advance:</span>
                      <span className="font-semibold">₹{Number(rec.originalAdvanceAmount || 0).toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Discount:</span>
                      <span className="font-bold text-emerald-700">−₹{Number(rec.discountAmount || 0).toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Final Advance Paid:</span>
                      <span className="font-black text-[#641B2E]">₹{Number(rec.finalAdvanceAmount || 0).toLocaleString("en-IN")}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Payment Status:</span>
                      <span className="font-semibold text-slate-800">{rec.paymentVerificationStatus}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-400">Redemption Date:</span>
                      <span className="text-slate-600">{formatDateTime(rec.redeemedAt)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FFF8ED]/70 border-b border-slate-200 text-[11px] font-extrabold text-slate-600 uppercase tracking-wider">
                    <th className="py-3.5 px-4">Customer</th>
                    <th className="py-3.5 px-4">Coupon</th>
                    <th className="py-3.5 px-4">Booking ID</th>
                    <th className="py-3.5 px-4 text-right">Original Adv.</th>
                    <th className="py-3.5 px-4 text-right">Discount</th>
                    <th className="py-3.5 px-4 text-right">Final Adv.</th>
                    <th className="py-3.5 px-4 text-center">Redemption Status</th>
                    <th className="py-3.5 px-4 text-center">Payment Status</th>
                    <th className="py-3.5 px-4">Redemption Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {redemptions.map((rec) => (
                    <tr key={rec._id} className="hover:bg-[#FFF8ED]/30 transition">
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-slate-900">{rec.customerName}</p>
                        <p className="font-mono text-[10px] text-slate-500">{rec.customerId}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="font-mono font-bold text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/40 px-2 py-0.5 rounded-full">
                          {rec.couponCode}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-[11px] text-slate-700">
                        {rec.bookingId}
                      </td>
                      <td className="py-3.5 px-4 text-right font-semibold text-slate-700">
                        ₹{Number(rec.originalAdvanceAmount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-emerald-700">
                        −₹{Number(rec.discountAmount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-right font-black text-[#641B2E]">
                        ₹{Number(rec.finalAdvanceAmount || 0).toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-4 text-center whitespace-nowrap">
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-1 rounded-full inline-flex items-center gap-1 border ${
                            REDEMPTION_BADGE[rec.redemptionStatus] || "bg-slate-100 text-slate-700 border-slate-200"
                          }`}
                        >
                          {rec.redemptionStatus === "REDEEMED" ? (
                            <FaCheckCircle />
                          ) : rec.redemptionStatus === "VERIFICATION_PENDING" || rec.redemptionStatus === "RESERVED" ? (
                            <FaClock />
                          ) : (
                            <FaTimesCircle />
                          )}
                          {rec.redemptionStatus}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-slate-700 whitespace-nowrap">
                        {rec.paymentVerificationStatus}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {formatDateTime(rec.redeemedAt)}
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

export default ManageCoupons;
