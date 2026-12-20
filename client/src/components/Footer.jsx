import React from "react";
import {
  FaFacebookF,
  FaInstagram,
  FaTwitter,
  FaLinkedinIn,
  FaEnvelope,
  FaMapMarkerAlt,
} from "react-icons/fa";
import { Link } from "react-router-dom";
import Logo from "./Logo";
import OrnamentalDivider from "./OrnamentalDivider";

const Footer = () => {
  return (
    <footer className="bg-[#3B101D] text-[#E8D5B5] mt-12 sm:mt-20 border-t-2 border-[#C9A45C]/40 font-body relative overflow-hidden">
      {/* Subtle traditional top motif overlay */}
      <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-[#C9A45C] to-transparent opacity-80" />

      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-10 sm:py-16 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-12 relative z-10">
        {/* Brand Column */}
        <div className="space-y-4">
          <div>
            <Logo size="md" variant="light" showTagline={true} />
          </div>

          <p className="text-[#E8D5B5]/80 leading-relaxed text-xs sm:text-sm">
            India's trusted royal wedding services marketplace. Discover verified banquets, luxury venues, royal caterers, cinematographers, and bridal artists.
          </p>

          <div className="flex items-center gap-3 pt-2">
            <a
              href="https://facebook.com"
              target="_blank"
              rel="noreferrer"
              className="w-10 h-10 rounded-full bg-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-[#C9A45C] hover:bg-[#C9A45C] hover:text-[#3B101D] transition-colors text-sm touch-target"
              aria-label="Facebook"
            >
              <FaFacebookF />
            </a>
            <a
              href="https://www.instagram.com/vivahmyntra/?hl=en"
              target="_blank"
              rel="noopener noreferrer"
              className="w-10 h-10 rounded-full bg-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-[#C9A45C] hover:bg-[#C9A45C] hover:text-[#3B101D] transition-colors text-sm touch-target"
              aria-label="Instagram"
            >
              <FaInstagram />
            </a>
            <a
              href="https://twitter.com"
              target="_blank"
              rel="noreferrer"
              className="w-10 h-10 rounded-full bg-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-[#C9A45C] hover:bg-[#C9A45C] hover:text-[#3B101D] transition-colors text-sm touch-target"
              aria-label="Twitter"
            >
              <FaTwitter />
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              className="w-10 h-10 rounded-full bg-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-[#C9A45C] hover:bg-[#C9A45C] hover:text-[#3B101D] transition-colors text-sm touch-target"
              aria-label="LinkedIn"
            >
              <FaLinkedinIn />
            </a>
          </div>
        </div>

        {/* Explore Links */}
        <div>
          <h3 className="font-heading text-base sm:text-lg font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
            <span className="text-[#C9A45C]">✦</span> Explore VivahMyntra
          </h3>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#E8D5B5]/80">
            <li><Link to="/" className="hover:text-[#C9A45C] transition inline-block py-1">Home</Link></li>
            <li><Link to="/services" className="hover:text-[#C9A45C] transition inline-block py-1">Wedding Services</Link></li>
            <li><Link to="/about" className="hover:text-[#C9A45C] transition inline-block py-1">About Our Platform</Link></li>
            <li><Link to="/wishlist" className="hover:text-[#C9A45C] transition inline-block py-1">Saved Wishlist</Link></li>
            <li><Link to="/my-bookings" className="hover:text-[#C9A45C] transition inline-block py-1">Track Bookings</Link></li>
          </ul>
        </div>

        {/* Vendors & Partners */}
        <div>
          <h3 className="font-heading text-base sm:text-lg font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
            <span className="text-[#C9A45C]">✦</span> Vendor Community
          </h3>

          <ul className="space-y-2.5 text-xs sm:text-sm text-[#E8D5B5]/80">
            <li><Link to="/vendor/login" className="hover:text-[#C9A45C] transition inline-block py-1">Vendor Sign In</Link></li>
            <li><Link to="/vendor/register" className="hover:text-[#C9A45C] transition inline-block py-1">Join as Verified Vendor</Link></li>
            <li><Link to="/vendor/dashboard" className="hover:text-[#C9A45C] transition inline-block py-1">Vendor Control Panel</Link></li>
            <li><Link to="/contact" className="hover:text-[#C9A45C] transition inline-block py-1">Partnership Inquiries</Link></li>
            <li><Link to="/admin/login" className="hover:text-[#C9A45C] transition inline-block py-1 text-xs opacity-70">Admin Portal</Link></li>
          </ul>
        </div>

        {/* Contact Information */}
        <div>
          <h3 className="font-heading text-base sm:text-lg font-bold text-white mb-3 sm:mb-4 flex items-center gap-2">
            <span className="text-[#C9A45C]">✦</span> Official Assistance
          </h3>

          <div className="space-y-3 text-xs sm:text-sm text-[#E8D5B5]/80">
            <p className="flex items-start gap-3">
              <FaMapMarkerAlt className="text-[#C9A45C] shrink-0 mt-1" />
              <span>Civil Lines, Prayagraj, Uttar Pradesh 211001, India</span>
            </p>

            <p className="flex items-center gap-3">
              <FaEnvelope className="text-[#C9A45C] shrink-0" />
              <a
                href="mailto:vivahmyntra@gmail.com"
                className="hover:text-[#C9A45C] transition break-all"
              >
                vivahmyntra@gmail.com
              </a>
            </p>
          </div>
        </div>
      </div>

      {/* Decorative Ornamental Divider */}
      <div className="max-w-4xl mx-auto px-6 opacity-60">
        <OrnamentalDivider color="#C9A45C" />
      </div>

      {/* Bottom Bar */}
      <div className="border-t border-[#641B2E] bg-black/25">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-4 flex flex-col sm:flex-row justify-between items-center text-xs text-[#E8D5B5]/60 gap-3 text-center sm:text-left">
          <p>© 2026 VivahMyntra. Your Wedding, Our Services. All Rights Reserved.</p>
          <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
            <Link to="/about" className="hover:text-white transition">About</Link>
            <Link to="/contact" className="hover:text-white transition">Contact & Help</Link>
            <span className="opacity-40 hidden sm:inline">|</span>
            <span className="text-[#C9A45C]/80">Guaranteed Date Availability</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
