import React, { useEffect, useState } from "react";
import API from "../../services/api";
import { Link, useNavigate } from "react-router-dom";
import VendorLayout from "../../components/Vendor/VendorLayout";
import {
  FaEdit,
  FaTrash,
  FaEye,
  FaPlus,
  FaMapMarkerAlt,
  FaStar,
  FaExternalLinkAlt,
  FaTimes,
  FaLayerGroup,
  FaCheckCircle,
  FaTimesCircle,
  FaInfoCircle,
} from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const MyServices = () => {
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [modalActiveImage, setModalActiveImage] = useState("");
  const { showToast } = useToast();
  const navigate = useNavigate();

  const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

  useEffect(() => {
    fetchServices();
  }, [token]);

  const fetchServices = async () => {
    try {
      setLoading(true);
      const res = await API.get("/services/my", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.data.success) {
        setServices(res.data.services || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to load services", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this service listing?")) return;

    try {
      const res = await API.delete(`/services/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.data.success) {
        showToast(res.data.message || "Service deleted successfully", "success");
        fetchServices();
      }
    } catch (error) {
      console.error(error);
      showToast(error.response?.data?.message || "Delete failed", "error");
    }
  };

  const handleOpenPreview = (serviceItem) => {
    setSelectedService(serviceItem);
    setModalActiveImage(
      serviceItem.image ||
      (serviceItem.images && serviceItem.images.length > 0 ? serviceItem.images[0] : "") ||
      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80"
    );
  };

  const handleClosePreview = () => {
    setSelectedService(null);
    setModalActiveImage("");
  };

  return (
    <VendorLayout>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-6 sm:mb-8 font-body">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D]">Manage Services</h1>
          <p className="text-[#252126]/70 text-xs sm:text-sm mt-1">View, edit prices, update photos, or add packages to your wedding services.</p>
        </div>

        <Link
          to="/vendor/add-service"
          className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-white px-5 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-2 font-semibold text-xs sm:text-sm shadow-md transition-subtle cursor-pointer touch-target border border-[#C9A45C]/30"
        >
          <FaPlus className="text-[#C9A45C]" /> Add New Service
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-20 text-[#252126]/50 font-medium text-xs sm:text-sm">Loading Services...</div>
      ) : services.length === 0 ? (
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 p-8 sm:p-12 text-center max-w-md mx-auto my-8">
          <h2 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D] mb-2">No Services Found</h2>
          <p className="text-[#252126]/70 text-xs sm:text-sm mb-6">
            Click on Add Service to publish your first wedding service package.
          </p>
          <Link
            to="/vendor/add-service"
            className="bg-[#641B2E] text-white px-6 py-3 rounded-xl font-semibold text-xs sm:text-sm inline-block shadow-md hover:bg-[#3B101D] transition-subtle touch-target"
          >
            Add First Service
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 sm:gap-8">
          {services.map((item) => (
            <div
              key={item._id}
              className="bg-white rounded-2xl shadow-sm border border-[#E8D5B5]/60 overflow-hidden hover:shadow-lg hover:border-[#C9A45C] transition-subtle flex flex-col justify-between"
            >
              <div>
                <img
                  src={
                    item.image ||
                    "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=400&q=80"
                  }
                  alt={item.title}
                  className="w-full h-56 object-cover"
                />

                <div className="p-5">
                  <span className="bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40 px-3 py-1 rounded-full text-xs font-bold uppercase">
                    {item.category}
                  </span>

                  <h2 className="text-xl font-bold font-heading text-[#3B101D] mt-2">{item.title}</h2>

                  <p className="text-xs text-[#252126]/60 mt-1 flex items-center gap-1">
                    <FaMapMarkerAlt className="text-[#641B2E]" /> {item.city}
                  </p>

                  <div className="flex items-center justify-between mt-4">
                    <div>
                      <span className="text-[10px] text-[#252126]/60 font-bold uppercase block">Base Price</span>
                      <p className="text-2xl font-bold font-heading text-[#641B2E]">
                        ₹{Number(item.price).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <div className="flex flex-col items-end gap-1">
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-lg border border-amber-200">
                        <FaStar className="text-amber-500" /> {item.averageRating > 0 ? item.averageRating.toFixed(1) : "New"}
                      </div>
                      <span className="text-xs font-bold text-[#641B2E] bg-[#FFF8ED] px-2.5 py-0.5 rounded-full border border-[#C9A45C]/30">
                        {item.options?.length || 0} {item.options?.length === 1 ? "Option" : "Options"}
                      </span>
                    </div>
                  </div>

                  {/* Options Preview */}
                  {item.options && item.options.length > 0 ? (
                    <div className="mt-3 pt-3 border-t border-[#E8D5B5]/60">
                      <span className="text-[10px] font-bold text-[#252126]/60 uppercase tracking-wider block mb-1.5">Available Add-ons Preview</span>
                      <div className="flex flex-wrap gap-1.5">
                        {item.options.slice(0, 3).map((opt, idx) => (
                          <span key={idx} className="bg-[#FFF8ED] text-[#252126] text-[11px] font-medium px-2 py-0.5 rounded-md border border-[#E8D5B5]">
                            {opt.name} (+₹{Number(opt.price).toLocaleString("en-IN")})
                          </span>
                        ))}
                        {item.options.length > 3 && (
                          <span className="text-[11px] font-bold text-[#641B2E] bg-[#FFF8ED] px-2 py-0.5 rounded-md border border-[#C9A45C]/30">
                            +{item.options.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#252126]/50 italic mt-3 pt-2 border-t border-[#E8D5B5]/40">
                      No additional options added.
                    </p>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="p-4 sm:p-5 pt-0 flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenPreview(item)}
                  className="flex-1 min-w-[72px] min-h-[40px] bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 text-[#641B2E] font-bold py-2.5 px-2 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-subtle border border-[#C9A45C]/40 cursor-pointer"
                  title="Quick View & Details"
                >
                  <FaEye className="text-[#C9A45C] shrink-0" /> View
                </button>

                <a
                  href={`/service/${item._id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold rounded-xl text-xs transition border border-gray-200 shrink-0"
                  title="Open Customer Page in New Tab"
                >
                  <FaExternalLinkAlt />
                </a>

                <button
                  type="button"
                  onClick={() => navigate(`/vendor/edit-service/${item._id}`)}
                  className="flex-1 min-w-[72px] min-h-[40px] bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-2.5 px-2 rounded-xl text-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
                  title="Edit Service"
                >
                  <FaEdit className="shrink-0" /> Edit
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(item._id)}
                  className="p-2.5 min-h-[40px] min-w-[40px] flex items-center justify-center bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold rounded-xl text-xs transition shrink-0"
                  title="Delete Service"
                >
                  <FaTrash />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Service Details Preview Modal */}
      {selectedService && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[60] flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-gray-100 flex flex-col my-auto">
            {/* Modal Header */}
            <div className="p-4 sm:p-6 border-b border-[#E8D5B5]/60 flex items-start sm:items-center justify-between gap-2 sticky top-0 bg-white/95 backdrop-blur-md z-10">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <span className="bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40 px-2.5 sm:px-3 py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider shrink-0">
                  {selectedService.category}
                </span>
                <h3 className="text-base sm:text-xl font-bold font-heading text-[#3B101D] truncate max-w-full sm:max-w-sm">
                  {selectedService.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={handleClosePreview}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 flex items-center justify-center text-sm transition-subtle cursor-pointer shrink-0"
                title="Close"
                aria-label="Close service preview"
              >
                <FaTimes />
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-6 space-y-6">
              {/* Image Preview & Gallery */}
              <div className="space-y-3">
                <div className="h-64 sm:h-72 w-full rounded-2xl overflow-hidden bg-gray-100 border border-[#E8D5B5]/60 shadow-inner">
                  <img
                    src={
                      modalActiveImage ||
                      selectedService.image ||
                      "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80"
                    }
                    alt={selectedService.title}
                    className="w-full h-full object-cover"
                  />
                </div>

                {selectedService.images && selectedService.images.length > 1 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {selectedService.images.map((imgUrl, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => setModalActiveImage(imgUrl)}
                        className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 transition-subtle cursor-pointer ${
                          modalActiveImage === imgUrl ? "border-[#641B2E] ring-2 ring-[#C9A45C]/50" : "border-gray-200 opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Price & Rating Highlights */}
              <div className="bg-[#FFF8ED]/50 p-4 rounded-2xl border border-[#E8D5B5] flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="text-[11px] text-[#252126]/60 font-bold uppercase tracking-wider block">Base Listing Price</span>
                  <span className="text-2xl font-bold font-heading text-[#641B2E]">
                    ₹{Number(selectedService.price).toLocaleString("en-IN")}
                  </span>
                </div>

                <div>
                  <span className="text-[11px] text-gray-500 font-bold uppercase tracking-wider block">Advance Deposit</span>
                  <span className="text-base font-extrabold text-gray-800">
                    ₹{Number(selectedService.advanceAmount || 500).toLocaleString("en-IN")}
                  </span>
                </div>

                <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl text-xs font-bold text-amber-700">
                  <FaStar className="text-amber-500" />
                  <span>{selectedService.averageRating > 0 ? selectedService.averageRating.toFixed(1) : "New Listing"}</span>
                  <span className="text-gray-400 font-normal">({selectedService.numReviews || 0} reviews)</span>
                </div>
              </div>

              {/* Location Card */}
              <div className="bg-gray-50 p-4 rounded-2xl border border-gray-200 space-y-2">
                <h4 className="text-xs font-extrabold text-gray-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-gray-200 pb-2">
                  <FaMapMarkerAlt className="text-[#641B2E]" /> Service Location Details
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-700 pt-1">
                  <p>
                    <span className="text-gray-400">Village / Locality:</span>{" "}
                    <strong className="text-gray-900 font-bold">
                      {selectedService.location?.village || selectedService.city || "Not Specified"}
                    </strong>
                  </p>
                  <p>
                    <span className="text-gray-400">District:</span>{" "}
                    <strong className="text-gray-900 font-bold">
                      {selectedService.location?.district?.name || "Not Specified"}
                    </strong>
                  </p>
                  <p>
                    <span className="text-gray-400">State:</span>{" "}
                    <strong className="text-gray-900 font-bold">
                      {selectedService.location?.state?.name || "Not Specified"}
                    </strong>
                  </p>
                  <p>
                    <span className="text-gray-400">Pincode:</span>{" "}
                    <strong className="text-gray-900 font-bold">
                      {selectedService.location?.pincode || "Not Specified"}
                    </strong>
                  </p>
                </div>
                {selectedService.location?.address && (
                  <p className="text-xs text-gray-700 mt-2 pt-2 border-t border-gray-200">
                    <span className="text-gray-400 block mb-0.5">Full Address:</span>
                    <strong className="text-gray-900 font-bold leading-relaxed">{selectedService.location.address}</strong>
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <h4 className="text-sm font-bold text-gray-900 mb-1.5 flex items-center gap-1.5">
                  <FaInfoCircle className="text-[#641B2E]" /> Service Description
                </h4>
                <p className="text-xs text-gray-600 leading-relaxed whitespace-pre-line bg-gray-50 p-4 rounded-2xl border border-gray-100">
                  {selectedService.description || "No description provided for this service listing."}
                </p>
              </div>

              {/* Add-on Options */}
              <div>
                <h4 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-1.5">
                  <FaLayerGroup className="text-[#641B2E]" /> Configured Add-ons & Packages ({selectedService.options?.length || 0})
                </h4>

                {selectedService.options && selectedService.options.length > 0 ? (
                  <div className="space-y-2">
                    {selectedService.options.map((opt, idx) => (
                      <div
                        key={idx}
                        className="p-3 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-between gap-3 text-xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {opt.image ? (
                            <img src={opt.image} alt={opt.name} className="w-10 h-10 object-cover rounded-lg shrink-0 border" />
                          ) : (
                            <div className="w-10 h-10 bg-[#FFF8ED] text-[#641B2E] border border-[#E8D5B5] rounded-lg shrink-0 flex items-center justify-center font-bold">
                              ₹
                            </div>
                          )}
                          <div className="min-w-0">
                            <h5 className="font-bold text-gray-900 truncate">{opt.name}</h5>
                            <span className="font-extrabold text-[#641B2E] block mt-0.5">
                              +₹{Number(opt.price).toLocaleString("en-IN")}
                            </span>
                            {opt.description && <p className="text-[11px] text-gray-500 truncate mt-0.5">{opt.description}</p>}
                          </div>
                        </div>

                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            opt.isAvailable !== false
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-gray-200 text-gray-600"
                          }`}
                        >
                          {opt.isAvailable !== false ? "Active" : "Disabled"}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic bg-gray-50 p-3 rounded-xl border border-gray-100">
                    No additional add-on options configured for this package.
                  </p>
                )}
              </div>
            </div>

            {/* Modal Footer Actions */}
            <div className="p-4 sm:p-6 border-t border-gray-100 bg-gray-50 rounded-b-2xl sm:rounded-b-3xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 sm:gap-3 sticky bottom-0">
              <a
                href={`/service/${selectedService._id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gray-900 hover:bg-gray-800 text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center justify-center gap-2 transition shadow-sm min-h-[40px]"
              >
                <FaExternalLinkAlt /> Open Customer Listing
              </a>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClosePreview();
                    navigate(`/vendor/edit-service/${selectedService._id}`);
                  }}
                  className="flex-1 sm:flex-initial justify-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5 transition shadow-sm cursor-pointer min-h-[40px]"
                >
                  <FaEdit /> Edit Listing
                </button>

                <button
                  type="button"
                  onClick={handleClosePreview}
                  className="flex-1 sm:flex-initial bg-white hover:bg-gray-100 text-gray-700 font-bold px-4 py-2.5 rounded-xl text-xs border border-gray-200 transition min-h-[40px]"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </VendorLayout>
  );
};

export default MyServices;