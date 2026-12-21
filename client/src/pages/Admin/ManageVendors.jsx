import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { useSearchParams, useLocation } from "react-router-dom";
import AdminLayout from "../../components/Admin/AdminLayout";
import {
  FaStore,
  FaShieldAlt,
  FaCheckCircle,
  FaTimesCircle,
  FaClock,
  FaSearch,
  FaEye,
  FaIdCard,
  FaExternalLinkAlt,
  FaTimes,
  FaStar,
  FaBan,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const ManageVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [stats, setStats] = useState({
    totalVendors: 0,
    pendingVendors: 0,
    approvedVendors: 0,
    rejectedVendors: 0,
  });
  const [loading, setLoading] = useState(true);

  // Tab & Search State
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const initialTab =
    searchParams.get("tab") ||
    (location.pathname.includes("vendor-verification") ? "pending" : "all");
  const [activeTab, setActiveTab] = useState(initialTab); // "all", "pending", "approved", "rejected"

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab) {
      setActiveTab(paramTab);
    } else if (location.pathname.includes("vendor-verification")) {
      setActiveTab("pending");
    }
  }, [searchParams, location.pathname]);
  const [searchQuery, setSearchQuery] = useState("");

  // Inspection Modal State
  const [inspectModalOpen, setInspectModalOpen] = useState(false);
  const [inspectVendor, setInspectVendor] = useState(null);
  const [inspectLoading, setInspectLoading] = useState(false);
  const [rejectionInput, setRejectionInput] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  // Block Modal State
  const [blockModalVendor, setBlockModalVendor] = useState(null);
  const [blockReasonInput, setBlockReasonInput] = useState("");

  const { showToast } = useToast();
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchVendors();
  }, [token, activeTab]);

  const fetchVendors = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (activeTab !== "all") params.append("status", activeTab);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());

      const res = await API.get(`/admin/vendors?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        setVendors(res.data.vendors || []);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (error) {
      console.error("Fetch vendors error:", error);
      showToast("Failed to fetch vendors", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSearchParams(tab === "all" ? {} : { tab });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchVendors();
  };

  const handleOpenInspectModal = async (vendorId) => {
    try {
      setInspectLoading(true);
      setInspectModalOpen(true);
      const res = await API.get(`/admin/vendors/${vendorId}/details`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setInspectVendor(res.data.vendor);
        setRejectionInput(res.data.vendor.rejectionReason || "");
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to fetch vendor details", "error");
    } finally {
      setInspectLoading(false);
    }
  };

  const handleVerificationChange = async (vendorId, status, customReason = "") => {
    try {
      setActionLoading(true);
      const res = await API.put(
        `/admin/vendors/${vendorId}/verify`,
        { status, rejectionReason: customReason },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        const actionLabel = status === "Approved" || status === "Verified" ? "Approved" : "Rejected";
        showToast(`Vendor ${actionLabel} successfully!`, "success");
        setInspectModalOpen(false);
        fetchVendors();
      }
    } catch (error) {
      console.error(error);
      showToast(error.response?.data?.message || "Failed to update vendor verification", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleBlock = async (vendor, forceUnblock = false) => {
    try {
      setActionLoading(true);
      const newBlockedState = forceUnblock ? false : !vendor.isBlocked;
      const res = await API.put(
        `/admin/vendors/${vendor._id}/block`,
        { isBlocked: newBlockedState, blockReason: blockReasonInput },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        showToast(res.data.message, "success");
        setBlockModalVendor(null);
        setBlockReasonInput("");
        fetchVendors();
      }
    } catch (error) {
      console.error("Toggle block error:", error);
      showToast("Failed to update vendor block status", "error");
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleFeatured = async (vendorId) => {
    try {
      const res = await API.put(
        `/admin/vendors/${vendorId}/featured`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        showToast(res.data.message, "success");
        setVendors((prev) =>
          prev.map((v) => (v._id === vendorId ? { ...v, isFeatured: res.data.isFeatured } : v))
        );
      }
    } catch (error) {
      showToast("Failed to toggle featured status", "error");
    }
  };

  return (
    <AdminLayout title="Vendor Management" subtitle="Manage vendor registrations, verification badges, and profiles">
      {/* 1. TOP STATS CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <button
          onClick={() => handleTabChange("all")}
          className={`p-3.5 sm:p-5 rounded-2xl border text-left transition cursor-pointer min-h-[44px] ${
            activeTab === "all" ? "bg-[#FFF8ED] border-[#C9A45C] shadow-xs" : "bg-white border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">Total Vendors</span>
            <span className="p-2 sm:p-2.5 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded-xl text-sm sm:text-base">
              <FaStore />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-slate-900 mt-2">{stats.totalVendors}</p>
        </button>

        <button
          onClick={() => handleTabChange("pending")}
          className={`p-3.5 sm:p-5 rounded-2xl border text-left transition cursor-pointer min-h-[44px] ${
            activeTab === "pending" ? "bg-amber-50 border-amber-300 shadow-xs" : "bg-white border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">Pending Approval</span>
            <span className="p-2 sm:p-2.5 bg-amber-100 text-amber-700 rounded-xl text-sm sm:text-base">
              <FaClock />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-amber-600 mt-2">{stats.pendingVendors}</p>
          <span className="text-[10px] text-amber-700 font-semibold hidden sm:inline">Requires review</span>
        </button>

        <button
          onClick={() => handleTabChange("approved")}
          className={`p-3.5 sm:p-5 rounded-2xl border text-left transition cursor-pointer min-h-[44px] ${
            activeTab === "approved" ? "bg-emerald-50 border-emerald-300 shadow-xs" : "bg-white border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">Approved Vendors</span>
            <span className="p-2 sm:p-2.5 bg-emerald-100 text-emerald-700 rounded-xl text-sm sm:text-base">
              <FaCheckCircle />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-emerald-600 mt-2">{stats.approvedVendors}</p>
          <span className="text-[10px] text-emerald-700 font-semibold hidden sm:inline">Live on marketplace</span>
        </button>

        <button
          onClick={() => handleTabChange("rejected")}
          className={`p-3.5 sm:p-5 rounded-2xl border text-left transition cursor-pointer min-h-[44px] ${
            activeTab === "rejected" ? "bg-rose-50 border-rose-300 shadow-xs" : "bg-white border-slate-200/80 hover:border-slate-300"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wider">Rejected</span>
            <span className="p-2 sm:p-2.5 bg-rose-100 text-rose-700 rounded-xl text-sm sm:text-base">
              <FaTimesCircle />
            </span>
          </div>
          <p className="text-xl sm:text-2xl font-black text-rose-600 mt-2">{stats.rejectedVendors}</p>
          <span className="text-[10px] text-rose-700 font-semibold hidden sm:inline">Access restricted</span>
        </button>
      </div>

      {/* 2. TABS & SEARCH BAR */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 mb-6 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-auto overflow-x-auto scrollbar-none">
          {[
            { id: "all", label: "All Vendors" },
            { id: "pending", label: "Pending Approval" },
            { id: "approved", label: "Approved" },
            { id: "rejected", label: "Rejected" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`px-3 py-2 sm:py-1.5 rounded-lg text-xs font-bold transition whitespace-nowrap cursor-pointer min-h-[36px] ${
                activeTab === tab.id
                  ? "bg-[#641B2E] text-white shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search business, owner, city, phone..."
            className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition min-h-[40px]"
          />
        </form>
      </div>

      {/* 3. VENDORS DUAL VIEW (Mobile Cards + Desktop Table) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            <FaClock className="text-3xl text-slate-300 mx-auto mb-2 animate-spin" />
            Loading vendors...
          </div>
        ) : vendors.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            <FaStore className="text-4xl text-slate-300 mx-auto mb-2" />
            No vendors found in this category.
          </div>
        ) : (
          <>
            {/* Mobile Card View (< md) */}
            <div className="block md:hidden p-3.5 space-y-3.5">
              {vendors.map((vendor) => {
                const isVerified =
                  vendor.verificationStatus === "Verified" || vendor.vendorStatus === "Approved";
                const isPending =
                  vendor.vendorStatus === "Pending" ||
                  vendor.verificationStatus === "Pending" ||
                  vendor.verificationStatus === "Under Review";
                const isRejected =
                  vendor.vendorStatus === "Rejected" || vendor.verificationStatus === "Rejected";
                const isBlocked = vendor.isBlocked === true;

                return (
                  <div
                    key={vendor._id}
                    className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-xl bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-sm font-black shrink-0">
                          <FaStore />
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm truncate">
                            {vendor.businessName || vendor.name}
                          </h4>
                          <p className="text-[11px] text-[#641B2E] font-semibold truncate">
                            {vendor.category || "Wedding Services"}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(vendor._id)}
                        className={`p-1.5 rounded-lg text-xs transition shrink-0 min-h-[36px] min-w-[36px] flex items-center justify-center ${
                          vendor.isFeatured
                            ? "bg-[#FFF8ED] text-[#C9A45C] border border-[#C9A45C]/50"
                            : "bg-slate-100 text-slate-400 hover:text-[#C9A45C]"
                        }`}
                        title={vendor.isFeatured ? "Featured" : "Make Featured"}
                      >
                        <FaStar />
                      </button>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-slate-100 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Owner:</span>
                        <span className="font-semibold text-slate-800">{vendor.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Contact:</span>
                        <span className="font-mono text-slate-700">{vendor.phone}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Location:</span>
                        <span className="text-slate-700">{vendor.city || vendor.location?.district?.name || "N/A"}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs pt-1">
                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full inline-flex items-center gap-1 border ${
                          isVerified
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : isRejected
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        {isVerified && <FaCheckCircle className="text-[10px]" />}
                        {isRejected && <FaTimesCircle className="text-[10px]" />}
                        {isPending && <FaClock className="text-[10px]" />}
                        {isVerified ? "Verified ✓" : isRejected ? "Rejected" : "Pending"}
                      </span>

                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                          isBlocked ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        {isBlocked ? "Blocked" : "Active"}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-2 border-t border-slate-200/60">
                      <button
                        type="button"
                        onClick={() => handleOpenInspectModal(vendor._id)}
                        className="flex-1 bg-white hover:bg-[#FFF8ED] text-slate-800 hover:text-[#641B2E] border border-slate-200 font-bold px-3 py-2 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
                      >
                        <FaEye /> View Details
                      </button>

                      {isBlocked ? (
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(vendor, true)}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-3 py-2 rounded-xl text-xs transition border border-emerald-200 cursor-pointer min-h-[40px]"
                        >
                          Unblock
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setBlockModalVendor(vendor)}
                          className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-3 py-2 rounded-xl text-xs transition border border-rose-200 cursor-pointer min-h-[40px]"
                        >
                          Block
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FFF8ED]/50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Vendor / Business</th>
                    <th className="py-3 px-4">Owner Name</th>
                    <th className="py-3 px-4">Contact</th>
                    <th className="py-3 px-4">City / Location</th>
                    <th className="py-3 px-4 text-center">Featured</th>
                    <th className="py-3 px-4 text-center">Verification Status</th>
                    <th className="py-3 px-4 text-center">Account Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {vendors.map((vendor) => {
                    const isVerified =
                      vendor.verificationStatus === "Verified" || vendor.vendorStatus === "Approved";
                    const isPending =
                      vendor.vendorStatus === "Pending" ||
                      vendor.verificationStatus === "Pending" ||
                      vendor.verificationStatus === "Under Review";
                    const isRejected =
                      vendor.vendorStatus === "Rejected" || vendor.verificationStatus === "Rejected";
                    const isBlocked = vendor.isBlocked === true;

                    return (
                      <tr key={vendor._id} className="hover:bg-[#FFF8ED]/30 transition">
                        {/* Business Name */}
                        <td className="py-3 px-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-xs font-black shrink-0">
                              <FaStore />
                            </span>
                            <div>
                              <span className="block font-bold">{vendor.businessName || vendor.name}</span>
                              <span className="text-[10px] text-[#641B2E] font-semibold">{vendor.category || "Wedding Services"}</span>
                            </div>
                          </div>
                        </td>

                        {/* Owner Name */}
                        <td className="py-3 px-4 font-semibold text-slate-800">{vendor.name}</td>

                        {/* Contact */}
                        <td className="py-3 px-4 text-slate-600">
                          <div className="truncate max-w-[150px]" title={vendor.email}>{vendor.email}</div>
                          <div className="text-[11px] text-slate-400 font-mono">{vendor.phone}</div>
                        </td>

                        {/* City */}
                        <td className="py-3 px-4 text-slate-600">
                          <span className="flex items-center gap-1 font-medium">
                            <FaMapMarkerAlt className="text-slate-400 text-[10px]" />
                            {vendor.city || vendor.location?.district?.name || "N/A"}
                          </span>
                        </td>

                        {/* Featured Toggle */}
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleFeatured(vendor._id)}
                            className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
                              vendor.isFeatured
                                ? "bg-[#FFF8ED] text-[#C9A45C] border border-[#C9A45C]/50"
                                : "bg-slate-100 text-slate-400 hover:text-[#C9A45C]"
                            }`}
                            title={vendor.isFeatured ? "Featured Partner (Click to remove)" : "Promote as Featured"}
                          >
                            <FaStar />
                          </button>
                        </td>

                        {/* Verification Status */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 border ${
                              isVerified
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : isRejected
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-amber-50 text-amber-700 border-amber-200"
                            }`}
                          >
                            {isVerified && <FaCheckCircle className="text-[10px]" />}
                            {isRejected && <FaTimesCircle className="text-[10px]" />}
                            {isPending && <FaClock className="text-[10px]" />}
                            {isVerified ? "Verified ✓" : isRejected ? "Rejected" : "Pending Approval"}
                          </span>
                        </td>

                        {/* Account Blocked/Active */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                              isBlocked ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isBlocked ? "Blocked" : "Active"}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenInspectModal(vendor._id)}
                              className="bg-slate-100 hover:bg-[#FFF8ED] text-slate-700 hover:text-[#641B2E] font-bold px-2.5 py-1.5 rounded-lg text-xs transition flex items-center gap-1 cursor-pointer min-h-[36px]"
                              title="Inspect Profile & Verification Documents"
                            >
                              <FaEye /> View Details
                            </button>

                            {isBlocked ? (
                              <button
                                type="button"
                                onClick={() => handleToggleBlock(vendor, true)}
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2 py-1.5 rounded-lg text-xs transition border border-emerald-200 cursor-pointer min-h-[36px]"
                                title="Unblock Vendor"
                              >
                                Unblock
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setBlockModalVendor(vendor)}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2 py-1.5 rounded-lg text-xs transition border border-rose-200 cursor-pointer min-h-[36px]"
                                title="Block Vendor"
                              >
                                Block
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* 4. VENDOR INSPECT & VERIFICATION MODAL */}
      {inspectModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-3xl w-full p-4 sm:p-6 shadow-2xl relative border border-slate-100 my-auto max-h-[92vh] overflow-y-auto">
            {inspectLoading || !inspectVendor ? (
              <div className="py-16 text-center text-slate-400 text-sm">
                <FaClock className="text-3xl text-slate-300 mx-auto mb-2 animate-spin" />
                Loading vendor proof documents...
              </div>
            ) : (
              <div>
                {/* Modal Header */}
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-4 mb-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[10px] font-black uppercase text-[#641B2E] bg-[#FFF8ED] px-2.5 py-0.5 rounded-full border border-[#C9A45C]/30">
                        {inspectVendor.category || "Wedding Business"}
                      </span>
                      <span
                        className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                          inspectVendor.isVerified
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : inspectVendor.vendorStatus === "Rejected"
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-amber-50 text-amber-700 border-amber-200"
                        }`}
                      >
                        Status: {inspectVendor.vendorStatus || inspectVendor.verificationStatus}
                      </span>
                    </div>
                    <h3 className="text-lg sm:text-xl font-heading font-black text-slate-900 break-words">
                      {inspectVendor.businessName || inspectVendor.name}
                    </h3>
                    <p className="text-xs text-slate-500 font-medium break-words">Owner: {inspectVendor.name} • {inspectVendor.email}</p>
                  </div>

                  <button
                    onClick={() => setInspectModalOpen(false)}
                    className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg cursor-pointer shrink-0"
                    aria-label="Close modal"
                  >
                    <FaTimes />
                  </button>
                </div>

                {/* Business Details Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs mb-5">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Phone</span>
                    <span className="font-semibold text-slate-800">{inspectVendor.phone || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">WhatsApp</span>
                    <span className="font-semibold text-slate-800">{inspectVendor.whatsappNumber || "N/A"}</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Experience</span>
                    <span className="font-semibold text-slate-800">{inspectVendor.experienceYears || 0} Years</span>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">City / State</span>
                    <span className="font-semibold text-slate-800">{inspectVendor.city || inspectVendor.location?.state?.name || "N/A"}</span>
                  </div>
                </div>

                {/* Verification Documents Review */}
                <div className="mb-5">
                  <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2 flex items-center gap-1.5">
                    <FaIdCard className="text-[#641B2E]" /> Uploaded Legal Verification Proofs
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    {/* Aadhaar Card */}
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-800">Aadhaar Card Proof</span>
                        <span className="text-[10px] font-bold text-slate-500">{inspectVendor.aadhaarStatus || "Uploaded"}</span>
                      </div>
                      <p className="font-mono text-slate-600 text-[11px] mb-2">
                        Number: {inspectVendor.aadhaarNumber ? `•••• •••• ${inspectVendor.aadhaarNumber.slice(-4)}` : "Not provided"}
                      </p>
                      {inspectVendor.aadhaarDoc ? (
                        <a
                          href={inspectVendor.aadhaarDoc}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#641B2E] hover:underline"
                        >
                          <FaExternalLinkAlt className="text-[10px]" /> View Uploaded Aadhaar File
                        </a>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">No file uploaded</span>
                      )}
                    </div>

                    {/* PAN Card */}
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-800">PAN Card Proof</span>
                        <span className="text-[10px] font-bold text-slate-500">{inspectVendor.panStatus || "Uploaded"}</span>
                      </div>
                      <p className="font-mono text-slate-600 text-[11px] mb-2">
                        PAN: {inspectVendor.panNumber ? inspectVendor.panNumber : "Not provided"}
                      </p>
                      {inspectVendor.panDoc ? (
                        <a
                          href={inspectVendor.panDoc}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#641B2E] hover:underline"
                        >
                          <FaExternalLinkAlt className="text-[10px]" /> View Uploaded PAN File
                        </a>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">No file uploaded</span>
                      )}
                    </div>

                    {/* Business Proof / GST */}
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-800">Business / Shop Proof</span>
                      </div>
                      <p className="font-mono text-slate-600 text-[11px] mb-2">
                        GST: {inspectVendor.gstNumber || "N/A"}
                      </p>
                      {inspectVendor.businessProofDoc || inspectVendor.verificationDocument ? (
                        <a
                          href={inspectVendor.businessProofDoc || inspectVendor.verificationDocument}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-[#641B2E] hover:underline"
                        >
                          <FaExternalLinkAlt className="text-[10px]" /> View Business License/Proof
                        </a>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">No business file uploaded</span>
                      )}
                    </div>

                    {/* Bank Proof */}
                    <div className="p-3.5 bg-slate-50 rounded-2xl border border-slate-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-bold text-slate-800">Bank Account Details</span>
                        <span className="text-[10px] font-bold text-slate-500">{inspectVendor.bankStatus || "Pending"}</span>
                      </div>
                      <p className="text-slate-600 text-[11px] mb-2">
                        Bank details provided during payout setup.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Rejection / Note Input */}
                <div className="mb-5">
                  <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                    Rejection Feedback (Required if Rejecting)
                  </label>
                  <textarea
                    value={rejectionInput}
                    onChange={(e) => setRejectionInput(e.target.value)}
                    placeholder="Provide reason if rejecting: e.g. Blurred Aadhaar document, invalid business address..."
                    className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E]"
                    rows="2"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setInspectModalOpen(false)}
                    className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-4 py-2.5 rounded-xl text-xs transition cursor-pointer min-h-[40px]"
                  >
                    Close
                  </button>

                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleVerificationChange(inspectVendor._id, "Rejected", rejectionInput)}
                      className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2.5 rounded-xl text-xs shadow-md shadow-rose-200 transition cursor-pointer min-h-[40px]"
                    >
                      Reject Vendor
                    </button>

                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={() => handleVerificationChange(inspectVendor._id, "Approved")}
                      className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-2.5 rounded-xl text-xs shadow-md shadow-emerald-200 transition cursor-pointer min-h-[40px]"
                    >
                      ✓ Approve Vendor
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. BLOCK VENDOR MODAL */}
      {blockModalVendor && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl relative border border-slate-100 my-auto max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-rose-700 flex items-center gap-2">
              <FaBan /> Block Vendor Account
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Suspend <strong className="text-slate-900">{blockModalVendor.businessName || blockModalVendor.name}</strong>? Their services will be hidden and they will not be able to log in.
            </p>

            <div className="mt-4">
              <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                Reason for suspension (optional)
              </label>
              <textarea
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
                placeholder="e.g. Failure to fulfill booked services, fraudulent behavior..."
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-rose-500"
                rows="3"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockModalVendor(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleToggleBlock(blockModalVendor, false)}
                className="px-4 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl shadow-md shadow-rose-200 transition cursor-pointer"
              >
                Confirm Block
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default ManageVendors;
