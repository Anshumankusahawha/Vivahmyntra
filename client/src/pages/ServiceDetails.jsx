import React, { useEffect, useState } from "react";
import { useParams, useNavigate, useLocation, useSearchParams, Link } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import BookingModal from "../components/BookingModal";
import AvailabilityCalendar from "../components/AvailabilityCalendar";
import {
  FaStar,
  FaHeart,
  FaRegHeart,
  FaMapMarkerAlt,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaCalendarCheck,
  FaCommentAlt,
  FaCheckCircle,
  FaPlus,
  FaLayerGroup,
  FaCheck,
  FaRedo,
  FaExclamationTriangle,
  FaHome,
} from "react-icons/fa";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";

const ServiceDetails = () => {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const serviceId = id || searchParams.get("id") || "";
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const { isClientLoggedIn } = useAuth();

  // All state declarations must occur before any hooks/effects (prevents TDZ ReferenceErrors)
  const [service, setService] = useState(null);
  const [activeImage, setActiveImage] = useState("");
  const [reviews, setReviews] = useState([]);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // Event Date state synced with AvailabilityCalendar & BookingModal
  const [selectedEventDate, setSelectedEventDate] = useState("");

  // Selected Options State for dynamic price calculation
  const [selectedOptions, setSelectedOptions] = useState([]);

  // Review Form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const token = localStorage.getItem("token");

  const shouldOpenBooking =
    searchParams.get("action") === "book" || location.state?.action === "book";

  const isVendorLoggedIn = Boolean(
    localStorage.getItem("vendorToken") || localStorage.getItem("role") === "vendor"
  );

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [serviceId]);

  // Smooth scroll to booking section when action=book is triggered
  useEffect(() => {
    if (!loading && service && shouldOpenBooking) {
      const timer = setTimeout(() => {
        const elem = document.getElementById("booking-section");
        if (elem) {
          elem.scrollIntoView({ behavior: "smooth" });
        }
      }, 350);
      return () => clearTimeout(timer);
    }
  }, [loading, service, shouldOpenBooking]);

  const handleBookNowClick = () => {
    if (!isClientLoggedIn) {
      showToast("Please log in or register to continue booking", "warning");
      const targetUrl = `/service/${serviceId}?action=book`;
      navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`, {
        state: {
          from: targetUrl,
          message: "Please log in or register to continue booking.",
        },
      });
      return;
    }

    const elem = document.getElementById("booking-section");
    if (elem) {
      elem.scrollIntoView({ behavior: "smooth" });
    }
  };

  useEffect(() => {
    if (serviceId) {
      fetchServiceData();
      fetchReviews();
      if (token) {
        checkWishlistStatus();
        checkReviewEligibility();
      }
    } else {
      setLoading(false);
      setErrorMessage("No service ID provided in the URL.");
    }
  }, [serviceId, token]);

  const fetchServiceData = async () => {
    if (!serviceId) return;
    try {
      setLoading(true);
      setErrorMessage("");
      const res = await API.get(`/services/${serviceId}`);
      if (res.data.success && res.data.service) {
        setService(res.data.service);
        setActiveImage(
          res.data.service.image ||
            (res.data.service.images && res.data.service.images[0]) ||
            ""
        );
      } else {
        setErrorMessage(res.data.message || "Service not found or no longer available");
      }
    } catch (error) {
      console.error("Fetch service error:", error);
      const msg =
        error.response?.data?.message ||
        (error.response?.status === 404
          ? "Service not found or no longer available"
          : error.response?.status === 400
          ? "Invalid Service ID specified"
          : "Failed to connect to service details server");
      setErrorMessage(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async () => {
    if (!serviceId) return;
    try {
      const res = await API.get(`/reviews/service/${serviceId}`);
      if (res.data.success) {
        setReviews(res.data.reviews || []);
      }
    } catch (error) {
      console.error("Fetch reviews error:", error);
    }
  };

  const checkWishlistStatus = async () => {
    if (!serviceId || !token) return;
    try {
      const res = await API.get("/wishlist/ids", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setIsWishlisted((res.data.wishlistIds || []).includes(serviceId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const checkReviewEligibility = async () => {
    if (!serviceId || !token) return;
    try {
      const res = await API.get(`/reviews/eligibility/${serviceId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setCanReview(res.data.canReview);
        setHasReviewed(res.data.hasReviewed);
        if (res.data.review) {
          setRating(res.data.review.rating);
          setComment(res.data.review.comment);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleWishlistToggle = async () => {
    if (!isClientLoggedIn) {
      showToast("Please log in to add services to your wishlist", "warning");
      const targetUrl = `/service/${serviceId}`;
      navigate(`/login?redirect=${encodeURIComponent(targetUrl)}`, {
        state: { from: targetUrl },
      });
      return;
    }

    try {
      const res = await API.post(
        `/wishlist/toggle/${serviceId}`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.data.success) {
        setIsWishlisted(res.data.isWishlisted);
        showToast(res.data.message, "success");
      }
    } catch (error) {
      showToast("Failed to update wishlist", "error");
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      showToast("Please log in to leave a review", "warning");
      return;
    }

    if (!comment.trim()) {
      showToast("Please write a review comment", "error");
      return;
    }

    try {
      setSubmittingReview(true);
      const res = await API.post(
        "/reviews",
        { serviceId, rating, comment },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (res.data.success) {
        showToast(res.data.message, "success");
        fetchReviews();
        fetchServiceData();
        setHasReviewed(true);
      }
    } catch (error) {
      showToast(error.response?.data?.message || "Could not submit review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  // Option selection toggle
  const handleToggleOption = (opt) => {
    const isSelected = selectedOptions.some(
      (item) => (item._id && opt._id && item._id === opt._id) || item.name === opt.name
    );

    if (isSelected) {
      setSelectedOptions(
        selectedOptions.filter(
          (item) => !((item._id && opt._id && item._id === opt._id) || item.name === opt.name)
        )
      );
    } else {
      setSelectedOptions([...selectedOptions, opt]);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white text-[#252126] font-body flex flex-col justify-between">
        <Navbar />
        <div className="max-w-6xl mx-auto py-24 px-6 w-full text-center">
          <div className="animate-spin rounded-full h-14 w-14 border-4 border-[#E8D5B5] border-t-[#641B2E] mx-auto shadow-sm"></div>
          <p className="mt-5 text-[#641B2E] font-heading font-bold text-base">Loading royal wedding service details...</p>
          <p className="text-gray-400 text-xs mt-1">Fetching verified vendor packages and date availability</p>
        </div>
        <Footer />
      </div>
    );
  }

  if (!service) {
    return (
      <div className="min-h-screen bg-[#FFF8ED]/30 text-[#252126] font-body flex flex-col justify-between">
        <Navbar />
        <div className="max-w-xl mx-auto py-20 px-6 text-center my-auto">
          <div className="bg-white rounded-3xl p-8 sm:p-10 shadow-lg border border-[#E8D5B5] space-y-4">
            <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center text-2xl mx-auto shadow-xs">
              <FaExclamationTriangle />
            </div>

            <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#3B101D]">
              Service Not Available
            </h2>

            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
              {errorMessage || "The wedding service you requested could not be found or may have been archived by the vendor partner."}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-3">
              <button
                type="button"
                onClick={fetchServiceData}
                className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-[#C9A45C] border border-[#C9A45C]/40 px-5 py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer shadow-xs"
              >
                <FaRedo /> Try Again
              </button>

              <Link
                to="/services"
                className="w-full sm:w-auto bg-[#FFF8ED] hover:bg-[#E8D5B5]/60 text-[#641B2E] border border-[#E8D5B5] px-5 py-2.5 rounded-xl font-bold text-xs transition flex items-center justify-center gap-2"
              >
                Browse All Services
              </Link>

              <Link
                to="/"
                className="w-full sm:w-auto bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 rounded-xl font-semibold text-xs transition flex items-center justify-center gap-1.5"
              >
                <FaHome /> Home
              </Link>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const avgRating = service.averageRating || 0;
  const numReviews = service.numReviews || 0;
  const basePrice = Number(service.price || 0);
  const optionsTotal = selectedOptions.reduce((sum, item) => sum + Number(item.price || 0), 0);
  const calculatedTotal = basePrice + optionsTotal;

  const svcVillage = service.location?.village || service.vendor?.location?.village || service.city || "";
  const svcDistrict = service.location?.district?.name || service.vendor?.location?.district?.name || "";
  const svcState = service.location?.state?.name || service.vendor?.location?.state?.name || "";
  const svcPincode = service.location?.pincode || service.vendor?.location?.pincode || "";
  const svcAddress = service.location?.address || service.vendor?.location?.address || service.vendor?.address || "";

  const subtitleLocation = svcVillage && svcDistrict ? `${svcVillage}, ${svcDistrict}` : svcVillage || svcDistrict || service.city || "";

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#252126] font-body flex flex-col selection:bg-[#C9A45C]/30 selection:text-[#641B2E]">
      <Navbar />

      <div className="max-w-6xl mx-auto py-6 sm:py-10 px-4 sm:px-8 w-full flex-grow">
        {/* Vendor Preview Mode Notice Banner */}
        {isVendorLoggedIn && (
          <div className="mb-6 bg-[#3B101D] text-white p-4 sm:p-5 rounded-2xl shadow-md border border-[#C9A45C]/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-2xl p-2 bg-[#641B2E] rounded-xl text-[#C9A45C] shrink-0">👁️</span>
              <div>
                <h4 className="font-heading font-bold text-sm text-[#E8D5B5]">Vendor Preview Mode</h4>
                <p className="text-xs text-[#E8D5B5]/80 mt-0.5">
                  You are previewing how couples view your royal wedding service package.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <Link
                to="/vendor/services"
                className="flex-1 sm:flex-initial text-center bg-white/10 hover:bg-white/20 text-white font-semibold px-4 py-2.5 rounded-xl text-xs transition border border-white/20 touch-target flex items-center justify-center"
              >
                ← My Services
              </Link>
              <Link
                to={`/vendor/edit-service/${service?._id || serviceId}`}
                className="flex-1 sm:flex-initial text-center bg-[#C9A45C] hover:bg-[#b88e44] text-[#3B101D] font-bold px-4 py-2.5 rounded-xl text-xs transition shadow-xs touch-target flex items-center justify-center"
              >
                ✏️ Edit Listing
              </Link>
            </div>
          </div>
        )}

        {/* Top Breadcrumb */}
        <div className="mb-4 sm:mb-6 flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-gray-500 font-medium overflow-x-auto scrollbar-none py-1">
          <Link to="/services" className="hover:text-[#641B2E] transition shrink-0">Services</Link>
          <span className="shrink-0">/</span>
          <span className="text-gray-800 shrink-0">{service.category}</span>
          <span className="shrink-0">/</span>
          <span className="text-[#641B2E] font-bold truncate max-w-[200px] sm:max-w-xs">{service.title}</span>
        </div>

        {/* Hero Details Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm border border-gray-100">
          {/* Image Side */}
          <div className="lg:col-span-6 relative flex flex-col gap-3 sm:gap-4">
            <div className="relative overflow-hidden h-64 sm:h-96 lg:h-[420px] rounded-2xl shadow-md border border-[#E8D5B5]">
              <img
                src={
                  activeImage ||
                  service.image ||
                  "https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=800&q=80"
                }
                alt={service.title}
                className="w-full h-full object-cover transition duration-300"
              />
              <button
                onClick={handleWishlistToggle}
                className="absolute top-3 right-3 sm:top-4 sm:right-4 p-2.5 sm:p-3 bg-white/95 backdrop-blur-md rounded-full shadow-md hover:bg-[#FFF8ED] transition text-[#641B2E] border border-[#E8D5B5] cursor-pointer touch-target flex items-center justify-center"
                title={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
                aria-label={isWishlisted ? "Remove from Wishlist" : "Add to Wishlist"}
              >
                {isWishlisted ? (
                  <FaHeart className="text-xl sm:text-2xl text-[#641B2E]" />
                ) : (
                  <FaRegHeart className="text-xl sm:text-2xl text-gray-500 hover:text-[#641B2E] transition" />
                )}
              </button>
            </div>

            {/* Gallery Thumbnails */}
            {service.images && service.images.length > 0 && (
              <div className="flex items-center gap-2.5 sm:gap-3 overflow-x-auto pb-2 scrollbar-none -mx-1 px-1">
                {service.images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(imgUrl)}
                    className={`w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer touch-target ${
                      activeImage === imgUrl ? "border-[#641B2E] ring-2 ring-[#C9A45C]/40" : "border-gray-200 opacity-70 hover:opacity-100"
                    }`}
                  >
                    <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info Side */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-3 mb-2.5 sm:mb-3">
                <span className="bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40 px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                  {service.category}
                </span>

                <div className="flex items-center gap-1.5 bg-[#FFF8ED] border border-[#E8D5B5] px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-xl text-xs sm:text-sm font-bold text-[#641B2E]">
                  <FaStar className="text-[#C9A45C] text-sm sm:text-base" />
                  <span>{avgRating > 0 ? avgRating.toFixed(1) : "New"}</span>
                  <span className="text-gray-400 font-normal text-[11px] sm:text-xs">({numReviews})</span>
                </div>
              </div>

              <h1 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-[#252126] leading-tight">
                {service.title}
              </h1>

              {subtitleLocation && (
                <p className="text-gray-600 font-medium text-xs sm:text-sm mt-1.5 sm:mt-2 flex items-center gap-1.5">
                  <FaMapMarkerAlt className="text-[#C9A45C] shrink-0" /> {subtitleLocation}
                </p>
              )}

              <div className="mt-5 sm:mt-6 bg-[#FFF8ED] p-4 sm:p-5 rounded-2xl border border-[#E8D5B5] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3.5 sm:gap-4">
                <div>
                  <span className="text-[10px] sm:text-xs text-gray-500 block font-medium">Base Service Price</span>
                  <span className="font-heading text-2xl sm:text-3xl font-bold text-[#641B2E]">
                    ₹{Number(service.price).toLocaleString("en-IN")}
                  </span>
                  {selectedOptions.length > 0 && (
                    <span className="text-xs text-emerald-800 font-bold block mt-0.5">
                      Selected Total: ₹{Number(calculatedTotal).toLocaleString("en-IN")}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={handleBookNowClick}
                  className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-6 py-3 rounded-xl shadow-xs transition text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 border border-[#C9A45C]/40 touch-target"
                >
                  <FaCalendarCheck className="text-[#C9A45C]" /> Book Now
                </button>
              </div>

              {/* Complete Location Details Card */}
              <div className="mt-5 sm:mt-6 bg-white p-3.5 sm:p-4 rounded-2xl border border-[#E8D5B5] space-y-2">
                <h3 className="text-xs font-bold text-[#641B2E] uppercase tracking-wider flex items-center gap-1.5 border-b border-[#E8D5B5]/60 pb-2">
                  <FaMapMarkerAlt className="text-[#C9A45C]" /> Location Details
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-gray-700 pt-1">
                  <p><span className="text-gray-400">Village / Locality:</span> <strong className="text-gray-900 font-bold">{svcVillage || "Not Specified"}</strong></p>
                  <p><span className="text-gray-400">District:</span> <strong className="text-gray-900 font-bold">{svcDistrict || "Not Specified"}</strong></p>
                  <p><span className="text-gray-400">State:</span> <strong className="text-gray-900 font-bold">{svcState || "Not Specified"}</strong></p>
                  <p><span className="text-gray-400">Pincode:</span> <strong className="text-gray-900 font-bold">{svcPincode || "Not Specified"}</strong></p>
                </div>
                {svcAddress && (
                  <p className="text-xs text-gray-700 mt-2 pt-2 border-t border-[#E8D5B5]/60">
                    <span className="text-gray-400 block mb-0.5">Full Address:</span>
                    <strong className="text-gray-900 font-bold leading-relaxed">{svcAddress}</strong>
                  </p>
                )}
              </div>

              <div className="mt-5 sm:mt-6">
                <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">Description</h3>
                <p className="text-gray-600 text-xs sm:text-sm leading-relaxed whitespace-pre-line">
                  {service.description || "No description provided."}
                </p>
              </div>

              {/* About the Vendor Info Card */}
              <div className="mt-6 sm:mt-8 bg-[#FFF8ED] p-4 sm:p-5 rounded-2xl border border-[#E8D5B5] shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5 pb-2.5 border-b border-[#E8D5B5]">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#641B2E] flex items-center gap-2">
                    <FaUser className="text-[#C9A45C]" /> About the Vendor
                  </h3>
                  {service.vendor?._id && (
                    <Link
                      to={`/vendor/${service.vendor._id}`}
                      className="text-xs font-bold text-[#641B2E] hover:text-[#3B101D] hover:underline flex items-center gap-1"
                    >
                      View Profile →
                    </Link>
                  )}
                </div>

                <div className="flex items-start gap-3 sm:gap-4">
                  {/* Vendor Avatar */}
                  <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl bg-white border border-[#C9A45C]/40 shadow-xs overflow-hidden flex items-center justify-center text-[#641B2E] font-heading font-bold text-lg sm:text-xl shrink-0">
                    {service.vendor?.profileImage ? (
                      <img src={service.vendor.profileImage} alt={service.vendor.name} className="w-full h-full object-cover" />
                    ) : (
                      service.vendor?.name?.charAt(0) || "V"
                    )}
                  </div>

                  <div className="space-y-1 text-xs text-gray-600 min-w-0">
                    <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                      <h4 className="font-extrabold text-gray-900 text-sm truncate">
                        {service.vendor?.businessName || service.vendor?.name || "Royal Vendor"}
                      </h4>
                      {(service.vendor?.isVerified || service.vendor?.verificationStatus === "Verified") && (
                        <span className="bg-emerald-100 text-emerald-800 text-[9.5px] sm:text-[10px] font-black px-2 py-0.5 rounded-full flex items-center gap-1">
                          <FaCheckCircle className="text-emerald-600" /> Verified ✓
                        </span>
                      )}
                    </div>

                    <p className="text-gray-500 font-semibold text-[11px] sm:text-xs">By {service.vendor?.name}</p>

                    <div className="flex items-center gap-2 sm:gap-3 pt-0.5 text-[10.5px] sm:text-[11px] text-gray-600 flex-wrap">
                      {(service.vendor?.city || service.vendor?.location?.city?.name) && (
                        <span className="flex items-center gap-1 text-[#641B2E] font-bold">
                          <FaMapMarkerAlt /> {service.vendor.location?.city?.name || service.vendor.city}
                          {service.vendor.location?.state?.name ? `, ${service.vendor.location.state.name}` : ""}
                        </span>
                      )}

                      {service.vendor?.experienceYears > 0 && (
                        <span className="font-bold text-amber-700">
                          • {service.vendor.experienceYears} Yrs Exp.
                        </span>
                      )}

                      {avgRating > 0 && (
                        <span className="font-bold text-gray-800 flex items-center gap-0.5">
                          ⭐ {avgRating.toFixed(1)} ({numReviews})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Quick Action Contact Buttons */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 mt-4 pt-3 border-t border-gray-100">
                  {service.vendor?.phone && (
                    <a
                      href={`https://wa.me/${String(service.vendor?.whatsappNumber || service.vendor?.phone || "").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
                        `Hi ${service.vendor?.name}, I saw your service "${service.title}" on VivahMyntra and would like to inquire.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition shadow-xs touch-target"
                    >
                      WhatsApp Vendor
                    </a>
                  )}

                  {service.vendor?.phone && (
                    <a
                      href={`tel:${service.vendor.phone}`}
                      className="flex-1 bg-gray-900 hover:bg-gray-800 text-white font-bold py-2.5 px-3 rounded-xl text-xs flex items-center justify-center gap-1.5 transition shadow-xs touch-target"
                    >
                      Call {service.vendor.phone}
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* AVAILABLE SERVICE OPTIONS / ADD-ONS SECTION */}
        <div className="mt-8 sm:mt-10 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm border border-gray-100">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#E8D5B5]/60 pb-4 sm:pb-6 mb-5 sm:mb-6 gap-2">
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] flex items-center gap-2">
                <FaLayerGroup className="text-[#C9A45C]" /> Available Add-ons & Options
              </h2>
              <p className="text-gray-500 text-xs sm:text-sm mt-1">
                Customize your booking by selecting additional service options offered by this vendor.
              </p>
            </div>

            {service.options && service.options.length > 0 && (
              <span className="self-start sm:self-auto text-xs font-bold text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/40 px-3 py-1 rounded-full">
                {selectedOptions.length} of {service.options.length} Selected
              </span>
            )}
          </div>

          {/* Options Cards Grid */}
          {!service.options || service.options.length === 0 ? (
            <div className="bg-[#FFF8ED] p-5 sm:p-6 rounded-2xl border border-[#E8D5B5] text-center text-xs sm:text-sm text-gray-500">
              <p className="font-bold text-gray-800">Base Service Only</p>
              <p className="text-xs text-gray-500 mt-1">No additional add-on options available for this listing. You can proceed with standard booking below.</p>
            </div>
          ) : (
            <div className="space-y-5 sm:space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
                {service.options.map((opt, idx) => {
                  const isSelected = selectedOptions.some(
                    (item) => (item._id && opt._id && item._id === opt._id) || item.name === opt.name
                  );

                  return (
                    <div
                      key={opt._id || idx}
                      onClick={() => handleToggleOption(opt)}
                      className={`p-4 sm:p-5 rounded-2xl border transition cursor-pointer flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 ${
                        isSelected
                          ? "bg-[#FFF8ED] border-[#C9A45C] shadow-md ring-2 ring-[#C9A45C]/30"
                          : "bg-white border-[#E8D5B5] hover:border-[#C9A45C] shadow-xs"
                      }`}
                    >
                      <div className="flex items-center gap-3 sm:gap-4 min-w-0 w-full sm:w-auto">
                        {opt.image ? (
                          <img
                            src={opt.image}
                            alt={opt.name}
                            className="w-14 h-14 sm:w-16 sm:h-16 object-cover rounded-xl shrink-0 border border-[#E8D5B5] shadow-xs"
                          />
                        ) : (
                          <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded-xl shrink-0 flex items-center justify-center font-heading font-black text-lg sm:text-xl shadow-inner">
                            ₹
                          </div>
                        )}

                        <div className="min-w-0 flex-1">
                          <h4 className="font-heading font-bold text-[#252126] text-sm sm:text-base truncate">{opt.name}</h4>
                          <span className="text-sm sm:text-base font-bold text-[#641B2E] block mt-0.5">
                            +₹{Number(opt.price).toLocaleString("en-IN")}
                          </span>
                          {opt.description && (
                            <p className="text-xs text-gray-500 line-clamp-2 mt-0.5">{opt.description}</p>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 self-end sm:self-auto w-full sm:w-auto">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleToggleOption(opt);
                          }}
                          className={`w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition touch-target ${
                            isSelected
                              ? "bg-[#641B2E] text-white shadow-xs border border-[#C9A45C]/40"
                              : "bg-[#FFF8ED] hover:bg-[#E8D5B5] text-[#641B2E] border border-[#E8D5B5]"
                          }`}
                        >
                          {isSelected ? (
                            <>
                              <FaCheck /> Selected
                            </>
                          ) : (
                            <>
                              <FaPlus /> Select
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Dynamic Price Breakdown Box */}
              <div className="bg-[#3B101D] text-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-lg border border-[#C9A45C]/40 space-y-3">
                <div className="flex items-center justify-between border-b border-[#641B2E] pb-3">
                  <h4 className="font-bold text-xs text-[#C9A45C] uppercase tracking-wider flex items-center gap-2">
                    <FaLayerGroup /> Dynamic Price Breakdown
                  </h4>
                  <span className="text-xs text-[#E8D5B5]/70">Live Calculation</span>
                </div>

                <div className="space-y-2 text-xs sm:text-sm text-[#E8D5B5]/90">
                  <div className="flex justify-between gap-3">
                    <span className="min-w-0 break-words">Base Service Package ({service.title})</span>
                    <span className="font-bold text-white shrink-0">₹{Number(basePrice).toLocaleString("en-IN")}</span>
                  </div>

                  {selectedOptions.map((opt, i) => (
                    <div key={i} className="flex justify-between gap-3 text-xs text-[#E8D5B5] pl-4 border-l-2 border-[#C9A45C]">
                      <span className="min-w-0 break-words">✓ {opt.name}</span>
                      <span className="font-semibold shrink-0">+₹{Number(opt.price).toLocaleString("en-IN")}</span>
                    </div>
                  ))}

                  <div className="pt-3 border-t border-[#641B2E] flex justify-between items-center gap-3 text-sm sm:text-lg">
                    <span className="font-heading font-bold text-white">Total Calculated Price</span>
                    <span className="font-heading text-xl sm:text-2xl font-bold text-[#C9A45C] shrink-0">
                      ₹{Number(calculatedTotal).toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Booking Section */}
        <div id="booking-section" className="mt-8 sm:mt-10 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-xs border border-[#E8D5B5] space-y-6 sm:space-y-8 scroll-mt-8">
          <div>
            <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] mb-1.5 sm:mb-2 flex items-center gap-2">
              <FaCalendarCheck className="text-[#C9A45C]" /> Check Date Availability & Reserve Service
            </h2>
            <p className="text-gray-500 text-xs sm:text-sm">
              Select your event date on the interactive calendar below to check vendor availability before submitting your booking.
            </p>
          </div>

          {/* Interactive Availability Calendar */}
          <AvailabilityCalendar
            vendorId={service.vendor?._id}
            selectedDate={selectedEventDate}
            onDateSelect={(dateStr) => setSelectedEventDate(dateStr)}
          />

          {/* Booking Request Form */}
          <BookingModal
            serviceId={service._id}
            vendorId={service.vendor?._id}
            selectedOptions={selectedOptions}
            basePrice={basePrice}
            totalAmount={calculatedTotal}
            selectedEventDate={selectedEventDate}
            onDateChange={(dateStr) => setSelectedEventDate(dateStr)}
            onSuccess={fetchServiceData}
          />
        </div>

        {/* Reviews & Ratings Section */}
        <div className="mt-8 sm:mt-10 bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-xs border border-[#E8D5B5]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8D5B5]/60 pb-4 sm:pb-6 mb-5 sm:mb-6">
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] flex items-center gap-2">
                <FaCommentAlt className="text-[#C9A45C] shrink-0" /> Customer Reviews & Ratings
              </h2>
              <p className="text-gray-500 text-xs sm:text-sm mt-1">
                Verified reviews from customers who have booked this service.
              </p>
            </div>

            <div className="text-left sm:text-right shrink-0">
              <span className="font-heading text-2xl sm:text-3xl font-bold text-[#252126]">{avgRating > 0 ? avgRating.toFixed(1) : "0.0"}</span>
              <div className="flex items-center sm:justify-end text-[#C9A45C] text-xs sm:text-sm my-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <FaStar key={star} className={star <= Math.round(avgRating) ? "text-[#C9A45C]" : "text-gray-200"} />
                ))}
              </div>
              <span className="text-[11px] sm:text-xs text-gray-500 font-medium">{numReviews} ratings</span>
            </div>
          </div>

          {/* Add Review Form */}
          {token && canReview && (
            <form onSubmit={handleReviewSubmit} className="mb-6 sm:mb-8 bg-[#FFF8ED] p-4 sm:p-6 rounded-2xl border border-[#E8D5B5]">
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1 sm:mb-2">
                {hasReviewed ? "Update Your Review" : "Leave a Review"}
              </h3>
              <p className="text-xs text-gray-500 mb-3 sm:mb-4">
                Rate your experience and help others plan their dream wedding.
              </p>

              {/* Star Rating Selection */}
              <div className="flex items-center gap-1.5 sm:gap-2 mb-4 flex-wrap">
                <span className="text-xs font-bold text-gray-700 mr-2 uppercase tracking-wider">Your Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="text-xl sm:text-2xl transition hover:scale-105 focus:outline-none cursor-pointer touch-target"
                    aria-label={`Rate ${star} stars`}
                  >
                    <FaStar className={star <= rating ? "text-[#C9A45C]" : "text-gray-300"} />
                  </button>
                ))}
                <span className="text-xs font-bold text-[#641B2E] ml-2">{rating} Stars</span>
              </div>

              <textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share details of your experience with this vendor..."
                rows="3"
                required
                className="w-full p-3 sm:p-3.5 border border-[#E8D5B5] rounded-xl bg-white focus:outline-none focus:border-[#C9A45C] text-xs sm:text-sm"
              />

              <button
                type="submit"
                disabled={submittingReview}
                className="mt-3 bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-6 py-2.5 rounded-xl text-xs sm:text-sm transition shadow-xs border border-[#C9A45C]/30 cursor-pointer touch-target"
              >
                {submittingReview ? "Submitting..." : hasReviewed ? "Update Review" : "Submit Review"}
              </button>
            </form>
          )}

          {!token && (
            <div className="bg-[#FFF8ED] p-4 rounded-xl text-center text-xs text-gray-600 mb-6 border border-[#E8D5B5]">
              Please <Link to="/login" className="text-[#641B2E] font-bold hover:underline">Sign In</Link> as a customer to leave a review.
            </div>
          )}

          {token && !canReview && (
            <div className="bg-[#FFF8ED] p-4 rounded-xl text-xs text-[#641B2E] mb-6 border border-[#C9A45C]/40">
              💡 <strong>Note:</strong> Reviews can only be submitted by customers who have booked this service.
            </div>
          )}

          {/* Reviews List */}
          <div className="space-y-3 sm:space-y-4">
            {reviews.length === 0 ? (
              <div className="text-center py-8 text-gray-400">
                <p className="text-xs sm:text-sm">No reviews yet for this service. Be the first to review after booking!</p>
              </div>
            ) : (
              reviews.map((rev) => (
                <div key={rev._id} className="p-4 sm:p-5 bg-gray-50 rounded-2xl border border-gray-100">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#641B2E] text-[#E8D5B5] font-bold flex items-center justify-center text-sm sm:text-base shadow-xs shrink-0 border border-[#C9A45C]/40">
                        {rev.user?.name ? rev.user.name.charAt(0).toUpperCase() : "U"}
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-bold text-gray-900 text-xs sm:text-sm truncate">{rev.user?.name || "Verified Customer"}</h4>
                        <span className="text-[10px] sm:text-[11px] text-gray-400">
                          {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                            year: "numeric",
                            month: "short",
                            day: "numeric",
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center text-[#C9A45C] text-xs shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <FaStar key={s} className={s <= rev.rating ? "text-[#C9A45C]" : "text-gray-200"} />
                      ))}
                    </div>
                  </div>

                  <p className="text-gray-700 text-xs sm:text-sm mt-2 leading-relaxed">
                    "{rev.comment}"
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default ServiceDetails;