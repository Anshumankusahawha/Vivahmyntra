import React, { useEffect, useState } from "react";
import API from "../../services/api";
import AdminLayout from "../../components/Admin/AdminLayout";
import { useToast } from "../../context/ToastContext";

const AdminReports = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchAnalytics();
  }, [token]);

  const fetchAnalytics = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/analytics", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setAnalytics(res.data.analytics);
      }
    } catch (error) {
      showToast("Failed to fetch analytics", "error");
    } finally {
      setLoading(false);
    }
  };

  const a = analytics || {};

  return (
    <AdminLayout title="Reports & Performance Analytics" subtitle="Comprehensive platform health, booking fulfillment rates, and marketplace statistics">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <h4 className="text-[11px] sm:text-xs font-black uppercase text-slate-400 tracking-wider mb-2">Marketplace Size</h4>
          <p className="text-2xl sm:text-3xl font-black text-slate-900">{Number(a.totalClients || 0) + Number(a.totalVendors || 0)}</p>
          <p className="text-xs text-slate-500 mt-1">
            {a.totalClients || 0} Couples • {a.totalVendors || 0} Partner Vendors
          </p>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <h4 className="text-[11px] sm:text-xs font-black uppercase text-slate-400 tracking-wider mb-2">Booking Fulfillment Rate</h4>
          <p className="text-2xl sm:text-3xl font-black text-emerald-600">
            {a.totalBookings ? Math.round(((a.acceptedBookings || 0) / a.totalBookings) * 100) : 0}%
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {a.acceptedBookings || 0} Accepted of {a.totalBookings || 0} Total Requests
          </p>
        </div>

        <div className="bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/80 shadow-xs">
          <h4 className="text-[11px] sm:text-xs font-black uppercase text-slate-400 tracking-wider mb-2">Total Estimated GMV</h4>
          <p className="text-2xl sm:text-3xl font-black text-[#641B2E]">
            ₹{Number(a.totalRevenue || 0).toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            ₹{Number(a.totalAdvanceRevenue || 0).toLocaleString("en-IN")} collected in advance deposits
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs">
        <h3 className="text-base font-extrabold text-slate-900 mb-2 font-heading">Platform Summary Report</h3>
        <p className="text-xs text-slate-500 mb-6">
          Aggregated live reporting across all verified vendor businesses, customer inquiries, and transaction settlements.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 text-xs">
          <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold block text-[11px]">Online Requests</span>
            <span className="text-base sm:text-lg font-black text-slate-900 block mt-1">{a.onlineBookings || 0}</span>
          </div>

          <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold block text-[11px]">Offline Date Blocks</span>
            <span className="text-base sm:text-lg font-black text-slate-900 block mt-1">{a.offlineBookings || 0}</span>
          </div>

          <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold block text-[11px]">Pending Inquiries</span>
            <span className="text-base sm:text-lg font-black text-amber-600 block mt-1">{a.pendingBookings || 0}</span>
          </div>

          <div className="p-3.5 sm:p-4 bg-slate-50 rounded-xl border border-slate-100">
            <span className="text-slate-400 font-bold block text-[11px]">Active Services Listed</span>
            <span className="text-base sm:text-lg font-black text-[#641B2E] block mt-1">{a.totalServices || 0}</span>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
};

export default AdminReports;
