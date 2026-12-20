import React, { useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { FaUser, FaEnvelope, FaPhone, FaLock, FaArrowRight, FaStore, FaCalendarCheck } from "react-icons/fa";

const Register = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const { showToast } = useToast();

  // Preserve intended destination from router state or query parameter
  const fromState = location.state?.from;
  const fromQuery = searchParams.get("redirect");
  const rawTarget = fromState || fromQuery || "/dashboard";

  // Prevent redirect loops
  const destination = rawTarget.startsWith("/login") || rawTarget.startsWith("/register")
    ? "/dashboard"
    : rawTarget;

  const promptMessage = location.state?.message || searchParams.get("message") || (
    rawTarget.includes("/service/") ? "Please register or log in to continue booking." : ""
  );

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    agreeTerms: false,
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData({
      ...formData,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name || !formData.email || !formData.phone || !formData.password) {
      showToast("Please fill in all required fields", "error");
      return;
    }

    if (formData.password.length < 6) {
      showToast("Password must be at least 6 characters long", "error");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      showToast("Passwords do not match", "error");
      return;
    }

    if (!formData.agreeTerms) {
      showToast("Please agree to the Terms & Conditions", "warning");
      return;
    }

    try {
      setLoading(true);
      const res = await API.post("/auth/register", {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
      });

      if (res.data.success) {
        // If server provided token, authenticate immediately and redirect to destination
        if (res.data.token && res.data.user) {
          login(res.data.user, res.data.token);
          showToast(
            destination && destination !== "/dashboard"
              ? "Registration Successful! Returning to your booking..."
              : "Registration Successful! Welcome to VivahMyntra.",
            "success"
          );
          navigate(destination, { replace: true });
        } else {
          showToast("Registration Successful! Please login to your account.", "success");
          navigate(
            destination && destination !== "/dashboard"
              ? `/login?redirect=${encodeURIComponent(destination)}`
              : "/login",
            {
              state: {
                from: destination,
                message: "Registration successful! Please log in to continue booking.",
              },
              replace: true,
            }
          );
        }
      }
    } catch (error) {
      console.error("Registration error:", error);
      const msg = error.response?.data?.message || "Registration failed. Please try again.";
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED]/40 flex flex-col justify-between font-body">
      <Navbar />

      <div className="max-w-md mx-auto px-4 sm:px-6 py-8 sm:py-12 w-full flex-grow flex items-center justify-center">
        <div className="bg-white w-full rounded-2xl sm:rounded-3xl shadow-xl shadow-[#3B101D]/5 border border-[#E8D5B5]/60 p-5 sm:p-10 relative overflow-hidden">
          {/* Subtle Top Gold Highlight */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#641B2E] via-[#C9A45C] to-[#641B2E]" />

          <div className="text-center mb-6 sm:mb-8">
            <span className="inline-block text-xs font-bold tracking-widest text-[#C9A45C] uppercase mb-1">
              Begin Your Journey
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#3B101D] font-heading tracking-tight">
              Create Customer Account
            </h1>
            <p className="text-[#252126]/70 text-xs sm:text-sm mt-1.5">
              Join VivahMyntra to book dream wedding services and manage your wishlist.
            </p>
          </div>

          {/* Prompt banner when redirected from Book Now */}
          {promptMessage && (
            <div className="mb-6 p-3.5 sm:p-4 bg-[#FFF8ED] border border-[#C9A45C]/40 rounded-xl sm:rounded-2xl flex items-center gap-3 text-[#641B2E] text-xs sm:text-sm font-semibold">
              <FaCalendarCheck className="text-xl shrink-0 text-[#C9A45C]" />
              <span>{promptMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Full Name */}
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                Full Name *
              </label>
              <div className="relative">
                <FaUser className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] min-h-[44px]"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                Email Address *
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@example.com"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] min-h-[44px]"
                />
              </div>
            </div>

            {/* Phone */}
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                Mobile Number *
              </label>
              <div className="relative">
                <FaPhone className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="+91 9876543210"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] min-h-[44px]"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                Password *
              </label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                <input
                  type="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Min 6 characters"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] min-h-[44px]"
                />
              </div>
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                Confirm Password *
              </label>
              <div className="relative">
                <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                <input
                  type="password"
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] min-h-[44px]"
                />
              </div>
            </div>

            {/* Terms Checkbox */}
            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="agreeTerms"
                name="agreeTerms"
                checked={formData.agreeTerms}
                onChange={handleChange}
                className="w-4 h-4 text-[#641B2E] rounded focus:ring-[#641B2E] border-[#E8D5B5] accent-[#641B2E]"
              />
              <label htmlFor="agreeTerms" className="text-xs text-[#252126]/80 cursor-pointer">
                I agree to the <span className="text-[#641B2E] font-semibold underline">Terms & Conditions</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold py-3.5 rounded-xl shadow-md transition-subtle text-sm flex items-center justify-center gap-2 mt-4 disabled:opacity-50 cursor-pointer min-h-[44px]"
            >
              {loading ? "Registering..." : "Create Customer Account"} <FaArrowRight className="text-[#C9A45C]" />
            </button>
          </form>

          {/* Login Link with destination preserved */}
          <p className="text-center text-xs text-[#252126]/70 mt-6">
            Already have an account?{" "}
            <Link
              to={rawTarget && rawTarget !== "/dashboard" ? `/login?redirect=${encodeURIComponent(rawTarget)}` : "/login"}
              state={{ from: rawTarget, message: promptMessage }}
              className="text-[#641B2E] font-bold hover:underline"
            >
              Login Here
            </Link>
          </p>

          <div className="mt-4 pt-4 border-t border-[#E8D5B5]/60 text-center space-y-2">
            <Link to="/vendor/auth" className="text-xs text-[#252126]/70 hover:text-[#641B2E] flex items-center justify-center gap-1.5 transition-subtle">
              <FaStore className="text-[#C9A45C]" /> Looking to register as a Vendor Partner?
            </Link>

            {/* Cancel and browse */}
            <div>
              <Link
                to="/services"
                className="text-xs text-[#252126]/60 hover:text-[#641B2E] font-medium transition-subtle inline-block pt-1"
              >
                ← Cancel and browse services normally
              </Link>
            </div>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default Register;
