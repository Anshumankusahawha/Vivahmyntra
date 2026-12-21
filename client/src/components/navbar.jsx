import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FaUserCircle,
  FaBars,
  FaTimes,
  FaStore,
  FaSignOutAlt,
  FaTachometerAlt,
  FaHeart,
  FaUserPlus,
  FaSignInAlt,
  FaCalendarCheck,
  FaBoxOpen,
} from "react-icons/fa";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import Logo from "./Logo";

const Navbar = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, isClientLoggedIn, user } = useAuth();
  const { showToast } = useToast();

  const userToken = localStorage.getItem("token");
  const userRole = localStorage.getItem("role");

  // Determine if logged-in vendor
  const isVendorLoggedIn = Boolean(
    localStorage.getItem("vendorToken") || userRole === "vendor"
  );

  // Determine if logged-in customer (strictly client role, not vendor or admin)
  const isCustomerLoggedIn = Boolean(
    !isVendorLoggedIn &&
      (isClientLoggedIn || (userToken && userRole !== "vendor" && userRole !== "admin"))
  );

  // Close mobile drawer on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Handle Escape key to close mobile drawer
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && mobileMenuOpen) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  // Prevent background scroll when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const handleLogout = () => {
    logout();
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("role");
    showToast("Logged out successfully", "info");
    setMobileMenuOpen(false);
    navigate("/");
  };

  const navLinks = [
    { label: "Home", path: "/" },
    { label: "Services", path: "/services" },
    { label: "About Us", path: "/about" },
    { label: "Contact", path: "/contact" },
  ];

  return (
    <>
      <nav className="bg-white/95 backdrop-blur-md sticky top-0 z-50 border-b border-[#E8D5B5]/60 shadow-[0_2px_12px_rgba(59,16,29,0.04)] font-body transition-subtle">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex items-center gap-2 group transition-transform hover:scale-[1.01] shrink-0"
            aria-label="VivahMyntra Home"
          >
            <Logo size="md" showText={true} />
          </Link>

          {/* Desktop Navigation */}
          <ul className="hidden lg:flex items-center gap-5 xl:gap-7 text-[13.5px] font-medium text-[#252126] whitespace-nowrap">
            {navLinks.map((link) => {
              const active = location.pathname === link.path;
              return (
                <li key={link.path}>
                  <Link
                    to={link.path}
                    className={`transition-colors py-1.5 px-1 relative whitespace-nowrap ${
                      active
                        ? "text-[#641B2E] font-bold"
                        : "text-[#524B54] hover:text-[#641B2E]"
                    }`}
                  >
                    {link.label}
                    {active && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#C9A45C] rounded-full" />
                    )}
                  </Link>
                </li>
              );
            })}

            {/* Role-based Nav actions */}
            {isVendorLoggedIn ? (
              <>
                <li>
                  <Link
                    to="/vendor/dashboard"
                    className="bg-[#641B2E] hover:bg-[#3B101D] text-white px-4 py-2 rounded-xl font-semibold text-xs transition-colors flex items-center gap-1.5 shadow-xs border border-[#C9A45C]/30"
                  >
                    <FaStore className="text-[#C9A45C]" /> Vendor Portal
                  </Link>
                </li>
                <li>
                  <Link
                    to="/vendor/services"
                    className={`text-xs font-semibold py-1.5 transition-colors ${
                      location.pathname === "/vendor/services"
                        ? "text-[#641B2E] font-bold"
                        : "text-[#524B54] hover:text-[#641B2E]"
                    }`}
                  >
                    Manage Services
                  </Link>
                </li>
              </>
            ) : !isCustomerLoggedIn ? (
              <>
                <li>
                  <Link to="/vendor/auth">
                    <button className="border border-[#C9A45C] text-[#641B2E] bg-[#FFF8ED]/80 hover:bg-[#C9A45C] hover:text-white px-3.5 py-1.5 rounded-xl font-semibold transition text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap">
                      <FaStore className="text-[#C9A45C] group-hover:text-white shrink-0" /> Become a Vendor
                    </button>
                  </Link>
                </li>

                <li>
                  <Link to="/login">
                    <button className="bg-[#641B2E] hover:bg-[#3B101D] text-white px-5 py-2 rounded-xl font-semibold text-xs transition shadow-sm border border-[#C9A45C]/30 cursor-pointer whitespace-nowrap">
                      Sign In
                    </button>
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link
                    to="/my-bookings"
                    className={`hover:text-[#641B2E] transition flex items-center gap-1.5 text-xs font-semibold ${
                      location.pathname === "/my-bookings" ? "text-[#641B2E] font-bold" : "text-[#524B54]"
                    }`}
                    title="My Bookings"
                  >
                    <FaCalendarCheck className="text-[#C9A45C]" /> My Bookings
                  </Link>
                </li>
                <li>
                  <Link
                    to="/wishlist"
                    className={`hover:text-[#641B2E] transition flex items-center gap-1 text-xs font-semibold ${
                      location.pathname === "/wishlist" ? "text-[#641B2E] font-bold" : "text-[#524B54]"
                    }`}
                    title="My Wishlist"
                  >
                    <FaHeart className="text-[#C9A45C]" /> Wishlist
                  </Link>
                </li>
                <li>
                  <Link
                    to="/dashboard"
                    className={`hover:text-[#641B2E] transition flex items-center gap-1.5 text-xs font-bold ${
                      location.pathname === "/dashboard" ? "text-[#641B2E]" : "text-[#524B54]"
                    }`}
                  >
                    <FaTachometerAlt className="text-[#C9A45C]" /> Dashboard
                  </Link>
                </li>
                <li>
                  <Link to="/profile" title="My Profile">
                    <FaUserCircle className="text-2xl text-[#641B2E] hover:text-[#3B101D] transition cursor-pointer" />
                  </Link>
                </li>
                <li>
                  <button
                    onClick={handleLogout}
                    className="text-xs font-semibold text-[#524B54] hover:text-[#641B2E] border border-gray-200 hover:border-[#C9A45C] px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 cursor-pointer"
                  >
                    <FaSignOutAlt /> Logout
                  </button>
                </li>
              </>
            )}
          </ul>

          {/* Mobile Hamburger Toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden text-2xl text-[#641B2E] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C9A45C] p-2 rounded-xl hover:bg-[#FFF8ED] transition touch-target shrink-0"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileMenuOpen ? "Close Navigation Menu" : "Open Navigation Menu"}
          >
            {mobileMenuOpen ? <FaTimes /> : <FaBars />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[55] lg:hidden transition-opacity duration-300"
          aria-hidden="true"
        />
      )}

      {/* Smooth Mobile Navigation Drawer */}
      <div
        id="mobile-navigation-drawer"
        role="dialog"
        aria-modal="true"
        aria-hidden={!mobileMenuOpen}
        aria-label="Mobile Navigation"
        className={`fixed top-0 right-0 bottom-0 w-[85%] max-w-sm bg-[#FFF8ED] z-[60] lg:hidden shadow-2xl flex flex-col justify-between border-l border-[#E8D5B5] transform transition-all duration-300 ease-in-out ${
          mobileMenuOpen ? "translate-x-0 visible pointer-events-auto" : "translate-x-full invisible pointer-events-none"
        }`}
      >
        <div className="overflow-y-auto p-5 space-y-4">
          {/* Drawer Header */}
          <div className="flex items-center justify-between pb-3 border-b border-[#E8D5B5]">
            <Logo size="sm" showText={true} />
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="p-2 rounded-full text-[#641B2E] hover:bg-[#E8D5B5]/40 transition text-lg"
              aria-label="Close menu"
            >
              <FaTimes />
            </button>
          </div>

          {/* User Status Header if Logged In */}
          {isCustomerLoggedIn && (
            <div className="bg-white p-3.5 rounded-2xl border border-[#E8D5B5] flex items-center gap-3">
              <FaUserCircle className="text-3xl text-[#641B2E] shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A45C] block">
                  Logged in as Customer
                </span>
                <span className="text-sm font-bold text-[#3B101D] truncate block">
                  {user?.name || "Customer Account"}
                </span>
              </div>
            </div>
          )}

          {isVendorLoggedIn && (
            <div className="bg-[#3B101D] text-white p-3.5 rounded-2xl border border-[#C9A45C]/40 flex items-center gap-3">
              <FaStore className="text-2xl text-[#C9A45C] shrink-0" />
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A45C] block">
                  Vendor Partner Portal
                </span>
                <span className="text-sm font-bold text-white truncate block">
                  Vendor Control Panel
                </span>
              </div>
            </div>
          )}

          {/* Main Navigation Links */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 px-2 block mb-1">
              Explore VivahMyntra
            </span>
            {navLinks.map((link) => {
              const active = location.pathname === link.path;
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center px-3.5 py-2.5 rounded-xl text-sm font-semibold transition ${
                    active
                      ? "bg-[#641B2E] text-white font-bold shadow-xs"
                      : "text-[#252126] hover:bg-[#E8D5B5]/40 hover:text-[#641B2E]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </div>

          {/* Role Specific Actions */}
          <div className="pt-2 border-t border-[#E8D5B5] space-y-1">
            {isVendorLoggedIn ? (
              <>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 px-2 block mb-1">
                  Vendor Management
                </span>
                <Link
                  to="/vendor/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#641B2E] hover:bg-white transition"
                >
                  <FaTachometerAlt className="text-[#C9A45C]" /> Vendor Dashboard
                </Link>
                <Link
                  to="/vendor/add-service"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaBoxOpen className="text-[#C9A45C]" /> Add New Service
                </Link>
                <Link
                  to="/vendor/services"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaBoxOpen className="text-[#C9A45C]" /> Manage Services
                </Link>
                <Link
                  to="/vendor/bookings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaCalendarCheck className="text-[#C9A45C]" /> Booking Requests
                </Link>
                <Link
                  to="/vendor/dashboard#availability"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaCalendarCheck className="text-[#C9A45C]" /> Manage Availability
                </Link>
                <Link
                  to="/vendor/edit-profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaUserCircle className="text-[#C9A45C]" /> View Profile
                </Link>
              </>
            ) : isCustomerLoggedIn ? (
              <>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 px-2 block mb-1">
                  Customer Account
                </span>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#641B2E] hover:bg-white transition"
                >
                  <FaTachometerAlt className="text-[#C9A45C]" /> Customer Dashboard
                </Link>
                <Link
                  to="/my-bookings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaCalendarCheck className="text-[#C9A45C]" /> My Bookings
                </Link>
                <Link
                  to="/wishlist"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaHeart className="text-[#C9A45C]" /> My Wishlist
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#252126] hover:bg-white transition"
                >
                  <FaUserCircle className="text-[#C9A45C]" /> My Profile
                </Link>
              </>
            ) : (
              <>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#641B2E]/70 px-2 block mb-1">
                  Account & Partnership
                </span>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full bg-[#641B2E] hover:bg-[#3B101D] text-white py-3 rounded-xl font-bold text-sm shadow-xs transition"
                >
                  <FaSignInAlt /> Customer Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full bg-white border border-[#C9A45C] text-[#641B2E] py-3 rounded-xl font-bold text-sm transition hover:bg-[#FFF8ED]"
                >
                  <FaUserPlus /> Create New Account
                </Link>
                <Link
                  to="/vendor/auth"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-center gap-2 w-full bg-[#3B101D] text-[#E8D5B5] py-3 rounded-xl font-bold text-sm border border-[#C9A45C]/40 transition hover:bg-[#250811]"
                >
                  <FaStore className="text-[#C9A45C]" /> Become a Verified Vendor
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Drawer Footer */}
        {(isCustomerLoggedIn || isVendorLoggedIn) && (
          <div className="p-4 border-t border-[#E8D5B5] bg-white">
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-xl transition cursor-pointer"
            >
              <FaSignOutAlt /> Log Out Account
            </button>
          </div>
        )}
      </div>
    </>
  );
};

export default Navbar;
