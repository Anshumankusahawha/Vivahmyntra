import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import API from "../services/api";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import { FaLock, FaArrowRight, FaCheckCircle, FaExclamationCircle } from "react-icons/fa";
import { useToast } from "../context/ToastContext";

const ResetPassword = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const tokenParam = searchParams.get("token") || "";
  const emailParam = searchParams.get("email") || "";

  const [token, setToken] = useState(tokenParam);
  const [email, setEmail] = useState(emailParam);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      setErrorMsg("Reset token is missing. Please request a new link.");
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMsg("Password must be at least 6 characters long.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg("Passwords do not match. Please verify.");
      return;
    }

    try {
      setLoading(true);
      setErrorMsg("");

      const res = await API.post("/auth/reset-password", {
        token,
        email,
        newPassword,
      });

      if (res.data?.success) {
        setSuccess(true);
        showToast("Password has been reset successfully!", "success");
        setTimeout(() => {
          navigate("/login");
        }, 2000);
      }
    } catch (err) {
      console.error("Reset password error:", err);
      const msg = err.response?.data?.message || "Password reset failed. The link may have expired.";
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
              Security Update
            </span>
            <h1 className="text-3xl font-bold font-heading text-[#3B101D] mt-3">
              Reset Password
            </h1>
            <p className="text-[#252126]/70 text-sm mt-2 leading-relaxed">
              Create a new secure password for your VivahMyntra account.
            </p>
          </div>

          {/* Success Banner */}
          {success ? (
            <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center">
              <FaCheckCircle className="text-emerald-600 text-3xl mx-auto mb-3" />
              <h3 className="text-lg font-bold text-emerald-900 font-heading">
                Password Reset Successful!
              </h3>
              <p className="text-sm text-emerald-800 mt-2">
                Your password has been securely updated. Redirecting you to login...
              </p>
              <Link
                to="/login"
                className="mt-5 inline-block bg-[#641B2E] text-white font-bold px-6 py-2.5 rounded-xl text-sm shadow hover:bg-[#3B101D] transition-subtle"
              >
                Go to Login Now
              </Link>
            </div>
          ) : (
            <>
              {/* Error Banner */}
              {errorMsg && (
                <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-sm flex items-start gap-3">
                  <FaExclamationCircle className="text-rose-600 text-lg shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {!tokenParam && (
                  <div>
                    <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                      Reset Token
                    </label>
                    <input
                      type="text"
                      value={token}
                      onChange={(e) => setToken(e.target.value)}
                      placeholder="Paste your 64-character token"
                      required
                      className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                    New Password
                  </label>
                  <div className="relative">
                    <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="•••••••• (Min 6 characters)"
                      required
                      className="w-full pl-11 pr-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <FaLock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#C9A45C]" />
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••"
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
                  {loading ? "Updating..." : "Reset Password"} <FaArrowRight className="text-[#C9A45C]" />
                </button>
              </form>
            </>
          )}

          {/* Navigation Links */}
          <div className="mt-8 pt-6 border-t border-[#E8D5B5]/60 flex justify-center">
            <Link
              to="/login"
              className="text-xs font-bold text-[#641B2E] hover:text-[#3B101D] hover:underline"
            >
              ← Back to Login
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default ResetPassword;
