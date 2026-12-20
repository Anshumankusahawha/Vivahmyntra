import React, { useEffect, useState } from "react";
import { useLocation, Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import PaymentReceiptModal from "../components/PaymentReceiptModal";
import API from "../services/api";
import { FaCheckCircle, FaBookmark, FaFileInvoice, FaMoneyBillWave } from "react-icons/fa";

const PaymentSuccess = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [bookingData, setBookingData] = useState(location.state?.booking || null);
  const [paymentData, setPaymentData] = useState(location.state?.payment || null);
  const [loading, setLoading] = useState(!location.state?.booking);

  const queryBookingId = searchParams.get("bookingId");
  const token = localStorage.getItem("token");

  useEffect(() => {
    if (!bookingData && queryBookingId && token) {
      fetchPaymentInfo(queryBookingId);
    } else {
      setLoading(false);
    }
  }, [queryBookingId, token]);

  const fetchPaymentInfo = async (bId) => {
    try {
      setLoading(true);
      const res = await API.get(`/payments/booking/${bId}`);
      if (res.data.success) {
        setBookingData(res.data.booking);
        setPaymentData(res.data.payment);
      }
    } catch (err) {
      console.error("Fetch payment info error:", err);
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = bookingData?.totalAmount || bookingData?.service?.price || paymentData?.totalAmount || 0;
  const advanceAmount = bookingData?.advanceAmount || paymentData?.advanceAmount || 1000;
  const remainingAmount = bookingData?.remainingAmount || paymentData?.remainingAmount || Math.max(0, totalAmount - advanceAmount);

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col justify-between font-body">
      <Navbar />

      <div className="max-w-xl mx-auto px-4 sm:px-6 py-8 sm:py-16 w-full text-center flex-grow flex items-center justify-center">
        {loading ? (
          <div className="p-12 text-[#252126]/60 font-semibold text-sm">Verifying transaction details...</div>
        ) : (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 md:p-10 shadow-2xl shadow-[#3B101D]/5 border border-[#E8D5B5]/60 w-full relative overflow-hidden">
            {/* Top Gold Accent */}
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#641B2E] via-[#C9A45C] to-[#641B2E]" />

            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-emerald-50 text-emerald-600 border border-emerald-200 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6 text-3xl sm:text-4xl shadow-md">
              <FaCheckCircle />
            </div>

            <span className="bg-emerald-100 text-emerald-900 text-xs font-bold uppercase tracking-widest px-3 py-1 rounded-full inline-block mb-3">
              ✓ Payment Verified & Secured
            </span>

            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D] mb-2">
              Advance Payment Successful!
            </h1>
            <p className="text-[#252126]/70 text-xs sm:text-sm mb-6 leading-relaxed">
              Your online advance payment has been verified and recorded securely. Your royal wedding booking is confirmed!
            </p>

            {/* Financial Summary Box */}
            <div className="bg-[#FFF8ED]/40 p-4 sm:p-5 rounded-2xl border border-[#E8D5B5]/60 text-left text-xs space-y-3 mb-6">
              <div className="flex justify-between items-center pb-2 border-b border-[#E8D5B5]/40">
                <span className="text-[#252126]/60 font-bold">Booking Status:</span>
                <span className="font-bold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full uppercase text-[11px] sm:text-xs">
                  {bookingData?.status || "Advance Paid"}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-[#E8D5B5]/40">
                <span className="text-[#252126]/60 font-bold">Service Title:</span>
                <span className="font-bold text-[#252126] truncate max-w-[150px] sm:max-w-[200px]">
                  {bookingData?.service?.title || "Wedding Package"}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-[#E8D5B5]/40">
                <span className="text-[#252126]/60 font-bold">Total Service Price:</span>
                <span className="font-bold text-[#641B2E] text-sm">
                  ₹{Number(totalAmount).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="flex justify-between items-center pb-2 border-b border-[#E8D5B5]/40 bg-emerald-50/70 p-2.5 rounded-xl border border-emerald-100">
                <span className="text-emerald-900 font-bold">✓ Advance Paid Online:</span>
                <span className="font-black text-emerald-700 text-sm sm:text-base">
                  ₹{Number(advanceAmount).toLocaleString("en-IN")}
                </span>
              </div>

              <div className="flex justify-between items-center p-2.5 rounded-xl bg-amber-50/70 border border-amber-200">
                <span className="text-amber-950 font-bold">Remaining Due (Offline):</span>
                <span className="font-black text-amber-800 text-sm sm:text-base">
                  ₹{Number(remainingAmount).toLocaleString("en-IN")}
                </span>
              </div>

              {(paymentData?.utrNumber || paymentData?.transactionId || bookingData?.paymentId) && (
                <div className="pt-1 text-[11px] text-[#252126]/60 font-mono break-all">
                  UTR / Ref ID:{" "}
                  <strong className="text-[#641B2E]">
                    {paymentData?.utrNumber || paymentData?.transactionId || bookingData?.paymentId}
                  </strong>
                </div>
              )}
            </div>

            {/* Offline Collection Callout */}
            <div className="bg-amber-50/80 border border-amber-200 p-3.5 rounded-xl text-amber-900 text-xs text-left mb-6 flex items-start gap-2">
              <FaMoneyBillWave className="text-amber-600 text-base shrink-0 mt-0.5" />
              <p>
                The remaining balance of <strong>₹{Number(remainingAmount).toLocaleString("en-IN")}</strong> will be collected offline directly by vendor <strong>{bookingData?.vendor?.name || "your vendor"}</strong> after completing the service.
              </p>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => setShowReceiptModal(true)}
                className="w-full sm:w-auto min-h-[44px] bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 text-[#641B2E] border border-[#C9A45C]/60 font-bold px-5 py-3 rounded-xl text-xs transition-subtle shadow-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <FaFileInvoice className="text-[#C9A45C]" /> View / Download Receipt
              </button>

              <Link
                to="/my-bookings"
                className="w-full sm:w-auto min-h-[44px] bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-5 py-3 rounded-xl text-xs transition-subtle shadow-md flex items-center justify-center gap-2"
              >
                <FaBookmark className="text-[#C9A45C]" /> Go to My Bookings
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Payment Receipt Modal */}
      {showReceiptModal && (
        <PaymentReceiptModal
          booking={bookingData}
          payment={paymentData}
          onClose={() => setShowReceiptModal(false)}
        />
      )}

      <Footer />
    </div>
  );
};

export default PaymentSuccess;
