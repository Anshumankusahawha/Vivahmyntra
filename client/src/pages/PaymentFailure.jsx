import React from "react";
import { Link } from "react-router-dom";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import { FaTimesCircle, FaUndo, FaBookmark, FaExclamationTriangle } from "react-icons/fa";

const PaymentFailure = () => {
  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col justify-between font-body">
      <Navbar />

      <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-16 w-full text-center flex-grow flex items-center justify-center">
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-10 shadow-2xl shadow-[#3B101D]/5 border border-[#E8D5B5]/60 w-full relative overflow-hidden">
          <div className="w-16 h-16 sm:w-20 sm:h-20 bg-rose-50 text-rose-600 border border-rose-200 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 text-3xl sm:text-4xl shadow-md">
            <FaTimesCircle />
          </div>

          <span className="bg-rose-100 text-rose-800 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-3">
            ❌ Transaction Not Verified
          </span>

          <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D] mb-2">
            Payment Failed or Cancelled
          </h1>
          <p className="text-[#252126]/70 text-xs sm:text-sm mb-6 leading-relaxed">
            Your online advance transaction was not completed or signature verification failed. Your booking has <strong>NOT</strong> been marked as paid.
          </p>

          <div className="bg-rose-50/80 border border-rose-200 p-3.5 sm:p-4 rounded-2xl text-xs text-rose-900 text-left mb-6 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-rose-800">
              <FaExclamationTriangle className="text-sm shrink-0" /> Transaction Protection Notice:
            </div>
            <p className="text-rose-700">
              No receipt has been issued. You can try paying your advance again anytime from your customer bookings dashboard.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              to="/my-bookings"
              className="w-full sm:w-auto min-h-[44px] bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-6 py-3 rounded-xl text-xs transition-subtle shadow-md flex items-center justify-center gap-2"
            >
              <FaUndo className="text-[#C9A45C]" /> Try Paying Advance Again
            </Link>

            <Link
              to="/my-bookings"
              className="w-full sm:w-auto min-h-[44px] bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 text-[#3B101D] border border-[#E8D5B5] font-bold px-6 py-3 rounded-xl text-xs transition-subtle flex items-center justify-center gap-2"
            >
              <FaBookmark className="text-[#C9A45C]" /> My Bookings
            </Link>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  );
};

export default PaymentFailure;
