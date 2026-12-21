import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../services/api";

import Navbar from "../components/navbar";
import HeroSlider from "../components/HeroSlider";
import Footer from "../components/Footer";
import ServiceCard from "../components/ServiceCard";
import OrnamentalDivider from "../components/OrnamentalDivider";
import weddingHero from "../assets/wedding-hero.jpg";
import {
  FaSearch,
  FaMapMarkerAlt,
  FaLayerGroup,
  FaCheckCircle,
  FaStar,
  FaArrowRight,
  FaShieldAlt,
  FaStore,
  FaRegHandshake,
  FaCalendarCheck,
  FaQuoteLeft,
  FaWhatsapp,
  FaAward,
  FaHeart,
  FaClock,
} from "react-icons/fa";

const Home = () => {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search Bar State
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [searchCity, setSearchCity] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    fetchHomeData();
  }, []);

  const fetchHomeData = async () => {
    try {
      setLoading(true);

      // Fetch Services
      const servicesRes = await API.get("/services");
      if (servicesRes.data.success) {
        setServices(servicesRes.data.services || []);
      }

      // Fetch Categories
      const categoriesRes = await API.get("/categories");
      if (categoriesRes.data.success) {
        setCategories(categoriesRes.data.categories || []);
      }
    } catch (error) {
      console.error("Home data error:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchQuery) params.append("search", searchQuery);
    if (selectedCategory) params.append("category", selectedCategory);
    if (searchCity) params.append("city", searchCity);

    navigate(`/services?${params.toString()}`);
  };

  const formatWhatsAppNumber = (phone) => {
    if (!phone) return "";
    let digits = String(phone).replace(/[^0-9]/g, "");
    if (digits.length === 10) return `91${digits}`;
    if (digits.length === 11 && digits.startsWith("0")) return `91${digits.slice(1)}`;
    return digits;
  };

  // Filter verified vendors from services
  const verifiedVendorsList = services
    .map((s) => s.vendor)
    .filter((v) => v && (v.isVerified || v.verificationStatus === "Verified"))
    .reduce((acc, current) => {
      const x = acc.find((item) => item._id === current._id);
      if (!x) return acc.concat([current]);
      return acc;
    }, [])
    .slice(0, 4);

  // Testimonials data
  const testimonials = [
    {
      name: "Aakash & Priyanshi Sharma",
      event: "Grand Wedding in Prayagraj",
      comment:
        "VivahMyntra made our wedding planning truly effortless. We booked both the heritage banquet hall and top-tier photographers in just a few clicks. The guaranteed date locking gave us total peace of mind!",
      rating: 5,
      date: "February 2026",
    },
    {
      name: "Rohan & Devika Verma",
      event: "Royal Celebration in Lucknow",
      comment:
        "The vendors were exceptionally professional and verified. From floral mandap arrangements to the live royal catering counter, everything was delivered exactly as agreed. Highly recommended!",
      rating: 5,
      date: "January 2026",
    },
    {
      name: "Siddharth & Ananya Mishra",
      event: "Traditional Wedding in Varanasi",
      comment:
        "Finding genuine wedding services with upfront pricing used to be stressful. VivahMyntra's platform verified all credentials and allowed us to reserve with an advance deposit seamlessly.",
      rating: 5,
      date: "November 2025",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#252126] font-body flex flex-col selection:bg-[#C9A45C]/30 selection:text-[#641B2E]">
      <Navbar />

      {/* 1. HERO SECTION WITH CINEMATIC WEDDING BACKGROUND & SEARCH BAR */}
      <section className="relative text-white overflow-hidden bg-[#3B101D] min-h-[500px] sm:min-h-[580px] lg:min-h-[640px] flex items-center">
        {/* Wedding Photography Background */}
        <div
          className="absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: `url(${weddingHero})` }}
        />

        {/* Traditional Royal Overlay: Deep Burgundy & Maroon Gradient with subtle gold tint */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#3B101D]/90 via-[#3B101D]/75 to-[#3B101D]/95" />
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C9A45C_1.5px,transparent_1.5px)] [background-size:28px_28px]" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-12 sm:py-20 lg:py-28 relative z-10 text-center w-full">
          {/* Royal Tagline Badge */}
          <div className="inline-flex items-center gap-1.5 sm:gap-2 bg-[#641B2E]/70 backdrop-blur-md text-[#E8D5B5] px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-semibold uppercase tracking-wider mb-4 sm:mb-6 border border-[#C9A45C]/40 shadow-sm">
            <span className="text-[#C9A45C]">✦</span> VivahMyntra — Your Wedding, Our Services
          </div>

          <h1 className="font-heading text-2xl sm:text-4xl lg:text-6xl font-bold tracking-tight leading-[1.18] sm:leading-[1.15] max-w-4xl mx-auto drop-shadow-md text-white">
            Find & Book Trusted Wedding Services Easily
          </h1>

          <p className="text-[#E8D5B5]/95 text-xs sm:text-base lg:text-lg max-w-2xl mx-auto mt-3 sm:mt-4 font-normal leading-relaxed drop-shadow-xs">
            VivahMyntra connects couples with verified wedding venues, photographers, caterers, makeup artists, and decorators. Compare transparent prices, check free dates, and book in minutes.
          </p>

          {/* Integrated Luxury Search Bar */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-8 sm:mt-10 max-w-4xl mx-auto bg-white/95 backdrop-blur-md p-2.5 sm:p-3 rounded-2xl sm:rounded-3xl shadow-[0_12px_40px_rgba(0,0,0,0.25)] text-[#252126] border border-[#E8D5B5] grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-2 sm:gap-2.5 items-center text-left"
          >
            {/* Keyword Input */}
            <div className="lg:col-span-4 flex items-center px-3 sm:px-3.5 py-2 border-b md:border-r lg:border-b-0 border-gray-200 min-w-0">
              <FaSearch className="text-[#641B2E] text-base mr-3 shrink-0" />
              <div className="w-full min-w-0">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Service or Venue</label>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="e.g. Royal Banquet, Decor"
                  className="w-full text-xs sm:text-sm font-medium focus:outline-none bg-transparent placeholder-gray-400"
                />
              </div>
            </div>

            {/* Category Selector */}
            <div className="lg:col-span-3 flex items-center px-3 sm:px-3.5 py-2 border-b lg:border-b-0 lg:border-r border-gray-200 min-w-0">
              <FaLayerGroup className="text-[#641B2E] text-base mr-3 shrink-0" />
              <div className="w-full min-w-0">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Category</label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="w-full text-xs sm:text-sm font-medium focus:outline-none bg-transparent text-[#252126] cursor-pointer"
                >
                  <option value="">All Categories</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* City Input */}
            <div className="lg:col-span-3 flex items-center px-3 sm:px-3.5 py-2 border-b md:border-b-0 md:border-r lg:border-r-0 border-gray-200 min-w-0">
              <FaMapMarkerAlt className="text-[#641B2E] text-base mr-3 shrink-0" />
              <div className="w-full min-w-0">
                <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500">Location</label>
                <input
                  type="text"
                  value={searchCity}
                  onChange={(e) => setSearchCity(e.target.value)}
                  placeholder="e.g. Prayagraj, Varanasi"
                  className="w-full text-xs sm:text-sm font-medium focus:outline-none bg-transparent placeholder-gray-400"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="lg:col-span-2">
              <button
                type="submit"
                className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-3 px-4 rounded-xl transition-colors shadow-xs text-xs sm:text-sm flex items-center justify-center gap-2 border border-[#C9A45C]/40 cursor-pointer min-h-[44px]"
              >
                Search <FaArrowRight className="text-xs text-[#C9A45C]" />
              </button>
            </div>
          </form>

          {/* Quick Pillars */}
          <div className="mt-6 sm:mt-8 flex items-center justify-center gap-2 sm:gap-4 flex-wrap text-[11px] sm:text-xs text-[#E8D5B5] font-medium">
            <span className="flex items-center gap-1.5 bg-[#3B101D]/70 px-3 py-1.5 rounded-full border border-[#C9A45C]/30 shadow-xs">
              <FaCheckCircle className="text-[#C9A45C]" /> 100% Verified Partners
            </span>
            <span className="flex items-center gap-1.5 bg-[#3B101D]/70 px-3 py-1.5 rounded-full border border-[#C9A45C]/30 shadow-xs">
              <FaCheckCircle className="text-[#C9A45C]" /> Guaranteed Calendar
            </span>
            <span className="flex items-center gap-1.5 bg-[#3B101D]/70 px-3 py-1.5 rounded-full border border-[#C9A45C]/30 shadow-xs">
              <FaCheckCircle className="text-[#C9A45C]" /> Direct Advance Slips
            </span>
          </div>
        </div>
      </section>

      {/* 2. DYNAMIC WEDDING CATEGORIES (Immediately accessible after Hero) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-3 mb-7 sm:mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
              Browse by Category
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-[#252126] tracking-tight">
              What Do You Need for Your Wedding?
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm mt-1">
              Select a category below to see verified vendors, prices, and available dates.
            </p>
          </div>
          <Link
            to="/services"
            className="text-[#641B2E] hover:text-[#3B101D] font-semibold text-xs sm:text-sm border border-[#C9A45C] px-4 py-2 rounded-xl hover:bg-[#FFF8ED] transition-colors flex items-center gap-1.5 shrink-0"
          >
            All Categories <FaArrowRight className="text-xs text-[#C9A45C]" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-8 gap-2.5 sm:gap-4">
          {categories.slice(0, 8).map((cat) => (
            <Link
              key={cat._id}
              to={`/services?category=${encodeURIComponent(cat.name)}`}
              className="bg-[#FFF8ED]/50 rounded-2xl p-3 sm:p-4 text-center border border-[#E8D5B5] hover:border-[#C9A45C] hover:bg-white hover:shadow-[0_4px_16px_rgba(59,16,29,0.06)] transition-subtle group flex flex-col items-center justify-between"
            >
              <div className="w-12 h-12 sm:w-14 sm:h-14 mx-auto rounded-xl overflow-hidden mb-2.5 sm:mb-3 bg-[#FFF8ED] border border-[#E8D5B5] flex items-center justify-center text-[#641B2E] font-bold text-base sm:text-lg group-hover:scale-105 transition-subtle">
                {cat.image ? (
                  <img src={cat.image} alt={cat.name} className="w-full h-full object-cover" />
                ) : (
                  <FaLayerGroup className="text-[#641B2E]" />
                )}
              </div>
              <h3 className="font-bold text-[#252126] text-[11px] sm:text-xs group-hover:text-[#641B2E] transition-colors truncate w-full">
                {cat.name}
              </h3>
              <span className="text-[10px] sm:text-[10.5px] text-gray-500 font-medium block mt-0.5">
                {cat.serviceCount || 0} listings
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Hero Showcase Slider */}
      <HeroSlider />

      {/* 3. VERIFIED VENDORS SHOWCASE */}
      {verifiedVendorsList.length > 0 && (
        <section className="bg-[#FFF8ED] py-10 sm:py-16 lg:py-20 px-4 sm:px-8 border-y border-[#E8D5B5]/60 relative">
          <div className="max-w-7xl mx-auto">
            <div className="text-center max-w-2xl mx-auto mb-8 sm:mb-12">
              <span className="text-xs font-bold uppercase tracking-widest text-[#641B2E] block mb-1">
                Verified Excellence
              </span>
              <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-[#252126] tracking-tight">
                Featured Wedding Partners
              </h2>
              <OrnamentalDivider />
              <p className="text-gray-600 text-xs sm:text-sm mt-1">
                Handpicked wedding professionals with verified identity, real reviews, and explicit availability.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {verifiedVendorsList.map((vendor) => (
                <div
                  key={vendor._id}
                  className="bg-white rounded-2xl p-5 sm:p-6 border border-[#E8D5B5] shadow-xs hover:shadow-[0_8px_30px_rgba(59,16,29,0.08)] hover:border-[#C9A45C] transition-subtle flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center gap-3.5 mb-4">
                      <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-[#FFF8ED] border border-[#C9A45C]/40 shadow-xs overflow-hidden flex items-center justify-center font-heading font-bold text-[#641B2E] text-lg sm:text-xl shrink-0">
                        {vendor.profileImage ? (
                          <img src={vendor.profileImage} alt={vendor.name} className="w-full h-full object-cover" />
                        ) : (
                          vendor.name?.charAt(0) || "V"
                        )}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-heading font-bold text-[#252126] text-sm sm:text-base truncate">
                          {vendor.businessName || vendor.name}
                        </h3>
                        <span className="text-[#C9A45C] text-xs font-bold flex items-center gap-1 mt-0.5">
                          <span>✓</span> Verified Partner
                        </span>
                      </div>
                    </div>

                    <p className="text-gray-600 text-xs line-clamp-2 mb-4 leading-relaxed">
                      {vendor.businessDescription || `Premier wedding professional based in ${vendor.city || "India"}.`}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#E8D5B5]/60 flex items-center justify-between gap-2.5">
                    {vendor.phone && (
                      <a
                        href={`https://wa.me/${formatWhatsAppNumber(vendor.whatsappNumber || vendor.phone)}?text=${encodeURIComponent(
                          `Hi ${vendor.businessName || vendor.name}, I found your profile on VivahMyntra and would like to inquire about your wedding services.`
                        )}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-emerald-700 hover:bg-emerald-800 text-white p-2.5 rounded-xl transition text-xs shadow-xs touch-target flex items-center justify-center shrink-0"
                        title="Chat on WhatsApp"
                      >
                        <FaWhatsapp className="text-sm" />
                      </a>
                    )}
                    <Link
                      to={`/vendor/${vendor._id}`}
                      className="flex-1 bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-2.5 px-3 rounded-xl text-xs text-center transition-colors border border-[#C9A45C]/30 touch-target flex items-center justify-center"
                    >
                      View Vendor Profile
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 4. POPULAR SERVICES GRID */}
      <section className="max-w-7xl mx-auto px-4 sm:px-8 py-10 sm:py-16 lg:py-20 w-full">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 mb-8 sm:mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
              Top Rated Packages
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-[#252126] tracking-tight">
              Popular Wedding Services
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm mt-1">
              Handcrafted packages & listings tailored for your wedding celebration.
            </p>
          </div>

          <Link
            to="/services"
            className="text-[#641B2E] hover:text-[#3B101D] font-semibold text-xs sm:text-sm border border-[#C9A45C] px-4 py-2 rounded-xl hover:bg-[#FFF8ED] transition-colors flex items-center gap-1.5 shrink-0"
          >
            Browse All Services <FaArrowRight className="text-xs text-[#C9A45C]" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl h-80 animate-pulse border border-[#E8D5B5]" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-[#FFF8ED] rounded-2xl border border-[#E8D5B5]">
            No services currently available.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-8">
            {services.slice(0, 6).map((service) => (
              <ServiceCard key={service._id} service={service} />
            ))}
          </div>
        )}
      </section>

      {/* 5. WHY CHOOSE VIVAHMYNTRA */}
      <section className="bg-[#FFF8ED] py-10 sm:py-16 lg:py-20 px-4 sm:px-8 border-y border-[#E8D5B5]/60">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
              The VivahMyntra Standard
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-[#252126] tracking-tight">
              Why Couples & Families Trust Us
            </h2>
            <OrnamentalDivider />
            <p className="text-gray-600 text-xs sm:text-sm mt-1">
              Designed specifically for the traditions and high stakes of Indian weddings.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 text-center">
            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-[#E8D5B5] shadow-xs">
              <div className="w-12 h-12 sm:w-13 sm:h-13 mx-auto rounded-2xl bg-[#FFF8ED] border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-lg sm:text-xl mb-4 sm:mb-5 shadow-xs">
                <FaShieldAlt />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">100% Verified Partners</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                Every caterer, venue, and cinematographer is rigorously verified with documentation before listing.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-[#E8D5B5] shadow-xs">
              <div className="w-12 h-12 sm:w-13 sm:h-13 mx-auto rounded-2xl bg-[#FFF8ED] border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-lg sm:text-xl mb-4 sm:mb-5 shadow-xs">
                <FaCalendarCheck />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">Double-Booking Guard</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                Our smart calendar automatically locks dates upon booking confirmation so you never lose your venue.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-[#E8D5B5] shadow-xs">
              <div className="w-12 h-12 sm:w-13 sm:h-13 mx-auto rounded-2xl bg-[#FFF8ED] border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-lg sm:text-xl mb-4 sm:mb-5 shadow-xs">
                <FaAward />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">Direct Advance Receipts</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                Receive authentic digital booking vouchers with printable PDF receipts and transparent remaining balance.
              </p>
            </div>

            <div className="bg-white rounded-2xl p-5 sm:p-7 border border-[#E8D5B5] shadow-xs">
              <div className="w-12 h-12 sm:w-13 sm:h-13 mx-auto rounded-2xl bg-[#FFF8ED] border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-lg sm:text-xl mb-4 sm:mb-5 shadow-xs">
                <FaHeart />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">Royal Concierge Support</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                Dedicated wedding assistance to help answer queries, connect with vendors, and resolve concerns.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. HOW IT WORKS SECTION */}
      <section className="bg-white py-10 sm:py-16 lg:py-20 px-4 sm:px-8 border-b border-[#E8D5B5]/60">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
              Step-by-Step Experience
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-[#252126] tracking-tight">
              How VivahMyntra Works
            </h2>
            <OrnamentalDivider />
            <p className="text-gray-600 text-xs sm:text-sm mt-1">
              Book your wedding service in 3 easy, secure steps.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8 text-center relative">
            <div className="bg-[#FFF8ED]/40 rounded-2xl p-5 sm:p-8 border border-[#E8D5B5] relative">
              <span className="absolute top-4 right-4 text-xs font-heading font-black text-[#C9A45C]">01</span>
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#641B2E] text-white rounded-2xl flex items-center justify-center text-lg sm:text-xl mx-auto mb-4 sm:mb-5 shadow-xs border border-[#C9A45C]/30">
                <FaSearch />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">1. Pick a Service & Date</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                Search by category, city, or price. Check the vendor's live calendar to see free dates and send a booking request — no payment needed yet.
              </p>
            </div>

            <div className="bg-[#FFF8ED]/40 rounded-2xl p-5 sm:p-8 border border-[#E8D5B5] relative">
              <span className="absolute top-4 right-4 text-xs font-heading font-black text-[#C9A45C]">02</span>
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#3B101D] text-white rounded-2xl flex items-center justify-center text-lg sm:text-xl mx-auto mb-4 sm:mb-5 shadow-xs border border-[#C9A45C]/30">
                <FaRegHandshake />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">2. Vendor Accepts Request</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                The vendor reviews your date and confirms availability. You can track Pending, Accepted, or Rejected status anytime in My Bookings.
              </p>
            </div>

            <div className="bg-[#FFF8ED]/40 rounded-2xl p-5 sm:p-8 border border-[#E8D5B5] relative">
              <span className="absolute top-4 right-4 text-xs font-heading font-black text-[#C9A45C]">03</span>
              <div className="w-12 h-12 sm:w-14 sm:h-14 bg-[#641B2E] text-white rounded-2xl flex items-center justify-center text-lg sm:text-xl mx-auto mb-4 sm:mb-5 shadow-xs border border-[#C9A45C]/30">
                <FaCalendarCheck />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-1.5 sm:mb-2">3. Pay Advance & Lock Date</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                Pay a small online advance (usually ₹1,000) to lock your date and get your PDF receipt. Pay the remaining balance directly at your event.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 7. CUSTOMER TESTIMONIALS */}
      <section className="bg-[#FFF8ED] py-10 sm:py-16 lg:py-20 px-4 sm:px-8 border-b border-[#E8D5B5]/60">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
            <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
              Client Stories
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-[#252126] tracking-tight">
              Celebrations Made Magical
            </h2>
            <OrnamentalDivider />
            <p className="text-gray-600 text-xs sm:text-sm mt-1">
              Read real feedback from newly married couples and families who planned their wedding on VivahMyntra.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-8">
            {testimonials.map((t, idx) => (
              <div
                key={idx}
                className="bg-white rounded-2xl p-5 sm:p-7 border border-[#E8D5B5] shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center gap-1 text-[#C9A45C] mb-3 sm:mb-4">
                    {[...Array(t.rating)].map((_, i) => (
                      <FaStar key={i} className="text-xs" />
                    ))}
                  </div>
                  <FaQuoteLeft className="text-[#C9A45C]/30 text-xl sm:text-2xl mb-2 sm:mb-3" />
                  <p className="text-gray-700 text-xs sm:text-sm italic leading-relaxed mb-4 sm:mb-6">
                    "{t.comment}"
                  </p>
                </div>

                <div className="pt-3.5 sm:pt-4 border-t border-[#E8D5B5]/60">
                  <h4 className="font-heading font-bold text-[#641B2E] text-xs sm:text-sm">{t.name}</h4>
                  <p className="text-[10.5px] sm:text-[11px] text-gray-500 font-medium">{t.event} • {t.date}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CALL-TO-ACTION FOR VENDORS */}
      <section className="bg-[#3B101D] text-white py-12 sm:py-16 px-4 sm:px-8 relative overflow-hidden">
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <div className="w-12 h-12 sm:w-13 sm:h-13 bg-[#641B2E] border border-[#C9A45C]/40 text-[#C9A45C] rounded-2xl flex items-center justify-center text-lg sm:text-xl mx-auto mb-4 sm:mb-5 shadow-md">
            <FaStore />
          </div>

          <h2 className="font-heading text-xl sm:text-3xl lg:text-4xl font-bold tracking-tight text-white mb-2 sm:mb-3">
            Are You a Wedding Service Professional?
          </h2>

          <p className="text-[#E8D5B5]/90 text-xs sm:text-sm max-w-xl mx-auto leading-relaxed mb-6 sm:mb-8 px-2">
            Partner with VivahMyntra to reach thousands of couples planning their auspicious wedding. Showcase your portfolio, manage calendar dates, and receive advance bookings with zero setup fee.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4 max-w-md sm:max-w-none mx-auto w-full">
            <Link
              to="/vendor/auth"
              className="w-full sm:w-auto bg-[#C9A45C] hover:bg-[#b88e44] text-[#3B101D] font-bold px-7 py-3 rounded-xl transition text-xs sm:text-sm shadow-sm touch-target flex items-center justify-center"
            >
              Register as Verified Vendor
            </Link>
            <Link
              to="/login"
              className="w-full sm:w-auto bg-transparent hover:bg-white/10 text-white font-semibold px-6 py-3 rounded-xl transition border border-[#C9A45C]/60 text-xs sm:text-sm touch-target flex items-center justify-center"
            >
              Customer Sign In
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default Home;
