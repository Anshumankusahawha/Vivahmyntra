import React, { useEffect, useState } from "react";
import API from "../../services/api";
import AdminLayout from "../../components/Admin/AdminLayout";
import { FaStar, FaSearch } from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const ManageReviews = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { showToast } = useToast();

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchReviews();
  }, [token]);

  const fetchReviews = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/reviews", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setReviews(res.data.reviews || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to fetch reviews", "error");
    } finally {
      setLoading(false);
    }
  };

  const filtered = reviews.filter((r) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      (r.user?.name || "").toLowerCase().includes(q) ||
      (r.service?.title || "").toLowerCase().includes(q) ||
      (r.comment || "").toLowerCase().includes(q)
    );
  });

  return (
    <AdminLayout title="Reviews Moderation" subtitle="Customer feedback and vendor rating management">
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 mb-6 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by client, service, keyword..."
            className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition min-h-[40px]"
          />
        </div>
        <span className="text-xs font-bold text-slate-500 self-end sm:self-auto">
          Total Reviews: <strong className="text-slate-900">{reviews.length}</strong>
        </span>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading reviews...</div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">No customer reviews found.</div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="block md:hidden p-3.5 space-y-3">
              {filtered.map((r) => (
                <div
                  key={r._id}
                  className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-2 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{r.user?.name || "Client"}</h4>
                      <p className="text-[11px] font-semibold text-[#641B2E] mt-0.5">{r.service?.title || "Service"}</p>
                    </div>

                    <span className="inline-flex items-center gap-1 font-bold text-[#C9A45C] bg-[#FFF8ED] px-2 py-0.5 rounded-md border border-[#C9A45C]/30 text-xs shrink-0">
                      <FaStar /> {r.rating} / 5
                    </span>
                  </div>

                  <p className="text-slate-700 italic bg-white p-2.5 rounded-lg border border-slate-100">
                    "{r.comment}"
                  </p>

                  <div className="text-right text-[11px] text-slate-400 pt-1">
                    {new Date(r.createdAt).toLocaleDateString()}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FFF8ED]/50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-4">Service</th>
                    <th className="py-3 px-4 text-center">Rating</th>
                    <th className="py-3 px-4">Review Comment</th>
                    <th className="py-3 px-4 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => (
                    <tr key={r._id} className="hover:bg-[#FFF8ED]/30 transition">
                      <td className="py-3 px-4 font-bold text-slate-900">{r.user?.name || "Client"}</td>
                      <td className="py-3 px-4 font-semibold text-[#641B2E]">{r.service?.title || "Service"}</td>
                      <td className="py-3 px-4 text-center">
                        <span className="inline-flex items-center gap-1 font-bold text-[#C9A45C] bg-[#FFF8ED] px-2 py-0.5 rounded-md border border-[#C9A45C]/30">
                          <FaStar /> {r.rating} / 5
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-700 italic max-w-xs truncate">"{r.comment}"</td>
                      <td className="py-3 px-4 text-right text-slate-400 whitespace-nowrap">
                        {new Date(r.createdAt).toLocaleDateString()}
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

export default ManageReviews;
