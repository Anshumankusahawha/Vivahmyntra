import React, { useEffect, useState } from "react";
import API from "../../services/api";
import AdminLayout from "../../components/Admin/AdminLayout";
import {
  FaUsers,
  FaUserCheck,
  FaUserSlash,
  FaSearch,
  FaEye,
  FaBan,
  FaCheckCircle,
  FaTimes,
  FaCalendarAlt,
  FaPhone,
  FaEnvelope,
  FaClock,
} from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const ManageClients = () => {
  const [clients, setClients] = useState([]);
  const [stats, setStats] = useState({ totalClients: 0, activeClients: 0, blockedClients: 0 });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // Client Details Modal
  const [selectedClient, setSelectedClient] = useState(null);
  const [clientDetailsLoading, setClientDetailsLoading] = useState(false);
  const [clientBookings, setClientBookings] = useState([]);

  // Block Modal
  const [blockModalClient, setBlockModalClient] = useState(null);
  const [blockReasonInput, setBlockReasonInput] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const { showToast } = useToast();
  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchClients();
  }, [token, statusFilter]);

  const fetchClients = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== "all") params.append("status", statusFilter);
      if (searchQuery.trim()) params.append("search", searchQuery.trim());

      const res = await API.get(`/admin/clients?${params.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        setClients(res.data.clients || []);
        if (res.data.stats) setStats(res.data.stats);
      }
    } catch (error) {
      console.error("Fetch clients error:", error);
      showToast("Failed to fetch clients", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchClients();
  };

  const handleOpenClientDetails = async (client) => {
    try {
      setSelectedClient(client);
      setClientDetailsLoading(true);
      const res = await API.get(`/admin/clients/${client._id}/details`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setClientBookings(res.data.bookings || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to fetch client booking history", "error");
    } finally {
      setClientDetailsLoading(false);
    }
  };

  const handleToggleBlock = async (client, forceUnblock = false) => {
    try {
      setActionLoading(true);
      const newBlockedState = forceUnblock ? false : !client.isBlocked;
      const res = await API.put(
        `/admin/clients/${client._id}/block`,
        { isBlocked: newBlockedState, blockReason: blockReasonInput },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        showToast(res.data.message, "success");
        setBlockModalClient(null);
        setBlockReasonInput("");
        fetchClients();
        if (selectedClient && selectedClient._id === client._id) {
          setSelectedClient((prev) => ({ ...prev, isBlocked: newBlockedState }));
        }
      }
    } catch (error) {
      console.error("Toggle block error:", error);
      showToast(error.response?.data?.message || "Failed to update client block status", "error");
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <AdminLayout title="Client Management" subtitle="Registered couples and customers on VivahMyntra">
      {/* 1. TOP STATS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Clients</p>
            <p className="text-2xl font-black text-slate-900 mt-1">{stats.totalClients}</p>
            <span className="text-[10px] text-emerald-600 font-semibold">Auto-Activated on Sign Up</span>
          </div>
          <span className="p-3 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded-xl text-xl">
            <FaUsers />
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Active Clients</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{stats.activeClients}</p>
            <span className="text-[10px] text-slate-400 font-medium">Eligible to book services</span>
          </div>
          <span className="p-3 bg-emerald-50 text-emerald-600 rounded-xl text-xl">
            <FaUserCheck />
          </span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Blocked Clients</p>
            <p className="text-2xl font-black text-rose-600 mt-1">{stats.blockedClients}</p>
            <span className="text-[10px] text-slate-400 font-medium">Restricted from platform</span>
          </div>
          <span className="p-3 bg-rose-50 text-rose-600 rounded-xl text-xl">
            <FaUserSlash />
          </span>
        </div>
      </div>

      {/* 2. SEARCH & FILTER CONTROLS */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 mb-6 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-80">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, phone..."
            className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition"
          />
        </form>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <span className="text-xs font-bold text-slate-500 shrink-0">Status:</span>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-2 px-3 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none focus:border-[#641B2E] cursor-pointer"
          >
            <option value="all">All Clients</option>
            <option value="active">Active Only</option>
            <option value="blocked">Blocked Only</option>
          </select>
        </div>
      </div>

      {/* 3. CLIENTS DUAL VIEW (Mobile Cards + Desktop Table) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            <FaClock className="text-3xl text-slate-300 mx-auto mb-2 animate-spin" />
            Loading clients...
          </div>
        ) : clients.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">
            <FaUsers className="text-4xl text-slate-300 mx-auto mb-2" />
            No clients match the specified criteria.
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="block md:hidden p-3.5 space-y-3.5">
              {clients.map((client) => {
                const isBlocked = client.isBlocked === true;

                return (
                  <div
                    key={client._id}
                    className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-full bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-xs font-black shrink-0">
                          {(client.name || "C").charAt(0).toUpperCase()}
                        </span>
                        <div className="min-w-0">
                          <h4 className="font-bold text-slate-900 text-sm truncate">{client.name}</h4>
                          <p className="text-[11px] text-slate-500 truncate">{client.email}</p>
                        </div>
                      </div>

                      <span
                        className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full inline-flex items-center gap-1 border shrink-0 ${
                          isBlocked
                            ? "bg-rose-50 text-rose-700 border-rose-200"
                            : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        }`}
                      >
                        {isBlocked ? <FaBan className="text-[10px]" /> : <FaCheckCircle className="text-[10px]" />}
                        {isBlocked ? "Blocked" : "Active"}
                      </span>
                    </div>

                    <div className="bg-white p-2.5 rounded-lg border border-slate-100 text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Phone:</span>
                        <span className="font-mono text-slate-700">{client.phone || "N/A"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-400">Registered:</span>
                        <span className="text-slate-700">
                          {new Date(client.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-1 border-t border-slate-200/60">
                      <button
                        type="button"
                        onClick={() => handleOpenClientDetails(client)}
                        className="flex-1 bg-white hover:bg-[#FFF8ED] text-slate-800 hover:text-[#641B2E] border border-slate-200 font-bold px-3 py-2 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer min-h-[40px]"
                      >
                        <FaEye /> View Details
                      </button>

                      {isBlocked ? (
                        <button
                          type="button"
                          onClick={() => handleToggleBlock(client, true)}
                          className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-3 py-2 rounded-xl text-xs transition border border-emerald-200 cursor-pointer min-h-[40px]"
                        >
                          Unblock
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setBlockModalClient(client)}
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
                    <th className="py-3 px-4">Client Name</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone Number</th>
                    <th className="py-3 px-4">Registration Date</th>
                    <th className="py-3 px-4 text-center">Account Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {clients.map((client) => {
                    const isBlocked = client.isBlocked === true;

                    return (
                      <tr key={client._id} className="hover:bg-[#FFF8ED]/30 transition">
                        {/* Name */}
                        <td className="py-3 px-4 font-bold text-slate-900">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-full bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-xs font-black shrink-0">
                              {(client.name || "C").charAt(0).toUpperCase()}
                            </span>
                            <span>{client.name}</span>
                          </div>
                        </td>

                        {/* Email */}
                        <td className="py-3 px-4 text-slate-600 font-medium">{client.email}</td>

                        {/* Phone */}
                        <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{client.phone || "N/A"}</td>

                        {/* Registration Date */}
                        <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                          {new Date(client.createdAt).toLocaleDateString("en-IN", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>

                        {/* Account Status Badge */}
                        <td className="py-3 px-4 text-center whitespace-nowrap">
                          <span
                            className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full inline-flex items-center gap-1 border ${
                              isBlocked
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200"
                            }`}
                          >
                            {isBlocked ? <FaBan className="text-[10px]" /> : <FaCheckCircle className="text-[10px]" />}
                            {isBlocked ? "Blocked" : "Active / Approved"}
                          </span>
                        </td>

                        {/* Actions */}
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenClientDetails(client)}
                              className="bg-slate-100 hover:bg-[#FFF8ED] text-slate-700 hover:text-[#641B2E] font-bold px-2.5 py-1.5 rounded-lg text-xs transition flex items-center gap-1 cursor-pointer min-h-[36px]"
                              title="View Client Profile & Booking History"
                            >
                              <FaEye /> View Details
                            </button>

                            {isBlocked ? (
                              <button
                                type="button"
                                onClick={() => handleToggleBlock(client, true)}
                                className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-bold px-2.5 py-1.5 rounded-lg text-xs transition border border-emerald-200 cursor-pointer min-h-[36px]"
                                title="Unblock Client Account"
                              >
                                Unblock
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setBlockModalClient(client)}
                                className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold px-2.5 py-1.5 rounded-lg text-xs transition border border-rose-200 cursor-pointer min-h-[36px]"
                                title="Block Client Account"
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

      {/* 4. CLIENT DETAILS & BOOKINGS MODAL */}
      {selectedClient && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl relative border border-slate-100 my-auto max-h-[92vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-4 mb-4">
              <div className="min-w-0">
                <span className="text-[10px] font-black uppercase text-[#641B2E] bg-[#FFF8ED] px-2.5 py-0.5 rounded-full border border-[#C9A45C]/30">
                  Client Profile
                </span>
                <h3 className="text-lg sm:text-xl font-heading font-black text-slate-900 mt-1 break-words">{selectedClient.name}</h3>
                <p className="text-xs text-slate-500 font-mono mt-0.5 break-all">ID: {selectedClient._id}</p>
              </div>
              <button
                onClick={() => setSelectedClient(null)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg cursor-pointer shrink-0"
                aria-label="Close modal"
              >
                <FaTimes />
              </button>
            </div>

            {/* Profile Info Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5 text-xs bg-slate-50 p-3.5 sm:p-4 rounded-2xl border border-slate-100">
              <div className="min-w-0">
                <span className="text-slate-400 uppercase font-bold text-[10px] block">Email Address</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5 break-all">
                  <FaEnvelope className="text-slate-400 shrink-0" /> {selectedClient.email}
                </span>
              </div>
              <div>
                <span className="text-slate-400 uppercase font-bold text-[10px] block">Phone Number</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <FaPhone className="text-slate-400" /> {selectedClient.phone || "N/A"}
                </span>
              </div>
              <div>
                <span className="text-slate-400 uppercase font-bold text-[10px] block">Registered On</span>
                <span className="font-semibold text-slate-800 flex items-center gap-1.5 mt-0.5">
                  <FaCalendarAlt className="text-slate-400" /> {new Date(selectedClient.createdAt).toLocaleString("en-IN")}
                </span>
              </div>
              <div>
                <span className="text-slate-400 uppercase font-bold text-[10px] block">Account Status</span>
                <span className={`font-bold mt-0.5 inline-block ${selectedClient.isBlocked ? "text-rose-600" : "text-emerald-600"}`}>
                  {selectedClient.isBlocked ? `Blocked (${selectedClient.blockReason || "Admin Action"})` : "Active / Verified"}
                </span>
              </div>
            </div>

            {/* Booking History */}
            <div>
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
                Booking Activity ({clientBookings.length})
              </h4>
              {clientDetailsLoading ? (
                <div className="py-6 text-center text-slate-400 text-xs">Loading bookings...</div>
              ) : clientBookings.length === 0 ? (
                <div className="py-6 text-center text-slate-400 text-xs bg-slate-50 rounded-xl border border-slate-100">
                  No bookings placed yet by this client.
                </div>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {clientBookings.map((b) => (
                    <div
                      key={b._id}
                      className="p-3 bg-slate-50 rounded-xl border border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-bold text-slate-900 block break-words">{b.service?.title || "Wedding Service"}</span>
                        <span className="text-slate-500 text-[11px]">
                          Vendor: {b.vendor?.businessName || b.vendor?.name || "N/A"} • Event: {new Date(b.eventDate).toLocaleDateString()}
                        </span>
                      </div>
                      <div className="sm:text-right flex sm:block items-center justify-between gap-2 shrink-0">
                        <span className="font-bold text-[#641B2E] block">₹{Number(b.totalAmount || 0).toLocaleString("en-IN")}</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {b.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedClient(null)}
                className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold px-4 py-2 rounded-xl text-xs transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. BLOCK REASON MODAL */}
      {blockModalClient && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl relative border border-slate-100 my-auto max-h-[92vh] overflow-y-auto">
            <h3 className="text-lg font-black text-rose-700 flex items-center gap-2">
              <FaBan /> Block Client Account
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              Are you sure you want to suspend <strong className="text-slate-900">{blockModalClient.name}</strong> ({blockModalClient.email})? They will be prevented from logging in.
            </p>

            <div className="mt-4">
              <label className="text-[10px] font-bold uppercase text-slate-400 block mb-1">
                Reason for suspension (optional)
              </label>
              <textarea
                value={blockReasonInput}
                onChange={(e) => setBlockReasonInput(e.target.value)}
                placeholder="e.g. Terms violation, spam inquiries, fraudulent activity..."
                className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-rose-500"
                rows="3"
              />
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setBlockModalClient(null)}
                className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl transition cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleToggleBlock(blockModalClient, false)}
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

export default ManageClients;
