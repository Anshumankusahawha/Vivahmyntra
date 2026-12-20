import React, { useEffect, useState } from "react";
import API from "../services/api";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import ServiceCard from "../components/ServiceCard";
import { FaHeart, FaArrowLeft } from "react-icons/fa";
import { Link } from "react-router-dom";
import { useToast } from "../context/ToastContext";

const Wishlist = () => {
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchWishlist();
  }, [token]);

  const fetchWishlist = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/wishlist", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setWishlist(res.data.wishlist || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Failed to load wishlist", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveFromWishlist = (serviceId) => {
    setWishlist((prev) => prev.filter((s) => s._id !== serviceId));
  };

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col font-body">
      <Navbar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full flex-grow">
        {/* Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 pb-4 border-b border-[#E8D5B5]/60 gap-3 sm:gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D] flex items-center gap-2.5 sm:gap-3">
              <FaHeart className="text-[#641B2E]" /> My Saved Wishlist
            </h1>
            <p className="text-[#252126]/70 text-xs sm:text-sm mt-1">
              Your favorite wedding services saved for easy reference and booking.
            </p>
          </div>

          <Link
            to="/services"
            className="flex items-center gap-2 text-[#641B2E] hover:text-[#3B101D] font-semibold text-xs sm:text-sm transition-subtle touch-target"
          >
            <FaArrowLeft className="text-[#C9A45C]" /> Browse More Services
          </Link>
        </div>

        {/* Wishlist Items */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl h-80 animate-pulse border border-[#E8D5B5]/60" />
            ))}
          </div>
        ) : wishlist.length === 0 ? (
          <div className="bg-white rounded-2xl sm:rounded-3xl p-8 sm:p-12 text-center max-w-md mx-auto shadow-sm border border-[#E8D5B5]/60 my-8 sm:my-12">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl sm:text-3xl">
              <FaHeart />
            </div>
            <h3 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D] mb-2">Your Wishlist is Empty</h3>
            <p className="text-[#252126]/70 text-xs sm:text-sm mb-6 leading-relaxed">
              Explore our verified banquet halls, caterers, decorators, and photographers, then click the heart icon to save services here!
            </p>
            <Link
              to="/services"
              className="bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-6 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm transition-subtle inline-block shadow-md touch-target"
            >
              Explore Wedding Services
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6 lg:gap-8">
            {wishlist.map((service) => (
              <ServiceCard
                key={service._id}
                service={service}
                isWishlistedInitial={true}
                onWishlistToggle={handleRemoveFromWishlist}
              />
            ))}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
};

export default Wishlist;
