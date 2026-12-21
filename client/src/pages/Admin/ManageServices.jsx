import React, { useEffect, useState } from "react";
import API from "../../services/api";
import AdminLayout from "../../components/Admin/AdminLayout";
import { FaTrash, FaMapMarkerAlt, FaSearch, FaStore } from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const ManageServices = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const { showToast } = useToast();

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchServices();
  }, [token]);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await API.get("/admin/services", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setServices(res.data.services || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to fetch services", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteService = async (serviceId) => {
    if (!window.confirm("Are you sure you want to delete this service listing?")) return;

    try {
      const res = await API.delete(`/admin/services/${serviceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        showToast("Service deleted by admin", "success");
        setServices(services.filter((s) => s._id !== serviceId));
      }
    } catch (error) {
      showToast("Failed to delete service", "error");
    }
  };

  const filteredServices = services.filter((s) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const title = (s.title || "").toLowerCase();
    const vendor = (s.vendor?.businessName || s.vendor?.name || "").toLowerCase();
    const cat = (s.category || "").toLowerCase();
    return title.includes(q) || vendor.includes(q) || cat.includes(q);
  });

  return (
    <AdminLayout title="Services Management" subtitle="Manage all wedding service listings published by vendors">
      {/* Search & Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 mb-6 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <FaSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by title, vendor, category..."
            className="w-full pl-9 pr-3 py-2 text-xs font-medium bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#641B2E] focus:bg-white transition"
          />
        </div>

        <span className="text-xs font-bold text-slate-500">
          Total Listings: <strong className="text-slate-900">{services.length}</strong>
        </span>
      </div>

      {/* Services Table & Mobile Cards */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-400 text-sm">Loading service listings...</div>
        ) : filteredServices.length === 0 ? (
          <div className="p-12 text-center text-slate-400 text-sm">No services found.</div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="block md:hidden p-3.5 space-y-3">
              {filteredServices.map((service) => (
                <div
                  key={service._id}
                  className="p-3.5 bg-slate-50/60 rounded-xl border border-slate-200 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 text-sm truncate">{service.title}</h4>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                        <FaStore className="text-slate-400 text-[10px]" />
                        <span className="truncate">{service.vendor?.businessName || service.vendor?.name || "Assigned Vendor"}</span>
                      </p>
                    </div>

                    <span className="text-[10px] font-bold text-[#641B2E] bg-[#FFF8ED] px-2.5 py-0.5 rounded-full border border-[#C9A45C]/30 uppercase shrink-0">
                      {service.category || "General"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span className="flex items-center gap-1">
                      <FaMapMarkerAlt className="text-slate-400 text-[10px]" />
                      {service.city || "India"}
                    </span>
                    <span className="font-black text-slate-900 text-sm">
                      ₹{Number(service.price || 0).toLocaleString("en-IN")}
                    </span>
                  </div>

                  <div className="flex justify-end pt-2 border-t border-slate-200/60">
                    <button
                      type="button"
                      onClick={() => handleDeleteService(service._id)}
                      className="min-h-[40px] px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold transition flex items-center gap-1.5 cursor-pointer text-xs"
                      title="Delete Service Listing"
                    >
                      <FaTrash /> Delete Service
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#FFF8ED]/50 border-b border-slate-200 text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Service Package</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Vendor Partner</th>
                    <th className="py-3 px-4">City</th>
                    <th className="py-3 px-4">Price (INR)</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredServices.map((service) => (
                    <tr key={service._id} className="hover:bg-[#FFF8ED]/30 transition">
                      <td className="py-3 px-4 font-bold text-slate-900 max-w-[200px] truncate">
                        {service.title}
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-[10px] font-bold text-[#641B2E] bg-[#FFF8ED] px-2.5 py-0.5 rounded-full border border-[#C9A45C]/30 uppercase">
                          {service.category || "General"}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-slate-700 font-semibold">
                        <div className="flex items-center gap-1.5">
                          <FaStore className="text-slate-400 text-[10px]" />
                          <span>{service.vendor?.businessName || service.vendor?.name || "Assigned Vendor"}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-slate-600">
                        <span className="flex items-center gap-1">
                          <FaMapMarkerAlt className="text-slate-400 text-[10px]" />
                          {service.city || "India"}
                        </span>
                      </td>

                      <td className="py-3 px-4 font-black text-slate-900">
                        ₹{Number(service.price || 0).toLocaleString("en-IN")}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => handleDeleteService(service._id)}
                          className="p-2 min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                          title="Delete Service Listing"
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

export default ManageServices;
