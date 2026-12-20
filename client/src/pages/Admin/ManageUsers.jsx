import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { Link } from "react-router-dom";
import AdminLayout from "../../components/Admin/AdminLayout";
import { FaTrash, FaSearch } from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const ManageUsers = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { showToast } = useToast();

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchUsers();
  }, [token]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/users", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setUsers(res.data.users || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to fetch users", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!window.confirm("Are you sure you want to permanently delete this account?")) return;
    try {
      const res = await API.delete(`/admin/users/${userId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        showToast("Account removed successfully", "success");
        setUsers(users.filter((u) => u._id !== userId));
      }
    } catch (error) {
      showToast("Failed to delete user", "error");
    }
  };

  const filteredUsers = users.filter((u) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (u.name || "").toLowerCase().includes(q) ||
      (u.email || "").toLowerCase().includes(q) ||
      (u.role || "").toLowerCase().includes(q) ||
      (u.phone || "").toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout title="Platform User Directory" subtitle="All registered accounts with permanent role classification">
      {/* Notice Banner */}
      <div className="bg-[#FFF8ED] border border-[#C9A45C]/40 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 text-xs">
        <div>
          <strong className="text-[#3B101D] font-bold block sm:inline">Dedicated Hubs Available: </strong>
          <span className="text-stone-700">For focused workflows, please use the dedicated Clients and Vendors management tabs.</span>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Link
            to="/admin/clients"
            className="flex-1 sm:flex-none text-center bg-white text-[#641B2E] border border-[#C9A45C]/40 font-bold px-3 py-2 rounded-xl shadow-2xs hover:bg-[#FFF8ED] transition min-h-[38px] flex items-center justify-center"
          >
            Clients Hub →
          </Link>
          <Link
            to="/admin/vendors"
            className="flex-1 sm:flex-none text-center bg-[#641B2E] text-white font-bold px-3 py-2 rounded-xl shadow-2xs hover:bg-[#3B101D] transition min-h-[38px] flex items-center justify-center"
          >
            Vendors Hub →
          </Link>
        </div>
      </div>

      {/* Search Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 mb-6 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, role..."
            className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition min-h-[40px]"
          />
        </div>

        <span className="text-xs font-bold text-slate-500 self-end sm:self-auto">
          Total Accounts: <strong className="text-slate-900">{users.length}</strong>
        </span>
      </div>

      {/* Directory Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading directory...</div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="block md:hidden p-3.5 space-y-3">
              {filteredUsers.map((user) => (
                <div
                  key={user._id}
                  className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{user.name}</h4>
                      {user.businessName && (
                        <span className="text-[11px] text-slate-500 block">{user.businessName}</span>
                      )}
                      <p className="text-[11px] text-slate-600 truncate max-w-[200px] mt-0.5">{user.email}</p>
                    </div>

                    <span
                      className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border shrink-0 ${
                        user.role === "vendor"
                          ? "bg-[#FFF8ED] text-[#641B2E] border-[#C9A45C]/40"
                          : user.role === "admin"
                          ? "bg-amber-50 text-amber-700 border-amber-200"
                          : "bg-blue-50 text-blue-700 border-blue-200"
                      }`}
                    >
                      {user.role === "vendor" ? "🏢 Vendor" : user.role === "admin" ? "👑 Admin" : "👤 Client"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-slate-200/60">
                    <span className="text-slate-500 font-mono text-[11px]">Phone: {user.phone || "N/A"}</span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                        user.isBlocked ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {user.isBlocked ? "Blocked" : "Active"}
                    </span>
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={() => handleDeleteUser(user._id)}
                      className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold transition flex items-center gap-1.5 cursor-pointer text-xs min-h-[36px]"
                    >
                      <FaTrash /> Delete Account
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FFF8ED]/50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Account Holder</th>
                    <th className="py-3 px-4">Email</th>
                    <th className="py-3 px-4">Phone</th>
                    <th className="py-3 px-4 text-center">Account Role (Read-Only)</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredUsers.map((user) => (
                    <tr key={user._id} className="hover:bg-[#FFF8ED]/30 transition">
                      <td className="py-3 px-4 font-bold text-slate-900">
                        {user.name}
                        {user.businessName && (
                          <span className="text-[11px] text-slate-500 font-normal block">{user.businessName}</span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-slate-600">{user.email}</td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">{user.phone || "N/A"}</td>

                      {/* READ-ONLY ROLE BADGE */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${
                            user.role === "vendor"
                              ? "bg-[#FFF8ED] text-[#641B2E] border-[#C9A45C]/40"
                              : user.role === "admin"
                              ? "bg-amber-50 text-amber-700 border-amber-200"
                              : "bg-blue-50 text-blue-700 border-blue-200"
                          }`}
                        >
                          {user.role === "vendor" ? "🏢 Vendor" : user.role === "admin" ? "👑 Admin" : "👤 Client"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-md ${
                            user.isBlocked ? "bg-rose-100 text-rose-800" : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {user.isBlocked ? "Blocked" : "Active"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDeleteUser(user._id)}
                          className="p-1.5 min-h-[32px] min-w-[32px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                          title="Delete User Account"
                        >
                          <FaTrash />
                        </button>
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

export default ManageUsers;
