import React, { useState } from "react";
import { Link } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import { FaEnvelope, FaArrowRight, FaArrowLeft, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import { useToast } from "../context/ToastContext";

const ForgotPassword = () => {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [successInfo, setSuccessInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setErrorMsg("Please enter your registered email address.");
      return;
    }

    try {
      setLoading(true);
      setErrorMsg("");
      setSuccessInfo(null);

      const res = await API.post("/auth/forgot-password", { email });

      if (res.data?.success) {
        setSuccessInfo({
          message: res.data.message || "Password reset instructions have been sent to your email.",
          resetUrl: res.data.resetUrl || null,
          resetToken: res.data.resetToken || null,
        });
        showToast("Password reset link generated!", "success");
      }
    } catch (err) {
      console.error("Forgot password error:", err);
      const msg = err.response?.data?.message || "Failed to process password reset request. Please check your email.";
      setErrorMsg(msg);
      showToast(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col justify-between font-body">
      <Navbar />

      <div className="max-w-md mx-auto px-4 py-8 sm:py-16 w-full flex-grow flex items-center justify-center">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-10 shadow-xl shadow-[#3B101D]/5 border border-[#E8D5B5]/60 w-full">
          {/* Header */}
          <div className="text-center mb-8">
            <span className="bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 px-3.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
              Account Recovery
            </span>
            <h1 className="text-3xl font-bold font-heading text-[#3B101D] mt-3">
              Forgot Password?
            </h1>
            <p className="text-[#252126]/70 text-sm mt-2 leading-relaxed">
              Enter your registered email address to receive password reset instructions.
            </p>
          </div>

          {/* Success Banner */}
          {successInfo && (
            <div className="mb-6 p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              <div className="flex items-start gap-3">
                <FaCheckCircle className="text-emerald-600 text-lg shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">{successInfo.message}</p>
                  {successInfo.resetToken && (
                    <div className="mt-3 pt-3 border-t border-emerald-200">
                      <p className="text-xs text-emerald-700 mb-2">Development Direct Reset Link:</p>
                      <Link
                        to={`/reset-password?token=${successInfo.resetToken}&email=${encodeURIComponent(email)}`}
                        className="inline-block bg-emerald-700 text-white font-bold text-xs px-3.5 py-2 rounded-lg hover:bg-emerald-800 transition-subtle shadow-sm"
                      >
                        Proceed to Reset Password →
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
              <FaExclamationCircle className="text-rose-600 text-lg shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                Registered Email Address
              </label>
              <div className="relative">
                <FaEnvelope className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  required
                  className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold py-3.5 min-h-[44px] rounded-xl shadow-md transition-subtle text-sm flex items-center justify-center gap-2 mt-4 disabled:opacity-50 cursor-pointer"
            >
              {loading ? "Sending Link..." : "Send Reset Link"}{" "}
              <FaArrowRight className="text-[#C9A45C]" />
            </button>
          </form>

          {/* Navigation Links */}
          <div className="mt-8 pt-6 border-t border-[#E8D5B5]/60 flex flex-col items-center gap-3">
            <Link
              to="/login"
              className="text-xs font-bold text-[#641B2E] hover:text-[#3B101D] flex items-center gap-2 hover:underline"
            >
              <FaArrowLeft className="text-xs" /> Back to Customer Login
            </Link>
            <Link
              to="/vendor/auth"
              className="text-xs text-[#252126]/70 hover:text-[#641B2E]"
            >
              Vendor Partner Portal
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default ForgotPassword;
