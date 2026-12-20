import React, { useState, useEffect } from "react";
import { useNavigate, useLocation, useSearchParams, Link } from "react-router-dom";
import API from "../../services/api";
import Navbar from "../../components/navbar";
import Footer from "../../components/Footer";
import LocationSelector from "../../components/LocationSelector";
import { useVendorAuth } from "../../context/VendorAuthContext";
import { useToast } from "../../context/ToastContext";
import {
  FaStore,
  FaUser,
  FaEnvelope,
  FaPhone,
  FaWhatsapp,
  FaMapMarkerAlt,
  FaLock,
  FaArrowRight,
  FaBriefcase,
  FaCalendarAlt,
  FaUsers,
  FaTag,
} from "react-icons/fa";

const CATEGORY_OPTIONS = [
  "Banquet Hall",
  "Catering",
  "Photography",
  "Flower & Decor",
  "DJ & Sound",
  "Tent & Setup",
  "Decoration",
  "Makeup & Hair",
  "Bridal Wear",
  "Mehendi Artist",
  "Wedding Planner",
  "Other Services",
];

const VendorAuth = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const isRegisterRoute = location.pathname.includes("register") || searchParams.get("tab") === "register";
  const [activeTab, setActiveTab] = useState(isRegisterRoute ? "register" : "login"); // 'login' or 'register'
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (location.pathname.includes("register") || searchParams.get("tab") === "register") {
      setActiveTab("register");
    } else if (searchParams.get("tab") === "login") {
      setActiveTab("login");
    }
  }, [location.pathname, searchParams]);
  const { loginVendor } = useVendorAuth();
  const { showToast } = useToast();

  // Form States
  const [loginData, setLoginData] = useState({ email: "", password: "" });
  const [registerData, setRegisterData] = useState({
    ownerName: "",
    businessName: "",
    email: "",
    phone: "",
    whatsappNumber: "",
    category: "Decoration",
    experienceYears: "",
    establishmentYear: "",
    employeeCount: "1-5",
    businessDescription: "",
    stateName: "",
    districtName: "",
    village: "",
    cityName: "",
    pincode: "",
    address: "",
    password: "",
  });

  const handleLoginChange = (e) => {
    setLoginData({ ...loginData, [e.target.name]: e.target.value });
  };

  const handleRegisterChange = (e) => {
    setRegisterData({ ...registerData, [e.target.name]: e.target.value });
  };

  const handleLocationChange = (loc) => {
    setRegisterData((prev) => ({ ...prev, ...loc }));
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    if (!loginData.email || !loginData.password) {
      showToast("Please fill in email and password", "error");
      return;
    }

    try {
      setLoading(true);
      const res = await API.post("/auth/login-vendor", loginData);

      if (res.data.success) {
        showToast("Vendor Login Successful! Welcome back.", "success");
        loginVendor(res.data.vendor, res.data.token);
        navigate("/vendor/dashboard");
      }
    } catch (error) {
      console.error(error);
      showToast(error.response?.data?.message || "Vendor login failed", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    const { ownerName, businessName, email, phone, password, stateName, districtName, village, cityName, address, pincode } = registerData;
    const effectiveVillage = village || cityName;

    if (!ownerName || !businessName || !email || !phone || !password) {
      showToast("Please fill in all required personal and business fields", "error");
      return;
    }

    if (!stateName) {
      showToast("Please select your state", "warning");
      return;
    }

    if (!districtName) {
      showToast("Please select your district", "warning");
      return;
    }

    if (!effectiveVillage) {
      showToast("Please enter your village or locality name", "warning");
      return;
    }

    if (!address || !address.trim()) {
      showToast("Please enter your complete physical address", "warning");
      return;
    }

    if (!pincode || !/^\d{6}$/.test(pincode)) {
      showToast("Pincode must be exactly 6 digits", "error");
      return;
    }

    try {
      setLoading(true);
      const payload = {
        name: ownerName,
        ownerName,
        businessName,
        email,
        phone,
        whatsappNumber: registerData.whatsappNumber || phone,
        category: registerData.category,
        experienceYears: registerData.experienceYears,
        establishmentYear: registerData.establishmentYear,
        employeeCount: registerData.employeeCount,
        businessDescription: registerData.businessDescription,
        stateName: registerData.stateName,
        districtName: registerData.districtName,
        village: effectiveVillage,
        cityName: effectiveVillage,
        city: effectiveVillage,
        pincode: registerData.pincode,
        address: registerData.address,
        password,
      };

      const res = await API.post("/auth/register-vendor", payload);

      if (res.data.success) {
        showToast("Vendor Registration Successful! Please login to access your vendor portal.", "success");
        setActiveTab("login");
        setLoginData({ email: registerData.email, password: "" });
      }
    } catch (error) {
      console.error(error);
      showToast(error.response?.data?.message || "Vendor registration failed", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED]/40 flex flex-col justify-between font-body">
      <Navbar />

      <div className="max-w-5xl mx-auto px-3 sm:px-6 py-6 sm:py-12 w-full flex-grow flex items-center justify-center">
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-xl shadow-[#3B101D]/5 border border-[#E8D5B5]/60 overflow-hidden w-full grid grid-cols-1 md:grid-cols-12">
          {/* Left Decorative Banner */}
          <div className="md:col-span-4 bg-gradient-to-br from-[#3B101D] via-[#641B2E] to-[#252126] text-white p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-48 h-48 rounded-full bg-[#C9A45C]/10 blur-2xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-48 h-48 rounded-full bg-[#641B2E]/20 blur-2xl pointer-events-none" />

            <div className="relative z-10">
              <span className="bg-[#C9A45C]/20 border border-[#C9A45C]/40 text-[#C9A45C] px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider inline-block">
                Partner With VivahMyntra
              </span>
              <h2 className="text-xl sm:text-2xl font-bold font-heading tracking-tight mt-4 leading-snug text-white">
                Grow Your Wedding Business
              </h2>
              <p className="text-[#E8D5B5] text-xs mt-3 leading-relaxed">
                Connect with couples planning royal Indian weddings. Build customer trust with verified credentials, booking management, and location coverage.
              </p>
            </div>

            <div className="relative z-10 mt-8 pt-6 border-t border-[#C9A45C]/20 text-xs text-[#FFF8ED] space-y-2.5">
              <p className="flex items-center gap-2 font-medium">
                <span className="text-[#C9A45C] font-bold">✓</span> Verified Partner Badge
              </p>
              <p className="flex items-center gap-2 font-medium">
                <span className="text-[#C9A45C] font-bold">✓</span> Direct Client Bookings & Payments
              </p>
              <p className="flex items-center gap-2 font-medium">
                <span className="text-[#C9A45C] font-bold">✓</span> Offline & Online Schedule Management
              </p>
              <p className="flex items-center gap-2 font-medium">
                <span className="text-[#C9A45C] font-bold">✓</span> Zero Registration Fee
              </p>
            </div>
          </div>

          {/* Right Authentication Form */}
          <div className="md:col-span-8 p-4 sm:p-8 md:p-10 flex flex-col justify-center">
            {/* Tab Selector Buttons */}
            <div className="flex items-center bg-[#FFF8ED] p-1.5 rounded-2xl mb-6 sm:mb-8 border border-[#E8D5B5]/60 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab("login")}
                className={`flex-1 py-2.5 px-2 min-h-[44px] rounded-xl font-bold text-xs sm:text-sm transition-subtle cursor-pointer flex items-center justify-center text-center ${
                  activeTab === "login"
                    ? "bg-[#641B2E] text-white shadow-md"
                    : "text-[#252126]/70 hover:text-[#3B101D]"
                }`}
              >
                Vendor Login
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("register")}
                className={`flex-1 py-2.5 px-2 min-h-[44px] rounded-xl font-bold text-xs sm:text-sm transition-subtle cursor-pointer flex items-center justify-center text-center ${
                  activeTab === "register"
                    ? "bg-[#641B2E] text-white shadow-md"
                    : "text-[#252126]/70 hover:text-[#3B101D]"
                }`}
              >
                Register New Vendor
              </button>
            </div>

            {/* Form 1: Vendor Login */}
            {activeTab === "login" && (
              <form onSubmit={handleLoginSubmit} className="space-y-4 max-w-md mx-auto w-full">
                <div>
                  <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                    Vendor Email
                  </label>
                  <div className="relative">
                    <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                    <input
                      type="email"
                      name="email"
                      value={loginData.email}
                      onChange={handleLoginChange}
                      placeholder="vendor@example.com"
                      required
                      className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider">
                      Password
                    </label>
                    <Link
                      to="/forgot-password"
                      className="text-xs font-semibold text-[#641B2E] hover:text-[#3B101D] hover:underline"
                    >
                      Forgot Password?
                    </Link>
                  </div>
                  <div className="relative">
                    <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                    <input
                      type="password"
                      name="password"
                      value={loginData.password}
                      onChange={handleLoginChange}
                      placeholder="••••••••"
                      required
                      className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold py-3.5 rounded-xl shadow-md transition-subtle text-sm flex items-center justify-center gap-2 mt-5 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Logging in..." : "Login to Vendor Dashboard"} <FaArrowRight className="text-[#C9A45C]" />
                </button>

                <p className="text-center text-xs text-[#252126]/70 mt-6">
                  Don't have a vendor account?{" "}
                  <button
                    type="button"
                    onClick={() => setActiveTab("register")}
                    className="text-[#641B2E] font-bold hover:underline cursor-pointer"
                  >
                    Register Here
                  </button>
                </p>
              </form>
            )}

            {/* Form 2: Detailed Vendor Registration */}
            {activeTab === "register" && (
              <form onSubmit={handleRegisterSubmit} className="space-y-6">
                {/* Section 1: Personal Information */}
                <div>
                  <h3 className="text-sm font-bold font-heading text-[#3B101D] border-b border-[#E8D5B5]/60 pb-2 mb-3.5 flex items-center gap-2">
                    <FaUser className="text-[#C9A45C]" /> Step 1: Owner & Contact Details
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        Owner Name <span className="text-[#641B2E]">*</span>
                      </label>
                      <input
                        type="text"
                        name="ownerName"
                        value={registerData.ownerName}
                        onChange={handleRegisterChange}
                        placeholder="Full name of owner"
                        required
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        Business Name <span className="text-[#641B2E]">*</span>
                      </label>
                      <input
                        type="text"
                        name="businessName"
                        value={registerData.businessName}
                        onChange={handleRegisterChange}
                        placeholder="e.g. Royal Wedding Decorators"
                        required
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-3">
                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        Email Address <span className="text-[#641B2E]">*</span>
                      </label>
                      <input
                        type="email"
                        name="email"
                        value={registerData.email}
                        onChange={handleRegisterChange}
                        placeholder="vendor@email.com"
                        required
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        Phone Number <span className="text-[#641B2E]">*</span>
                      </label>
                      <input
                        type="tel"
                        name="phone"
                        value={registerData.phone}
                        onChange={handleRegisterChange}
                        placeholder="+91 9876543210"
                        required
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        WhatsApp Number
                      </label>
                      <input
                        type="tel"
                        name="whatsappNumber"
                        value={registerData.whatsappNumber}
                        onChange={handleRegisterChange}
                        placeholder="+91 9876543210"
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>
                  </div>
                </div>

                {/* Section 2: Business Details */}
                <div>
                  <h3 className="text-sm font-bold font-heading text-[#3B101D] border-b border-[#E8D5B5]/60 pb-2 mb-3.5 flex items-center gap-2">
                    <FaStore className="text-[#C9A45C]" /> Step 2: Business Details
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        Primary Category
                      </label>
                      <select
                        name="category"
                        value={registerData.category}
                        onChange={handleRegisterChange}
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm bg-white text-[#252126] focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      >
                        {CATEGORY_OPTIONS.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        Years of Experience
                      </label>
                      <input
                        type="number"
                        name="experienceYears"
                        value={registerData.experienceYears}
                        onChange={handleRegisterChange}
                        placeholder="e.g. 5"
                        min="0"
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                        Establishment Year
                      </label>
                      <input
                        type="number"
                        name="establishmentYear"
                        value={registerData.establishmentYear}
                        onChange={handleRegisterChange}
                        placeholder="e.g. 2018"
                        className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                      Business Description
                    </label>
                    <textarea
                      name="businessDescription"
                      value={registerData.businessDescription}
                      onChange={handleRegisterChange}
                      rows="2"
                      placeholder="Briefly describe your wedding services, specialty and experience..."
                      className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                    />
                  </div>
                </div>

                {/* Section 3: Hierarchical Location */}
                <div>
                  <h3 className="text-sm font-bold font-heading text-[#3B101D] border-b border-[#E8D5B5]/60 pb-2 mb-3.5 flex items-center gap-2">
                    <FaMapMarkerAlt className="text-[#C9A45C]" /> Step 3: Business Location
                  </h3>

                  <LocationSelector
                    selectedState={registerData.stateName}
                    selectedDistrict={registerData.districtName}
                    selectedVillage={registerData.village || registerData.cityName}
                    pincode={registerData.pincode}
                    address={registerData.address}
                    onChange={handleLocationChange}
                    layout="grid"
                    theme="maroon"
                  />
                </div>

                {/* Password & Submit */}
                <div className="pt-2 border-t border-[#E8D5B5]/60">
                  <div className="mb-4">
                    <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                      Create Password <span className="text-[#641B2E]">*</span>
                    </label>
                    <div className="relative">
                      <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                      <input
                        type="password"
                        name="password"
                        value={registerData.password}
                        onChange={handleRegisterChange}
                        placeholder="••••••••"
                        required
                        className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold py-3.5 rounded-xl shadow-md transition-subtle text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {loading ? "Registering..." : "Submit Vendor Registration"} <FaArrowRight className="text-[#C9A45C]" />
                  </button>

                  <p className="text-center text-xs text-[#252126]/70 mt-4">
                    Already registered?{" "}
                    <button
                      type="button"
                      onClick={() => setActiveTab("login")}
                      className="text-[#641B2E] font-bold hover:underline cursor-pointer"
                    >
                      Login Here
                    </button>
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default VendorAuth;

