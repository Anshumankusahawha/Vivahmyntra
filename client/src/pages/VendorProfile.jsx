import React, { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import ServiceCard from "../components/ServiceCard";
import OrnamentalDivider from "../components/OrnamentalDivider";
import {
  FaCheckCircle,
  FaPhoneAlt,
  FaWhatsapp,
  FaMapMarkerAlt,
  FaEnvelope,
  FaStore,
  FaBriefcase,
  FaStar,
  FaCalendarCheck,
  FaClock,
  FaCommentAlt,
  FaExternalLinkAlt,
  FaShieldAlt,
  FaUserCheck,
  FaAward,
  FaArrowRight,
  FaHome,
  FaShareAlt,
  FaCheck,
  FaLayerGroup,
} from "react-icons/fa";

const formatWhatsAppNumber = (phone) => {
  if (!phone) return "";
  let digits = String(phone).replace(/[^0-9]/g, "");
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
  return digits;
};

const VendorProfile = () => {
  const { id, vendorId } = useParams();
  const activeVendorId = vendorId || id;

  const [vendor, setVendor] = useState(null);
  const [services, setServices] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [trustMetrics, setTrustMetrics] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!activeVendorId) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    fetchVendorProfile();
  }, [activeVendorId]);

  const fetchVendorProfile = async () => {
    try {
      setLoading(true);
      setNotFound(false);

      // Attempt primary public vendor profile endpoint with fallback
      let res;
      try {
        res = await API.get(`/auth/vendor-profile/${activeVendorId}`);
      } catch (err) {
        if (err.response?.status === 404) {
          throw err;
        }
        res = await API.get(`/vendor/${activeVendorId}`);
      }

      if (res.data?.success && res.data.vendor) {
        setVendor(res.data.vendor);
        setServices(res.data.services || []);
        setReviews(res.data.reviews || []);
        setTrustMetrics(res.data.trustMetrics || null);
        setNotFound(false);
      } else {
        setNotFound(true);
      }
    } catch (error) {
      console.error("Fetch Vendor Profile Error:", error);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  const handleShare = () => {
    if (navigator?.clipboard) {
      navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const scrollToServices = () => {
    const el = document.getElementById("services-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col font-body">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center p-6 text-center">
          <div className="relative mb-6">
            <div className="w-16 h-16 rounded-full border-4 border-[#E8D5B5] border-t-[#641B2E] animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-[#641B2E]">
              VM
            </div>
          </div>
          <h3 className="font-heading text-xl font-bold text-[#3B101D] mb-1">
            Loading Vendor Profile
          </h3>
          <p className="text-gray-500 text-xs sm:text-sm max-w-sm">
            Fetching verified credentials, wedding packages, and customer reviews...
          </p>
        </div>
        <Footer />
      </div>
    );
  }

  // 404 / Missing Vendor State
  if (notFound || !vendor) {
    return (
      <div className="min-h-screen bg-[#FFF8ED]/40 flex flex-col font-body">
        <Navbar />
        <div className="flex-grow flex flex-col items-center justify-center p-6 sm:p-10 text-center">
          <div className="max-w-lg w-full bg-white rounded-3xl p-8 sm:p-12 shadow-xl border border-[#E8D5B5] space-y-6">
            <div className="w-20 h-20 rounded-3xl bg-[#FFF8ED] border-2 border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-3xl mx-auto shadow-xs">
              <FaStore />
            </div>

            <div>
              <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
                404 • Not Found
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#3B101D]">
                Vendor Profile Unavailable
              </h2>
              <OrnamentalDivider />
              <p className="text-gray-600 text-xs sm:text-sm mt-3 leading-relaxed">
                We couldn't find an active wedding partner for this profile link. The vendor may have updated their listings, or the address might be incorrect.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Link
                to="/"
                className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-2.5 px-6 rounded-xl text-xs transition border border-[#C9A45C]/40 flex items-center justify-center gap-2 shadow-xs"
              >
                <FaHome /> Return to Home
              </Link>

              <Link
                to="/services"
                className="w-full sm:w-auto bg-[#FFF8ED] hover:bg-[#E8D5B5]/60 text-[#641B2E] font-semibold py-2.5 px-6 rounded-xl text-xs transition border border-[#E8D5B5] flex items-center justify-center gap-2"
              >
                <FaStore /> Explore Verified Services
              </Link>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  // Safe Location Fields
  const locState = vendor.location?.state?.name || "";
  const locDistrict = vendor.location?.district?.name || "";
  const locCity = vendor.city || vendor.location?.village || vendor.location?.city?.name || "";
  const locVillage = vendor.location?.village || "";
  const locPincode = vendor.location?.pincode || "";
  const locAddress = vendor.location?.address || vendor.address || "";
  const displayLocation = [locCity, locDistrict, locState].filter(Boolean).join(", ") || vendor.city || "India";

  // Safe Verification & WhatsApp
  const isVerified = Boolean(vendor.isVerified || vendor.verificationStatus === "Verified");
  const rawPhone = vendor.whatsappNumber || vendor.phone || "";
  const internationalWhatsApp = formatWhatsAppNumber(rawPhone);
  const whatsappUrl = internationalWhatsApp
    ? `https://wa.me/${internationalWhatsApp}?text=${encodeURIComponent(
        `Hi ${vendor.businessName || vendor.name}, I found your profile on VivahMyntra and would like to inquire about your wedding services.`
      )}`
    : null;

  // Categories list
  const availableCategories = [
    "All",
    ...new Set(
      [vendor.category, ...(trustMetrics?.serviceCategories || []), ...services.map((s) => s.category)].filter(
        Boolean
      )
    ),
  ];

  const filteredServices =
    selectedCategory === "All"
      ? services
      : services.filter((s) => s.category === selectedCategory);

  const businessDisplayName = vendor.businessName || vendor.name || "Wedding Professional";
  const ownerDisplayName = vendor.name || "Verified Partner";
  const avgRating = trustMetrics?.averageRating || 0;
  const totalReviews = trustMetrics?.totalReviews || reviews.length || 0;
  const experienceYears = trustMetrics?.experienceYears || vendor.experienceYears || 0;
  const completedBookings = trustMetrics?.completedBookings || 0;

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 text-[#252126] font-body flex flex-col selection:bg-[#C9A45C]/30 selection:text-[#641B2E]">
      <Navbar />

      {/* Hero Cover Banner */}
      <div className="relative h-64 sm:h-72 md:h-80 w-full bg-[#3B101D] overflow-hidden">
        {/* Subtle royal pattern */}
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#C9A45C_1.5px,transparent_1.5px)] [background-size:24px_24px]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#3B101D] via-transparent to-black/30" />

        {vendor.coverImage ? (
          <img
            src={vendor.coverImage}
            alt={businessDisplayName}
            className="w-full h-full object-cover opacity-60"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center opacity-10">
            <FaStore className="text-9xl text-[#C9A45C]" />
          </div>
        )}

        {/* Top Breadcrumb & Share Pill */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full pt-4 sm:pt-6 relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs text-[#E8D5B5]/90">
          <div className="flex items-center gap-2 flex-wrap min-w-0">
            <Link to="/" className="hover:text-white transition">Home</Link>
            <span>/</span>
            <Link to="/services" className="hover:text-white transition">Vendors</Link>
            <span>/</span>
            <span className="text-white font-semibold truncate max-w-[160px] sm:max-w-none">
              {businessDisplayName}
            </span>
          </div>

          <button
            type="button"
            onClick={handleShare}
            className="bg-black/30 hover:bg-black/50 text-[#E8D5B5] hover:text-white border border-[#C9A45C]/40 px-3 py-1.5 rounded-full text-xs transition flex items-center gap-1.5 backdrop-blur-md cursor-pointer shrink-0"
            title="Share this vendor profile"
          >
            {copied ? <FaCheck className="text-emerald-400" /> : <FaShareAlt />}
            <span>{copied ? "Link Copied!" : "Share Profile"}</span>
          </button>
        </div>
      </div>

      {/* Vendor Profile Header Card */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full -mt-12 sm:-mt-20 md:-mt-24 relative z-10 mb-8 sm:mb-10">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-[0_12px_40px_rgba(59,16,29,0.08)] border border-[#E8D5B5] flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 w-full">
            {/* Vendor Avatar */}
            <div className="w-24 h-24 sm:w-28 sm:h-28 md:w-32 md:h-32 rounded-3xl bg-[#FFF8ED] border-4 border-white shadow-lg overflow-hidden flex items-center justify-center text-[#641B2E] font-heading font-bold text-3xl sm:text-4xl shrink-0">
              {vendor.profileImage ? (
                <img src={vendor.profileImage} alt={businessDisplayName} className="w-full h-full object-cover" />
              ) : (
                businessDisplayName.charAt(0) || "V"
              )}
            </div>

            {/* Business Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="font-heading text-2xl sm:text-3xl md:text-4xl font-bold text-[#252126] tracking-tight">
                  {businessDisplayName}
                </h1>
                {isVerified && (
                  <span className="bg-[#FFF8ED] text-[#641B2E] text-xs font-bold px-3 py-1 rounded-full border border-[#C9A45C] flex items-center gap-1 shadow-xs">
                    <span className="text-[#C9A45C]">✓</span> Verified Partner
                  </span>
                )}
              </div>

              {/* Owner & Quick Badges */}
              <div className="text-gray-600 text-xs sm:text-sm mt-2 flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1.5">
                  <FaUserCheck className="text-[#C9A45C]" />
                  <span>Owned & Managed by <strong>{ownerDisplayName}</strong></span>
                </span>

                {displayLocation && (
                  <span className="flex items-center gap-1.5 text-[#641B2E] font-semibold">
                    <FaMapMarkerAlt className="text-[#C9A45C]" />
                    <span>{displayLocation}</span>
                  </span>
                )}

                {experienceYears > 0 && (
                  <span className="flex items-center gap-1.5 text-amber-800 font-bold bg-[#FFF8ED] px-2.5 py-0.5 rounded-lg border border-[#E8D5B5]">
                    <FaBriefcase className="text-[#C9A45C]" /> {experienceYears} Years Experience
                  </span>
                )}

                {vendor.establishmentYear && (
                  <span className="text-gray-500 text-xs">
                    Est. {vendor.establishmentYear}
                  </span>
                )}
              </div>

              {/* Categories Pills */}
              {availableCategories.filter((c) => c !== "All").length > 0 && (
                <div className="flex items-center gap-1.5 mt-3 flex-wrap">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mr-1 flex items-center gap-1">
                    <FaLayerGroup className="text-[#C9A45C]" /> Categories:
                  </span>
                  {availableCategories.filter((c) => c !== "All").map((cat) => (
                    <span
                      key={cat}
                      className="bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40 text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
                    >
                      {cat}
                    </span>
                  ))}
                </div>
              )}

              {/* Description */}
              <p className="text-gray-600 text-xs sm:text-sm mt-3 leading-relaxed max-w-3xl">
                {vendor.businessDescription ||
                  `Premier wedding professional based in ${displayLocation}. Partnered with VivahMyntra to deliver exquisite celebrations, premium event experiences, and trustworthy wedding hospitality.`}
              </p>
            </div>
          </div>

          {/* Action Buttons Column */}
          <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 w-full lg:w-56 shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-[#E8D5B5]/60">
            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full bg-emerald-700 hover:bg-emerald-800 text-white font-semibold py-2.5 px-4 rounded-xl transition shadow-xs flex items-center justify-center gap-2 text-xs sm:text-sm"
                title="Chat with vendor on WhatsApp"
              >
                <FaWhatsapp className="text-base" /> WhatsApp Vendor
              </a>
            )}

            {vendor.phone && (
              <a
                href={`tel:${vendor.phone}`}
                className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-2.5 px-4 rounded-xl transition shadow-xs flex items-center justify-center gap-2 text-xs sm:text-sm border border-[#C9A45C]/30"
              >
                <FaPhoneAlt className="text-xs" /> Call {vendor.phone}
              </a>
            )}

            {vendor.email && (
              <a
                href={`mailto:${vendor.email}`}
                className="w-full bg-[#FFF8ED] hover:bg-[#E8D5B5]/50 text-[#641B2E] font-semibold py-2 px-4 rounded-xl transition border border-[#E8D5B5] flex items-center justify-center gap-2 text-xs"
              >
                <FaEnvelope className="text-xs text-[#C9A45C]" /> Email Vendor
              </a>
            )}

            <button
              type="button"
              onClick={scrollToServices}
              className="w-full text-[#641B2E] hover:text-[#3B101D] font-bold text-xs py-1.5 px-3 rounded-xl transition flex items-center justify-center gap-1.5 hover:underline cursor-pointer"
            >
              <FaStore className="text-[#C9A45C]" /> Browse Packages ({services.length})
            </button>
          </div>
        </div>
      </div>

      {/* Main Grid: Left Trust & Location, Right Services & Reviews */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 w-full flex-grow mb-16 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Trust Information Card & Detailed Location */}
        <div className="lg:col-span-4 space-y-6">
          {/* Trust Indicators Card */}
          <div className="bg-[#FFF8ED] rounded-3xl p-6 shadow-xs border border-[#E8D5B5] space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#641B2E] flex items-center gap-2 border-b border-[#E8D5B5] pb-3">
              <FaShieldAlt className="text-[#C9A45C]" /> Partner Trust Indicators
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 bg-white rounded-2xl border border-[#E8D5B5] text-center shadow-xs">
                <span className="font-heading text-xl font-bold text-[#641B2E] block">
                  ⭐ {avgRating > 0 ? avgRating.toFixed(1) : "New"}
                </span>
                <span className="text-gray-500 font-semibold block mt-0.5 text-[11px]">
                  {totalReviews} Customer Reviews
                </span>
              </div>

              <div className="p-3.5 bg-white rounded-2xl border border-[#E8D5B5] text-center shadow-xs">
                <span className="font-heading text-xl font-bold text-[#641B2E] block">
                  {experienceYears > 0 ? `${experienceYears} Yrs` : "Trusted"}
                </span>
                <span className="text-gray-500 font-semibold block mt-0.5 text-[11px]">Experience</span>
              </div>

              <div className="p-3.5 bg-white rounded-2xl border border-[#E8D5B5] text-center shadow-xs">
                <span className="font-heading text-xl font-bold text-[#641B2E] block">
                  {completedBookings}
                </span>
                <span className="text-gray-500 font-semibold block mt-0.5 text-[11px]">Completed Weddings</span>
              </div>

              <div className="p-3.5 bg-white rounded-2xl border border-[#E8D5B5] text-center shadow-xs">
                <span className="font-heading text-xl font-bold text-[#641B2E] block">
                  {services.length}
                </span>
                <span className="text-gray-500 font-semibold block mt-0.5 text-[11px]">Active Packages</span>
              </div>
            </div>

            {/* Verification Checklist */}
            <div className="pt-2 border-t border-[#E8D5B5] space-y-2 text-xs">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block mb-1">
                Verification Details
              </span>

              <div className="flex items-center justify-between gap-2 text-gray-700">
                <span className="flex items-center gap-1.5 min-w-0">
                  <FaCheckCircle className={isVerified ? "text-emerald-600 shrink-0" : "text-gray-300 shrink-0"} />
                  <span>Partner Verification</span>
                </span>
                <strong className={`${isVerified ? "text-emerald-700 font-bold" : "text-gray-500"} text-right shrink-0`}>
                  {isVerified ? "Approved & Verified" : "Under Review"}
                </strong>
              </div>

              {trustMetrics?.aadhaarVerified && (
                <div className="flex items-center justify-between text-gray-700">
                  <span className="flex items-center gap-1.5">
                    <FaCheckCircle className="text-emerald-600" />
                    <span>Government Identity</span>
                  </span>
                  <strong className="text-emerald-700 font-bold">Verified</strong>
                </div>
              )}

              {trustMetrics?.panVerified && (
                <div className="flex items-center justify-between text-gray-700">
                  <span className="flex items-center gap-1.5">
                    <FaCheckCircle className="text-emerald-600" />
                    <span>Business PAN / Tax</span>
                  </span>
                  <strong className="text-emerald-700 font-bold">Verified</strong>
                </div>
              )}

              {trustMetrics?.bankVerified && (
                <div className="flex items-center justify-between text-gray-700">
                  <span className="flex items-center gap-1.5">
                    <FaCheckCircle className="text-emerald-600" />
                    <span>Bank Account</span>
                  </span>
                  <strong className="text-emerald-700 font-bold">Verified</strong>
                </div>
              )}
            </div>

            <div className="space-y-2 text-xs pt-3 border-t border-[#E8D5B5] text-gray-600">
              <p className="flex items-center justify-between">
                <span className="text-gray-500">Response Rate:</span>
                <strong className="text-emerald-700 font-bold">{trustMetrics?.responseRate || "98%"}</strong>
              </p>
              <p className="flex items-center justify-between">
                <span className="text-gray-500">Typical Response:</span>
                <strong className="text-[#3B101D] font-bold">{trustMetrics?.responseTime || "< 2 Hours"}</strong>
              </p>
              {vendor.createdAt && (
                <p className="flex items-center justify-between">
                  <span className="text-gray-500">Partner Since:</span>
                  <strong className="text-gray-800 font-semibold">
                    {new Date(vendor.createdAt).toLocaleDateString("en-IN", {
                      month: "short",
                      year: "numeric",
                    })}
                  </strong>
                </p>
              )}
            </div>
          </div>

          {/* Business Base Location Card */}
          <div className="bg-white rounded-3xl p-6 shadow-xs border border-[#E8D5B5] space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#641B2E] flex items-center gap-2 border-b border-[#E8D5B5] pb-3">
              <FaMapMarkerAlt className="text-[#C9A45C]" /> Business Base Location
            </h3>

            <div className="space-y-2.5 text-xs text-gray-600">
              {locVillage && (
                <div className="flex justify-between gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400 shrink-0">Village / Locality:</span>
                  <strong className="text-gray-800 font-semibold text-right break-words">{locVillage}</strong>
                </div>
              )}
              {locDistrict && (
                <div className="flex justify-between gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400 shrink-0">District:</span>
                  <strong className="text-gray-800 font-semibold text-right break-words">{locDistrict}</strong>
                </div>
              )}
              {locState && (
                <div className="flex justify-between gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400 shrink-0">State:</span>
                  <strong className="text-gray-800 font-semibold text-right break-words">{locState}</strong>
                </div>
              )}
              {locPincode && (
                <div className="flex justify-between gap-2 py-1 border-b border-gray-100">
                  <span className="text-gray-400 shrink-0">Pincode:</span>
                  <strong className="text-gray-800 font-semibold text-right">{locPincode}</strong>
                </div>
              )}
              {locAddress && (
                <div className="py-1">
                  <span className="text-gray-400 block mb-0.5">Full Operational Address:</span>
                  <strong className="text-gray-800 font-semibold leading-relaxed block bg-[#FFF8ED] p-2.5 rounded-xl border border-[#E8D5B5]/60">
                    {locAddress}
                  </strong>
                </div>
              )}
            </div>

            {vendor.location?.mapUrl && (
              <a
                href={vendor.location.mapUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 w-full bg-[#FFF8ED] hover:bg-[#E8D5B5]/50 text-[#641B2E] font-bold py-2.5 px-4 rounded-xl text-xs flex items-center justify-center gap-2 transition border border-[#E8D5B5]"
              >
                <FaExternalLinkAlt /> Open on Google Maps
              </a>
            )}
          </div>
        </div>

        {/* Right Column: Services Offered & Customer Reviews */}
        <div className="lg:col-span-8 space-y-10">
          {/* Services Offered Section */}
          <div id="services-section" className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-[#E8D5B5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-[#E8D5B5]">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#C9A45C] block mb-0.5">
                  Handcrafted Packages
                </span>
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] flex items-center gap-2">
                  <FaStore className="text-[#641B2E]" /> Services Offered by {businessDisplayName}
                </h2>
                <p className="text-gray-500 text-xs mt-0.5">
                  Browse wedding packages, inspect transparent pricing, and reserve auspicious dates.
                </p>
              </div>

              <span className="text-xs font-bold text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/40 px-3.5 py-1.5 rounded-full shrink-0 self-start sm:self-auto shadow-xs">
                {services.length} Total {services.length === 1 ? "Listing" : "Listings"}
              </span>
            </div>

            {/* Category Filter Pills */}
            {availableCategories.length > 2 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-4 scrollbar-none">
                {availableCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`text-xs px-3.5 py-1.5 rounded-xl font-semibold transition cursor-pointer shrink-0 ${
                      selectedCategory === cat
                        ? "bg-[#641B2E] text-[#FFF8ED] border border-[#641B2E] shadow-xs"
                        : "bg-[#FFF8ED] text-gray-700 hover:bg-[#E8D5B5]/40 border border-[#E8D5B5]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {filteredServices.length === 0 ? (
              <div className="py-14 text-center text-gray-500 bg-[#FFF8ED]/30 rounded-2xl border border-dashed border-[#E8D5B5] p-6">
                <FaStore className="text-4xl text-[#C9A45C] mx-auto mb-3 opacity-60" />
                <h4 className="font-heading text-base font-bold text-[#3B101D] mb-1">
                  {selectedCategory === "All" ? "No Active Services Listed" : `No Services in ${selectedCategory}`}
                </h4>
                <p className="text-xs text-gray-500 max-w-md mx-auto mb-4">
                  This vendor hasn't published active listings under this category yet. Reach out directly via WhatsApp or phone for custom wedding requirements.
                </p>
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold px-4 py-2 rounded-xl transition shadow-xs"
                  >
                    <FaWhatsapp /> Contact Vendor for Custom Package
                  </a>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {filteredServices.map((service) => (
                  <ServiceCard key={service._id} service={{ ...service, vendor }} />
                ))}
              </div>
            )}
          </div>

          {/* Customer Reviews Section */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-xs border border-[#E8D5B5]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8D5B5] pb-4 mb-6">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#C9A45C] block mb-0.5">
                  Verified Experiences
                </span>
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] flex items-center gap-2">
                  <FaCommentAlt className="text-[#641B2E]" /> Customer Reviews & Ratings
                </h2>
                <p className="text-gray-500 text-xs mt-0.5">
                  Authentic reviews from families and couples who booked services with this vendor.
                </p>
              </div>

              <div className="flex items-center gap-2 bg-[#FFF8ED] px-3.5 py-1.5 rounded-full border border-[#C9A45C] shrink-0 self-start sm:self-auto shadow-xs">
                <span className="text-xs font-bold text-[#641B2E] flex items-center gap-1">
                  <FaStar className="text-[#C9A45C]" /> {avgRating > 0 ? avgRating.toFixed(1) : "0.0"}
                </span>
                <span className="text-gray-400 text-xs">({reviews.length})</span>
              </div>
            </div>

            {reviews.length === 0 ? (
              <div className="py-12 text-center text-gray-500 bg-[#FFF8ED]/30 rounded-2xl border border-dashed border-[#E8D5B5] p-6">
                <FaStar className="text-3xl text-[#C9A45C] mx-auto mb-2 opacity-50" />
                <h4 className="font-heading text-base font-bold text-[#3B101D] mb-1">
                  No Reviews Published Yet
                </h4>
                <p className="text-xs text-gray-500 max-w-sm mx-auto">
                  Be among the first to book wedding services with {businessDisplayName} and share your celebration experience!
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className="p-5 bg-[#FFF8ED]/40 rounded-2xl border border-[#E8D5B5] hover:border-[#C9A45C] transition-subtle"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2.5 gap-2">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-[#641B2E] text-[#FFF8ED] font-heading font-bold flex items-center justify-center text-sm shadow-xs border border-[#C9A45C]/40 shrink-0">
                          {rev.user?.name ? rev.user.name.charAt(0).toUpperCase() : "U"}
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h4 className="font-bold text-[#252126] text-sm">
                              {rev.user?.name || "Verified Client"}
                            </h4>
                            <span className="bg-emerald-50 text-emerald-700 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-200">
                              ✓ Verified Booking
                            </span>
                          </div>
                          <span className="text-[11px] text-gray-500 block mt-0.5">
                            Service: <strong className="text-[#641B2E]">{rev.service?.title || "Wedding Package"}</strong> •{" "}
                            {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center text-[#C9A45C] text-xs self-start sm:self-auto">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <FaStar
                            key={s}
                            className={s <= rev.rating ? "text-[#C9A45C]" : "text-gray-200"}
                          />
                        ))}
                      </div>
                    </div>

                    <p className="text-gray-700 text-xs sm:text-sm mt-2 leading-relaxed">
                      "{rev.comment}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default VendorProfile;
