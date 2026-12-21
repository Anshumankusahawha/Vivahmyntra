import React, { useState, useEffect } from "react";
import API from "../services/api";
import { useSearchParams } from "react-router-dom";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import ServiceCard from "../components/ServiceCard";
import OrnamentalDivider from "../components/OrnamentalDivider";
import { getStates, getDistricts } from "../data/locationData";
import { FaSearch, FaFilter, FaUndo, FaSlidersH, FaLayerGroup, FaMapMarkerAlt, FaTag, FaCompass, FaChevronDown, FaChevronUp } from "react-icons/fa";

const Services = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [services, setServices] = useState([]);
  const [categoriesList, setCategoriesList] = useState(["All"]);
  const [loading, setLoading] = useState(true);
  const [wishlistIds, setWishlistIds] = useState([]);

  // Hierarchical Location Dropdown States
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);

  // Filter States initialized from URL query params
  const [search, setSearch] = useState(() => searchParams.get("search") || "");
  const [category, setCategory] = useState(() => searchParams.get("category") || "All");
  const [city, setCity] = useState(() => searchParams.get("city") || "");
  const [state, setState] = useState(() => searchParams.get("state") || "");
  const [district, setDistrict] = useState(() => searchParams.get("district") || "");
  const [village, setVillage] = useState(() => searchParams.get("village") || "");
  const [minPrice, setMinPrice] = useState(() => searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(() => searchParams.get("maxPrice") || "");
  const [sortBy, setSortBy] = useState(() => searchParams.get("sortBy") || "newest");
  const [eventDate, setEventDate] = useState(() => searchParams.get("eventDate") || "");
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(() =>
    Boolean(
      searchParams.get("state") ||
      searchParams.get("district") ||
      searchParams.get("village") ||
      searchParams.get("city") ||
      searchParams.get("minPrice") ||
      searchParams.get("maxPrice")
    )
  );

  const todayStr = new Date().toISOString().split("T")[0];
  const token = localStorage.getItem("token");

  // Sync filter state when URL params change (e.g. clicking category link from Home/Hero)
  useEffect(() => {
    const urlSearch = searchParams.get("search") || "";
    const urlCategory = searchParams.get("category") || "All";
    const urlCity = searchParams.get("city") || "";
    const urlState = searchParams.get("state") || "";
    const urlDistrict = searchParams.get("district") || "";
    const urlVillage = searchParams.get("village") || "";
    setSearch(urlSearch);
    setCategory(urlCategory);
    setCity(urlCity);
    setState(urlState);
    setDistrict(urlDistrict);
    setVillage(urlVillage);
  }, [searchParams]);

  useEffect(() => {
    setStatesList(getStates());
  }, []);

  useEffect(() => {
    if (state) {
      setDistrictsList(getDistricts(state));
    } else {
      setDistrictsList([]);
      setDistrict("");
      setVillage("");
    }
  }, [state]);

  // Fetch Dynamic Categories
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await API.get("/categories");
        if (res.data.success && res.data.categories) {
          const catNames = ["All", ...res.data.categories.map((c) => c.name)];
          setCategoriesList(catNames);
        }
      } catch (err) {
        console.error("Error fetching categories:", err);
      }
    };
    fetchCategories();
  }, []);

  // Fetch Wishlist IDs if logged in
  useEffect(() => {
    const fetchWishlistIds = async () => {
      if (!token) return;
      try {
        const res = await API.get("/wishlist/ids", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.data.success) {
          setWishlistIds(res.data.wishlistIds || []);
        }
      } catch (err) {
        console.error("Error fetching wishlist IDs:", err);
      }
    };
    fetchWishlistIds();
  }, [token]);

  // Fetch Services from API
  const fetchServices = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search) params.append("search", search);
      if (category && category !== "All") params.append("category", category);
      if (state && state !== "All") params.append("state", state);
      if (district && district !== "All") params.append("district", district);
      if (village && village !== "All") params.append("village", village);
      else if (city && city !== "All") params.append("city", city);
      if (minPrice) params.append("minPrice", minPrice);
      if (maxPrice) params.append("maxPrice", maxPrice);
      if (sortBy) params.append("sortBy", sortBy);
      if (eventDate) params.append("eventDate", eventDate);

      const res = await API.get(`/services?${params.toString()}`);
      if (res.data.success) {
        setServices(res.data.services || []);
      }
    } catch (error) {
      console.error("Error fetching services:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchServices();
  }, [category, sortBy, state, district, eventDate]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchServices();
  };

  const handleClearFilters = () => {
    setSearch("");
    setCategory("All");
    setCity("");
    setState("");
    setDistrict("");
    setVillage("");
    setMinPrice("");
    setMaxPrice("");
    setSortBy("newest");
    setEventDate("");
    setSearchParams({});
  };

  const advancedFilterCount = [state, district, village, city, minPrice, maxPrice].filter(Boolean).length;

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#252126] font-body flex flex-col selection:bg-[#C9A45C]/30 selection:text-[#641B2E]">
      <Navbar />

      {/* Royal Header Banner */}
      <section className="bg-[#3B101D] text-white py-10 sm:py-14 px-4 sm:px-6 relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C9A45C_1.5px,transparent_1.5px)] [background-size:26px_26px]" />
        <div className="max-w-7xl mx-auto text-center relative z-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1.5 sm:mb-2">
            VivahMyntra Directory
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-2 sm:mb-3">
            Explore Wedding Services
          </h1>
          <OrnamentalDivider color="#C9A45C" />
          <p className="text-[#E8D5B5]/90 text-xs sm:text-sm max-w-xl mx-auto px-2">
            Book top-rated venues, photographers, caterers, and decorators filtered by state, district, and locality with verified credentials.
          </p>

          {/* Search Form */}
          <form
            onSubmit={handleSearchSubmit}
            className="mt-6 sm:mt-8 max-w-3xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center bg-white rounded-2xl p-1.5 shadow-xl text-[#252126] border border-[#E8D5B5] gap-1 sm:gap-0"
          >
            <div className="flex items-center pl-3.5 pr-2 py-1 sm:py-0 text-[#641B2E] flex-1">
              <FaSearch className="text-base shrink-0" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search vendor, venue, locality..."
                className="w-full py-2 px-2.5 focus:outline-none text-xs sm:text-sm bg-transparent placeholder-gray-400 font-medium"
              />
            </div>
            <button
              type="submit"
              className="bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-6 py-2.5 rounded-xl transition text-xs sm:text-sm shadow-xs shrink-0 cursor-pointer border border-[#C9A45C]/40 touch-target flex items-center justify-center"
            >
              Search
            </button>
          </form>
        </div>
      </section>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 py-8 sm:py-10 w-full flex-grow">
        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-6 scrollbar-none -mx-4 px-4 sm:mx-0 sm:px-0">
          {categoriesList.map((cat) => (
            <button
              key={cat}
              onClick={() => setCategory(cat)}
              className={`px-3.5 sm:px-4 py-2 rounded-full font-medium text-xs transition-subtle shrink-0 whitespace-nowrap cursor-pointer touch-target ${
                category === cat
                  ? "bg-[#641B2E] text-white shadow-xs border border-[#C9A45C]"
                  : "bg-[#FFF8ED] text-[#524B54] hover:bg-[#E8D5B5]/40 hover:text-[#641B2E] border border-[#E8D5B5]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Simple Quick Filter Bar */}
        <div className="bg-[#FFF8ED] p-4 sm:p-5 rounded-2xl border border-[#E8D5B5] shadow-xs mb-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 flex items-center gap-1">
                <FaCompass className="text-[#C9A45C]" /> Check Date Availability
              </label>
              <input
                type="date"
                min={todayStr}
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-3 py-2 border border-[#E8D5B5] rounded-xl text-xs focus:outline-none focus:border-[#C9A45C] bg-white min-h-[42px]"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 flex items-center gap-1">
                <FaMapMarkerAlt className="text-[#C9A45C]" /> City / Locality
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Prayagraj, Lucknow"
                className="w-full px-3 py-2 border border-[#E8D5B5] rounded-xl text-xs focus:outline-none focus:border-[#C9A45C] bg-white min-h-[42px]"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 flex items-center gap-1">
                <FaSlidersH className="text-[#C9A45C]" /> Sort Results
              </label>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full px-3 py-2 border border-[#E8D5B5] rounded-xl text-xs bg-white focus:outline-none focus:border-[#C9A45C] min-h-[42px]"
              >
                <option value="newest">Newest First</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating-desc">Highest Rated</option>
              </select>
            </div>

            <div className="lg:col-span-3 flex flex-wrap sm:flex-nowrap items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setShowAdvancedFilters((v) => !v)}
                className="flex-1 min-w-[140px] bg-white hover:bg-white/80 text-[#641B2E] font-semibold py-2 px-3 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer border border-[#C9A45C]/60 min-h-[42px] whitespace-nowrap"
              >
                <FaFilter className="text-[#C9A45C] shrink-0" />
                More Filters {advancedFilterCount > 0 ? `(${advancedFilterCount})` : ""}
                {showAdvancedFilters ? <FaChevronUp className="text-[10px] shrink-0" /> : <FaChevronDown className="text-[10px] shrink-0" />}
              </button>

              {(search || category !== "All" || eventDate || advancedFilterCount > 0) && (
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="px-3 py-2 text-gray-600 hover:text-[#641B2E] bg-white hover:bg-[#FFF8ED] border border-[#E8D5B5] rounded-xl transition cursor-pointer min-h-[42px] flex items-center justify-center gap-1 text-xs font-semibold shrink-0"
                  title="Reset All Filters"
                  aria-label="Reset All Filters"
                >
                  <FaUndo className="text-xs" /> Reset
                </button>
              )}
            </div>
          </div>

          {/* Expandable Location & Price Filters */}
          {showAdvancedFilters && (
            <div className="pt-4 border-t border-[#E8D5B5] space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">State</label>
                  <select
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E8D5B5] rounded-xl text-xs bg-white focus:outline-none focus:border-[#C9A45C] min-h-[40px]"
                  >
                    <option value="">All States</option>
                    {statesList.map((st) => (
                      <option key={st.code} value={st.name}>
                        {st.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">District</label>
                  <select
                    value={district}
                    disabled={!state}
                    onChange={(e) => setDistrict(e.target.value)}
                    className="w-full px-3 py-2 border border-[#E8D5B5] rounded-xl text-xs bg-white focus:outline-none focus:border-[#C9A45C] disabled:bg-gray-100 disabled:text-gray-400 min-h-[40px]"
                  >
                    <option value="">{state ? "All Districts" : "Select State First"}</option>
                    {districtsList.map((dt) => (
                      <option key={dt.code} value={dt.name}>
                        {dt.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1">Village / Area</label>
                  <input
                    type="text"
                    value={village}
                    disabled={!district}
                    onChange={(e) => setVillage(e.target.value)}
                    placeholder={district ? "Filter locality..." : "Select District First"}
                    className="w-full px-3 py-2 border border-[#E8D5B5] rounded-xl text-xs bg-white focus:outline-none focus:border-[#C9A45C] disabled:bg-gray-100 disabled:text-gray-400 min-h-[40px]"
                  />
                </div>

                <div>
                  <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-500 mb-1 flex items-center gap-1">
                    <FaTag className="text-[#C9A45C]" /> Price Range (₹)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                      placeholder="Min"
                      className="w-1/2 px-2.5 py-2 border border-[#E8D5B5] rounded-xl text-xs focus:outline-none focus:border-[#C9A45C] bg-white min-h-[40px]"
                    />
                    <span className="text-gray-400">-</span>
                    <input
                      type="number"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                      placeholder="Max"
                      className="w-1/2 px-2.5 py-2 border border-[#E8D5B5] rounded-xl text-xs focus:outline-none focus:border-[#C9A45C] bg-white min-h-[40px]"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={fetchServices}
                  className="bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold py-2 px-4 rounded-xl text-xs transition flex items-center justify-center gap-1.5 cursor-pointer border border-[#C9A45C]/30 shadow-xs min-h-[40px]"
                >
                  <FaFilter /> Apply Filters
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Results Info */}
        <div className="flex items-center justify-between mb-6">
          <p className="text-xs text-gray-600 font-medium">
            Showing <span className="font-bold text-[#641B2E]">{services.length}</span> wedding packages
          </p>
        </div>

        {/* Services Grid */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="bg-white rounded-2xl h-80 animate-pulse border border-[#E8D5B5]" />
            ))}
          </div>
        ) : services.length === 0 ? (
          <div className="bg-[#FFF8ED] rounded-3xl p-8 sm:p-12 text-center max-w-md mx-auto border border-[#E8D5B5] my-8 shadow-xs">
            <FaLayerGroup className="text-4xl text-[#C9A45C] mx-auto mb-3" />
            <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-2">No Matching Services</h3>
            <p className="text-gray-600 text-xs mb-6">
              We couldn't find any listings matching these exact filters. Try broadening your location or resetting filters.
            </p>
            <button
              onClick={handleClearFilters}
              className="bg-[#641B2E] text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-[#3B101D] transition cursor-pointer touch-target"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
            {services.map((service) => (
              <ServiceCard
                key={service._id}
                service={service}
                isWishlistedInitial={wishlistIds.includes(service._id)}
              />
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default Services;
