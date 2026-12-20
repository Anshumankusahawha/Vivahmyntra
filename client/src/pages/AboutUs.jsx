import React from "react";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import OrnamentalDivider from "../components/OrnamentalDivider";
import { Link } from "react-router-dom";
import { FaShieldAlt, FaHeart, FaAward, FaCalendarCheck, FaRegHandshake, FaStar } from "react-icons/fa";

const AboutUs = () => {
  return (
    <div className="min-h-screen bg-white text-[#252126] font-body flex flex-col">
      <Navbar />

      {/* Header Banner */}
      <section className="bg-[#3B101D] text-white py-12 sm:py-16 px-4 sm:px-6 text-center relative overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#C9A45C_1px,transparent_1px)] [background-size:24px_24px]" />
        <div className="max-w-4xl mx-auto relative z-10">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-2">
            The VivahMyntra Heritage
          </span>
          <h1 className="font-heading text-2xl sm:text-4xl md:text-5xl font-bold tracking-tight text-white mb-3">
            Celebrating Sacred Unions with Royal Elegance
          </h1>
          <OrnamentalDivider color="#C9A45C" />
          <p className="text-[#E8D5B5]/90 text-xs sm:text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            VivahMyntra is India's premier wedding technology platform, bridging royal heritage traditions with seamless digital booking, verified partners, and guaranteed date availability.
          </p>
        </div>
      </section>

      {/* Mission & Vision Section */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 w-full">
        <div className="grid md:grid-cols-2 gap-8 md:gap-12 items-center">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[#641B2E] block mb-1">
              Our Purpose
            </span>
            <h2 className="font-heading text-xl sm:text-2xl md:text-3xl font-bold text-[#252126] mb-4">
              Where Auspicious Traditions Meet Modern Transparency
            </h2>
            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mb-4">
              An Indian wedding is not simply an event; it is a sacred union of two souls and two families. For decades, families faced chaotic vendor inquiries, uncertain pricing, and the devastating risk of double-booked dates.
            </p>
            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed mb-6">
              VivahMyntra was born in Prayagraj with a single mission: to bestow couples with complete peace of mind through authentic verified vendors, transparent upfront pricing, and digital booking vouchers backed by date-locking technology.
            </p>

            <div className="grid grid-cols-2 gap-3 sm:gap-4 pt-2">
              <div className="bg-[#FFF8ED] p-3.5 sm:p-4 rounded-xl border border-[#E8D5B5]">
                <h4 className="font-heading font-bold text-base sm:text-lg text-[#641B2E]">100%</h4>
                <p className="text-[11px] sm:text-xs text-gray-600 mt-0.5">Verified Vendor Credentials</p>
              </div>
              <div className="bg-[#FFF8ED] p-3.5 sm:p-4 rounded-xl border border-[#E8D5B5]">
                <h4 className="font-heading font-bold text-base sm:text-lg text-[#641B2E]">Zero</h4>
                <p className="text-[11px] sm:text-xs text-gray-600 mt-0.5">Double-Booking Guarantee</p>
              </div>
            </div>
          </div>

          <div className="relative">
            <img
              src="https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=800&q=80"
              alt="Indian Wedding Celebration"
              className="w-full h-72 sm:h-88 object-cover rounded-2xl sm:rounded-3xl shadow-lg border-2 border-[#E8D5B5]"
            />
            <div className="mt-3 sm:mt-0 sm:absolute sm:-bottom-4 sm:-left-4 bg-white border border-[#C9A45C] p-3.5 sm:p-4 rounded-2xl shadow-xl max-w-xs">
              <p className="text-xs font-bold text-[#641B2E] flex items-center gap-1.5 mb-1">
                <FaAward className="text-[#C9A45C]" /> Official Wedding Guarantee
              </p>
              <p className="text-[11px] text-gray-600">
                Verified availability, direct advance receipts, and authenticated contact.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Core Values */}
      <section className="bg-[#FFF8ED] py-12 sm:py-20 px-4 sm:px-6 border-y border-[#E8D5B5]/60">
        <div className="max-w-6xl mx-auto text-center">
          <span className="text-xs font-bold uppercase tracking-widest text-[#C9A45C] block mb-1">
            Our Pillars
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-[#252126] mb-3">
            The VivahMyntra Values
          </h2>
          <OrnamentalDivider />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:gap-8 mt-8 sm:mt-10 text-left">
            <div className="bg-white p-5 sm:p-7 rounded-2xl border border-[#E8D5B5] shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#FFF8ED] border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-lg mb-4">
                <FaShieldAlt />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-2">Integrity & Authenticity</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                We independently verify licenses, portfolio images, customer testimonials, and operational addresses for every listed partner.
              </p>
            </div>

            <div className="bg-white p-5 sm:p-7 rounded-2xl border border-[#E8D5B5] shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#FFF8ED] border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-lg mb-4">
                <FaCalendarCheck />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-2">Guaranteed Availability</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                When you reserve with advance payment, the vendor's date is immediately locked across the platform, eliminating painful last-minute cancellations.
              </p>
            </div>

            <div className="bg-white p-5 sm:p-7 rounded-2xl border border-[#E8D5B5] shadow-xs">
              <div className="w-12 h-12 rounded-xl bg-[#FFF8ED] border border-[#C9A45C]/40 text-[#641B2E] flex items-center justify-center text-lg mb-4">
                <FaHeart />
              </div>
              <h3 className="font-heading text-base sm:text-lg font-bold text-[#252126] mb-2">Sacred Hospitality</h3>
              <p className="text-gray-600 text-xs leading-relaxed">
                Our support team treats every wedding with the devotion and warmth of family, assisting both couples and service professionals at every step.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 sm:py-16 text-center">
        <h3 className="font-heading text-xl sm:text-2xl font-bold text-[#252126] mb-3">
          Plan Your Big Day with Confidence
        </h3>
        <p className="text-gray-600 text-xs sm:text-sm mb-6 max-w-lg mx-auto">
          Explore handcrafted packages or get listed as a verified wedding partner today.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
          <Link
            to="/services"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-6 py-2.5 rounded-xl text-xs sm:text-sm transition-colors border border-[#C9A45C]/40 shadow-xs"
          >
            Explore Services
          </Link>
          <Link
            to="/contact"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center text-[#641B2E] hover:bg-[#FFF8ED] font-semibold px-6 py-2.5 rounded-xl text-xs sm:text-sm transition-colors border border-[#C9A45C]"
          >
            Contact Support
          </Link>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default AboutUs;
