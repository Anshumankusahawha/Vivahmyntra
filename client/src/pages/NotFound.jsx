import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import { FaCompass, FaHome, FaConciergeBell, FaEnvelope } from "react-icons/fa";

const NotFound = () => {
  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col justify-between font-body">
      <Navbar />

      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12 sm:py-20 text-center flex-grow flex flex-col items-center justify-center">
        {/* Decorative Badge */}
        <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-[#641B2E] text-[#C9A45C] flex items-center justify-center text-2xl sm:text-3xl shadow-xl shadow-[#3B101D]/10 border border-[#C9A45C]/30 mb-6">
          <FaCompass className="animate-spin-slow" />
        </div>

        <span className="bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40 px-3.5 py-1 sm:px-4 sm:py-1.5 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-widest inline-block">
          Error 404 • Page Not Found
        </span>

        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold font-heading text-[#3B101D] mt-4 mb-4">
          Lost in the Royal Courtyard?
        </h1>

        <p className="text-[#252126]/75 text-sm sm:text-base md:text-lg max-w-lg mx-auto leading-relaxed mb-8">
          The regal destination you are looking for does not exist or may have been relocated. Allow us to guide you back to the celebration.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4 w-full sm:w-auto">
          <Link
            to="/"
            className="w-full sm:w-auto min-h-[44px] bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-7 py-3 rounded-xl shadow-md transition-subtle flex items-center justify-center gap-2 text-xs sm:text-sm"
          >
            <FaHome className="text-[#C9A45C]" /> Return to Homepage
          </Link>

          <Link
            to="/services"
            className="w-full sm:w-auto min-h-[44px] bg-white border border-[#C9A45C] text-[#641B2E] hover:bg-[#FFF8ED] font-semibold px-7 py-3 rounded-xl shadow-sm transition-subtle flex items-center justify-center gap-2 text-xs sm:text-sm"
          >
            <FaConciergeBell className="text-[#C9A45C]" /> Explore Services
          </Link>

          <Link
            to="/contact"
            className="w-full sm:w-auto min-h-[44px] bg-[#FFF8ED] text-[#3B101D] hover:bg-[#E8D5B5]/40 font-semibold px-6 py-3 rounded-xl border border-[#E8D5B5] transition-subtle flex items-center justify-center gap-2 text-xs sm:text-sm"
          >
            <FaEnvelope className="text-[#641B2E]" /> Contact Support
          </Link>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default NotFound;
