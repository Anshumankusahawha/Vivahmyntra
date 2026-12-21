import React, { useEffect } from "react";
import Logo from "../Logo";
import {
  FaTachometerAlt,
  FaPlusCircle,
  FaBoxOpen,
  FaClipboardList,
  FaChartLine,
  FaUser,
  FaSignOutAlt,
  FaHome,
  FaTimes,
} from "react-icons/fa";
import { Link, useNavigate, useLocation } from "react-router-dom";

const Sidebar = ({ mobileOpen, setMobileOpen }) => {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, setMobileOpen]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  const handleLogout = () => {
    localStorage.removeItem("vendorToken");
    localStorage.removeItem("vendor");
    localStorage.removeItem("role");
    if (setMobileOpen) setMobileOpen(false);
    navigate("/vendor/login");
  };

  const navItems = [
    { label: "Dashboard", path: "/vendor/dashboard", icon: <FaTachometerAlt />, sub: "Overview & earnings" },
    { label: "Add New Service", path: "/vendor/add-service", icon: <FaPlusCircle />, sub: "Create a listing" },
    { label: "Manage Services", path: "/vendor/services", icon: <FaBoxOpen />, sub: "Edit prices & photos" },
    { label: "Booking Requests", path: "/vendor/bookings", icon: <FaClipboardList />, sub: "Accept or reject" },
    { label: "Manage Availability", path: "/vendor/dashboard#availability", icon: <FaChartLine />, sub: "Calendar & offline dates" },
    { label: "View Profile", path: "/vendor/edit-profile", icon: <FaUser />, sub: "Details & verification" },
  ];

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Drawer / Fixed Desktop Sidebar */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-[60] w-72 max-w-[85vw] bg-[#3B101D] text-white shadow-xl flex flex-col shrink-0 font-body border-r border-[#641B2E] transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          {/* Vendor Logo Header */}
          <div className="p-4 sm:p-5 border-b border-[#641B2E]/80 bg-[#250811]/40 flex items-center justify-between shrink-0">
            <div>
              <Link
                to="/vendor/dashboard"
                onClick={() => setMobileOpen && setMobileOpen(false)}
                className="flex items-center gap-2"
              >
                <Logo size="sm" variant="light" />
              </Link>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#C9A45C] bg-[#C9A45C]/15 border border-[#C9A45C]/30 px-2 py-0.5 rounded">
                  VivahMyntra Partner Portal
                </span>
              </div>
            </div>

            {/* Mobile Close Button */}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-[#E8D5B5]/70 hover:text-white p-2 rounded-xl hover:bg-[#641B2E]/60 transition-colors touch-target"
              aria-label="Close menu"
            >
              <FaTimes className="text-lg" />
            </button>
          </div>

          {/* Sidebar Navigation */}
          <nav className="mt-4 sm:mt-5 space-y-1 px-3 overflow-y-auto flex-1 min-h-0 pb-4">
            {navItems.map((item) => {
              const isActive = item.path.includes("#")
                ? location.pathname + location.hash === item.path
                : location.pathname === item.path && !location.hash;
              return (
                <Link
                  key={item.label}
                  to={item.path}
                  onClick={() => setMobileOpen && setMobileOpen(false)}
                  className={`flex items-center gap-3.5 px-4 py-2.5 rounded-xl transition-subtle text-sm font-medium touch-target ${
                    isActive
                      ? "bg-[#641B2E] text-white font-bold shadow-md border-l-4 border-[#C9A45C]"
                      : "text-[#E8D5B5]/85 hover:bg-[#641B2E]/50 hover:text-white"
                  }`}
                >
                  <span className={`text-base shrink-0 ${isActive ? "text-[#C9A45C]" : "text-[#C9A45C]/70"}`}>
                    {item.icon}
                  </span>
                  <div className="min-w-0">
                    <span className="block leading-tight">{item.label}</span>
                    <span className="block text-[10px] text-[#E8D5B5]/60 font-normal truncate">{item.sub}</span>
                  </div>
                </Link>
              );
            })}

            <div className="pt-3 mt-3 border-t border-[#641B2E]/60 px-1">
              <Link
                to="/"
                onClick={() => setMobileOpen && setMobileOpen(false)}
                className="flex items-center gap-3.5 px-4 py-3 rounded-xl text-[#E8D5B5]/70 hover:bg-[#641B2E]/40 hover:text-white transition-subtle text-sm font-medium touch-target"
              >
                <FaHome className="text-base text-[#C9A45C]/70" /> Customer Home
              </Link>
            </div>
          </nav>
        </div>

        {/* Logout Footer Button */}
        <div className="border-t border-[#641B2E]/80 p-3 bg-[#250811]/30">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 hover:bg-rose-900/60 w-full rounded-xl transition-subtle text-sm font-bold text-rose-200 hover:text-white cursor-pointer touch-target"
          >
            <FaSignOutAlt className="text-base" />
            Logout Partner
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
