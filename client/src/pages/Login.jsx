import React, { useState } from "react";
import { Link, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import { FaEnvelope, FaLock, FaStore, FaArrowRight, FaCalendarCheck } from "react-icons/fa";

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  // Preserve intended destination from router state or query parameter
  const fromState = location.state?.from;
  const fromQuery = searchParams.get("redirect");
  const rawTarget = fromState || fromQuery || "/dashboard";

  // Prevent redirect loops (ensure target isn't /login or /register)
  const destination = rawTarget.startsWith("/login") || rawTarget.startsWith("/register")
    ? "/dashboard"
    : rawTarget;

  const promptMessage = location.state?.message || searchParams.get("message") || (
    rawTarget.includes("/service/") ? "Please log in or register to continue booking." : ""
  );

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!formData.email || !formData.password) {
      showToast("Please fill in both email and password", "error");
      return;
    }

    try {
      setLoading(true);
      const res = await API.post("/auth/login", formData);

      if (res.data.success) {
        showToast(
          destination && destination !== "/dashboard"
            ? "Customer Login Successful! Returning to your service..."
            : "Customer Login Successful!",
          "success"
        );
        login(res.data.user, res.data.token);
        navigate(destination, { replace: true });
      }
    } catch (error) {
      console.error(error);
      const msg = error.response?.data?.message || "Customer login failed";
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
              Welcome Back
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#3B101D] font-heading tracking-tight">
              Customer Login
            </h1>
            <p className="text-[#252126]/70 text-xs sm:text-sm mt-1.5">
              Sign in to manage your wedding bookings and saved services.
            </p>
          </div>

          {/* Prompt banner when redirected from Book Now */}
          {promptMessage && (
            <div className="mb-6 p-3.5 sm:p-4 bg-[#FFF8ED] border border-[#C9A45C]/40 rounded-xl sm:rounded-2xl flex items-center gap-3 text-[#641B2E] text-xs sm:text-sm font-semibold">
              <FaCalendarCheck className="text-xl shrink-0 text-[#C9A45C]" />
              <span>{promptMessage}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                Email Address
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
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="••••••••"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] min-h-[44px]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold py-3.5 rounded-xl shadow-md transition-subtle text-sm flex items-center justify-center gap-2 mt-5 disabled:opacity-50 cursor-pointer min-h-[44px]"
            >
              {loading ? "Logging in..." : "Login to Customer Account"} <FaArrowRight className="text-[#C9A45C]" />
            </button>
          </form>

          {/* Quick Divider */}
          <div className="my-6 flex items-center">
            <hr className="flex-1 border-[#E8D5B5]/60" />
            <span className="mx-3 text-[11px] font-bold text-[#C9A45C] uppercase tracking-wider">OR</span>
            <hr className="flex-1 border-[#E8D5B5]/60" />
          </div>

          {/* Action Links */}
          <div className="space-y-3">
            <Link
              to={rawTarget && rawTarget !== "/dashboard" ? `/register?redirect=${encodeURIComponent(rawTarget)}` : "/register"}
              state={{ from: rawTarget, message: promptMessage }}
              className="block"
            >
              <button
                type="button"
                className="w-full border border-[#C9A45C] text-[#641B2E] font-semibold py-3 rounded-xl hover:bg-[#FFF8ED] transition-subtle text-sm cursor-pointer min-h-[44px]"
              >
                Create New Customer Account
              </button>
            </Link>

            <Link to="/vendor/auth" className="block text-center">
              <button
                type="button"
                className="w-full border border-[#641B2E]/20 bg-[#FFF8ED]/50 text-[#3B101D] font-semibold py-3 rounded-xl hover:bg-[#FFF8ED] transition-subtle text-sm flex items-center justify-center gap-2 cursor-pointer min-h-[44px]"
              >
                <FaStore className="text-[#C9A45C]" /> Vendor Partner Portal
              </button>
            </Link>

            {/* Cancel & Browse normally */}
            <div className="text-center pt-2">
              <Link
                to="/services"
                className="text-xs text-[#252126]/60 hover:text-[#641B2E] font-medium transition-subtle"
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

export default Login;
