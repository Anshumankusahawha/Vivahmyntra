import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FaHeart, FaRegHeart, FaStar, FaMapMarkerAlt, FaCalendarCheck } from "react-icons/fa";
import API from "../services/api";
import { useToast } from "../context/ToastContext";

const ServiceCard = ({ service, isWishlistedInitial = false, onWishlistToggle }) => {
  const [isWishlisted, setIsWishlisted] = useState(isWishlistedInitial);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { showToast } = useToast();

  useEffect(() => {
    setIsWishlisted(isWishlistedInitial);
  }, [isWishlistedInitial]);

  const handleWishlistToggle = async (e) => {
    e.preventDefault();
    e.stopPropagation();

    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const isClient = Boolean(token && role !== "vendor" && role !== "admin");

    if (!isClient) {
      showToast("Please log in to save services to your wishlist", "warning");
      const currentUrl = window.location.pathname + window.location.search;
      navigate(`/login?redirect=${encodeURIComponent(currentUrl)}`, {
        state: { from: currentUrl },
      });
      return;
    }

    try {
      setLoading(true);
      const res = await API.post(
        `/wishlist/toggle/${service._id}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        setIsWishlisted(res.data.isWishlisted);
        showToast(res.data.message, "success");
        if (onWishlistToggle) {
          onWishlistToggle(service._id, res.data.isWishlisted);
        }
      }
    } catch (error) {
      console.error(error);
      showToast("Could not update wishlist", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleBookNow = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const token = localStorage.getItem("token");
    const role = localStorage.getItem("role");
    const isClient = Boolean(token && role !== "vendor" && role !== "admin");
    const targetUrl = `/service/${service._id}?action=book`;

    if (!isClient) {
      showToast("Please log in or register to continue booking", "warning");
      navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`, {
        state: {
          from: targetUrl,
          message: "Please log in or register to continue booking.",
        },
      });
      return;
    }

    navigate(targetUrl);
  };

  const avgRating = service.averageRating || 0;
  const numReviews = service.numReviews || 0;

  const villageOrCity = service.location?.village || service.vendor?.location?.village || service.city || "";
  const districtName = service.location?.district?.name || service.vendor?.location?.district?.name || "";
  const stateName = service.location?.state?.name || service.vendor?.location?.state?.name || "";
  const pinCode = service.location?.pincode || service.vendor?.location?.pincode || "";

  const displayLocation = villageOrCity && districtName
    ? `${villageOrCity}, ${districtName}`
    : villageOrCity || districtName || stateName || "India";

  return (
    <div className="bg-white rounded-2xl shadow-[0_4px_20px_rgba(59,16,29,0.06)] border border-[#E8D5B5]/60 overflow-hidden hover:border-[#C9A45C] hover:shadow-[0_8px_30px_rgba(59,16,29,0.1)] transition-subtle group flex flex-col justify-between relative font-body">
      <div>
        {/* Image Container */}
        <div className="relative overflow-hidden h-48 sm:h-56">
          <img
            src={
              service.image ||
              "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80"
            }
            alt={service.title}
            className="w-full h-full object-cover group-hover:scale-103 transition-subtle"
            loading="lazy"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent opacity-60" />

          {/* Category Tag */}
          <span className="absolute top-3 left-3 sm:top-3.5 sm:left-3.5 bg-[#FFF8ED]/95 backdrop-blur-md text-[#641B2E] border border-[#C9A45C]/40 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold tracking-wide shadow-xs">
            {service.category}
          </span>

          {/* Verified Vendor Badge */}
          {(service.vendor?.isVerified || service.vendor?.verificationStatus === "Verified") && (
            <span className="absolute bottom-3 left-3 bg-[#3B101D]/90 backdrop-blur-md text-[#E8D5B5] border border-[#C9A45C]/40 px-2 sm:px-2.5 py-0.5 rounded-full text-[9.5px] sm:text-[10px] font-bold shadow-md flex items-center gap-1">
              <span className="text-[#C9A45C]">✓</span> Verified Partner
            </span>
          )}

          {/* Wishlist Heart Button */}
          <button
            onClick={handleWishlistToggle}
            disabled={loading}
            className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 w-10 h-10 bg-white/95 backdrop-blur-md rounded-full shadow-md flex items-center justify-center transition-colors hover:bg-[#FFF8ED] text-[#641B2E] focus:outline-none cursor-pointer border border-[#E8D5B5] touch-target"
            title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
            aria-label={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
          >
            {isWishlisted ? (
              <FaHeart className="text-base text-[#641B2E]" />
            ) : (
              <FaRegHeart className="text-base text-gray-500 hover:text-[#641B2E] transition-colors" />
            )}
          </button>
        </div>

        {/* Details Container */}
        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div className="text-xs min-w-0 flex-1">
              <span className="font-semibold text-[#641B2E] flex items-center gap-1 truncate" title={displayLocation}>
                <FaMapMarkerAlt className="shrink-0 text-[#C9A45C]" /> {displayLocation}
              </span>
              {stateName && (
                <div className="text-[10.5px] sm:text-[11px] text-gray-500 font-normal pl-4 truncate">
                  {stateName}{pinCode ? ` • ${pinCode}` : ""}
                </div>
              )}
            </div>

            {/* Rating Badge */}
            <div className="flex items-center gap-1 bg-[#FFF8ED] border border-[#E8D5B5] px-2 py-0.5 rounded-lg text-xs font-bold text-[#641B2E] shrink-0">
              <FaStar className="text-[#C9A45C] text-[11px]" />
              <span>{avgRating > 0 ? avgRating.toFixed(1) : "New"}</span>
              {numReviews > 0 && <span className="text-gray-400 font-normal">({numReviews})</span>}
            </div>
          </div>

          <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] group-hover:text-[#641B2E] transition-colors line-clamp-1 leading-snug">
            {service.title}
          </h3>

          {(service.vendor?.businessName || service.vendor?.name) && (
            <p className="text-[11px] font-semibold text-[#641B2E]/80 mt-0.5 truncate">
              By {service.vendor?.businessName || service.vendor?.name}
            </p>
          )}

          <p className="text-gray-600 text-xs mt-1.5 line-clamp-2 leading-relaxed">
            {service.description || "Premium royal wedding service for your special auspicious celebration."}
          </p>
        </div>
      </div>

      {/* Footer / Price & Actions */}
      <div className="p-4 sm:p-5 pt-3 flex flex-col gap-3 border-t border-[#E8D5B5]/40 mt-auto bg-[#FFF8ED]/30">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <span className="text-[10px] text-gray-500 block font-medium uppercase tracking-wider">Starting Price</span>
            <span className="font-heading text-lg sm:text-xl font-bold text-[#641B2E]">
              ₹{Number(service.price).toLocaleString("en-IN")}
            </span>
          </div>
          <span className="text-[10px] sm:text-[10.5px] font-semibold text-[#641B2E] bg-[#FFF8ED] border border-[#E8D5B5] px-2 sm:px-2.5 py-0.5 rounded-full whitespace-nowrap">
            Advance: ₹{Math.min(Number(service.price || 1000), 1000).toLocaleString("en-IN")}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to={`/service/${service._id}`}
            className="text-[#641B2E] bg-white hover:text-white hover:bg-[#641B2E] font-semibold text-xs py-2.5 px-2 sm:px-3 rounded-xl transition-colors border border-[#C9A45C]/70 touch-target flex items-center justify-center text-center min-w-0"
          >
            View Details
          </Link>

          <button
            type="button"
            onClick={handleBookNow}
            className="bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-2.5 px-2 sm:px-3 rounded-xl text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs border border-[#C9A45C]/30 cursor-pointer touch-target min-w-0"
          >
            <FaCalendarCheck className="text-[#C9A45C] shrink-0" /> Book Now
          </button>
        </div>
      </div>
    </div>
  );
};

export default ServiceCard;
