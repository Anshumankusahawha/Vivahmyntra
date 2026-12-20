import React, { useState } from "react";
import API from "../../services/api";
import { useNavigate, Link } from "react-router-dom";
import Navbar from "../../components/navbar";
import Footer from "../../components/Footer";
import { FaShieldAlt, FaLock, FaEnvelope, FaEye, FaEyeSlash, FaArrowLeft } from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const AdminLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setErrorMessage("");

    if (!email || !password) {
      setErrorMessage("Please enter both email address and admin password.");
      return;
    }

    try {
      setLoading(true);
      const res = await API.post("/admin/login", {
        email: email.trim().toLowerCase(),
        password,
      });

      if (res.data.success) {
        localStorage.removeItem("vendorToken");
        localStorage.removeItem("vendor");
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("adminToken", res.data.token);
        localStorage.setItem("role", "admin");
        localStorage.setItem("user", JSON.stringify(res.data.user));

        showToast("Welcome Back, System Admin! 👋", "success");
        navigate("/admin/dashboard");
      }
    } catch (error) {
      console.error("Admin Login Error:", error);
      const msg = error.response?.data?.message || "Invalid Admin Credentials";
      setErrorMessage(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#1F0710] text-stone-100 flex flex-col justify-between">
      <Navbar />

      <div className="flex-grow flex items-center justify-center p-4 sm:p-6 my-6 sm:my-8">
        <div className="w-full max-w-md bg-[#2E0B17]/95 border border-[#C9A45C]/30 rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden">
          {/* Subtle Top Glow Accent */}
          <div className="absolute -top-24 -left-24 w-48 h-48 bg-[#C9A45C]/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-48 h-48 bg-[#641B2E]/30 rounded-full blur-3xl pointer-events-none" />

          {/* Header Icon & Title */}
          <div className="text-center mb-6 sm:mb-8 relative z-10">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#641B2E] border border-[#C9A45C]/50 rounded-2xl mx-auto flex items-center justify-center text-[#C9A45C] text-2xl sm:text-3xl shadow-lg shadow-[#641B2E]/40 mb-3 sm:mb-4">
              <FaShieldAlt />
            </div>
            <h1 className="text-xl sm:text-2xl font-heading font-black tracking-tight text-white">VivahMyntra Admin Portal</h1>
            <p className="text-xs text-stone-300 mt-1">
              Restricted portal. System Administrator credentials required.
            </p>
          </div>

          {/* Error Callout */}
          {errorMessage && (
            <div className="mb-5 sm:mb-6 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold text-center leading-relaxed">
              {errorMessage}
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleAdminLogin} className="space-y-4 sm:space-y-5 relative z-10">
            <div>
              <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FaEnvelope className="text-[#C9A45C]" /> Admin Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@vivahmyntra.com"
                  className="w-full bg-[#18040A] border border-[#C9A45C]/30 rounded-xl py-3 px-4 text-sm text-white placeholder-stone-500 focus:outline-none focus:border-[#C9A45C] transition shadow-inner min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-stone-300 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <FaLock className="text-[#C9A45C]" /> Security Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full bg-[#18040A] border border-[#C9A45C]/30 rounded-xl py-3 px-4 pr-12 text-sm text-white placeholder-stone-500 focus:outline-none focus:border-[#C9A45C] transition shadow-inner min-h-[44px]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-200 transition cursor-pointer p-1"
                >
                  {showPassword ? <FaEyeSlash /> : <FaEye />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#641B2E] hover:bg-[#7D223A] border border-[#C9A45C]/40 text-white font-extrabold py-3.5 px-6 rounded-xl text-sm transition shadow-lg shadow-[#641B2E]/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 min-h-[44px]"
            >
              {loading ? "Authenticating..." : "Authorize Admin Access →"}
            </button>
          </form>

          {/* Footer Back Navigation */}
          <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-[#C9A45C]/20 text-center relative z-10">
            <Link
              to="/"
              className="inline-flex items-center gap-2 text-xs font-semibold text-stone-300 hover:text-[#C9A45C] transition min-h-[36px]"
            >
              <FaArrowLeft /> Return to Main Platform
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default AdminLogin;
