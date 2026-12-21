import React, { useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "../Logo";
import {
  FaTachometerAlt,
  FaUsers,
  FaStore,
  FaShieldAlt,
  FaCalendarCheck,
  FaLayerGroup,
  FaCreditCard,
  FaStar,
  FaTag,
  FaChartLine,
  FaCog,
  FaSignOutAlt,
  FaTimes,
} from "react-icons/fa";

const navSections = [
  {
    title: "Overview",
    items: [
      { label: "Dashboard", path: "/admin/dashboard", icon: <FaTachometerAlt /> },
    ],
  },
  {
    title: "Manage Platform",
    items: [
      { label: "Clients", path: "/admin/clients", icon: <FaUsers /> },
      { label: "Vendors", path: "/admin/vendors", icon: <FaStore /> },
      { label: "Services", path: "/admin/services", icon: <FaLayerGroup /> },
      { label: "Bookings", path: "/admin/bookings", icon: <FaCalendarCheck /> },
    ],
  },
  {
    title: "Payments & Setup",
    items: [
      { label: "Payments", path: "/admin/payments", icon: <FaCreditCard /> },
      { label: "Coupons", path: "/admin/coupons", icon: <FaTag /> },
      { label: "Categories", path: "/admin/categories", icon: <FaShieldAlt /> },
      { label: "Reviews", path: "/admin/reviews", icon: <FaStar /> },
      { label: "Reports", path: "/admin/reports", icon: <FaChartLine /> },
      { label: "Settings", path: "/admin/settings", icon: <FaCog /> },
    ],
  },
];

const AdminSidebar = ({ mobileOpen, setMobileOpen }) => {
  const location = useLocation();
  const navigate = useNavigate();

  // Close on Escape & Lock body scroll when drawer is open
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      }
    };
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [mobileOpen, setMobileOpen]);

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    localStorage.removeItem("user");
    navigate("/admin/login");
  };

  const isActive = (path) => {
    if (path === "/admin/dashboard") {
      return location.pathname === "/admin/dashboard" || location.pathname === "/admin";
    }
    return location.pathname.startsWith(path);
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {mobileOpen && (
        <div
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-[55] bg-black/60 backdrop-blur-xs lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-[60] w-64 max-w-[85vw] bg-[#250811] text-[#E8D5B5] flex flex-col border-r border-[#641B2E]/60 transition-transform duration-300 ease-in-out lg:translate-x-0 font-body ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex flex-col flex-1 min-h-0">
          {/* Brand Header */}
          <div className="h-16 px-5 sm:px-6 flex items-center justify-between border-b border-[#641B2E]/60 bg-[#1A050B] shrink-0">
            <Link to="/admin/dashboard" className="flex items-center gap-2 min-w-0">
              <Logo size="sm" variant="light" />
              <span className="hidden sm:inline-block text-[9px] font-bold uppercase tracking-widest text-[#C9A45C] bg-[#C9A45C]/15 border border-[#C9A45C]/30 px-1.5 py-0.5 rounded shrink-0">
                Admin
              </span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-[#E8D5B5]/70 hover:text-white p-2 rounded-lg touch-target shrink-0"
              aria-label="Close navigation menu"
            >
              <FaTimes className="text-lg" />
            </button>
          </div>

          {/* Navigation Links */}
          <nav className="p-3 space-y-4 overflow-y-auto flex-1 min-h-0">
            {navSections.map((section) => (
              <div key={section.title} className="space-y-1">
                <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#C9A45C]/70">
                  {section.title}
                </div>
                {section.items.map((item) => {
                  const active = isActive(item.path);
                  return (
                    <Link
                      key={item.path}
                      to={item.path}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-subtle ${
                        active
                          ? "bg-[#641B2E] text-white shadow-md border-l-4 border-[#C9A45C]"
                          : "text-[#E8D5B5]/75 hover:bg-[#641B2E]/40 hover:text-white"
                      }`}
                    >
                      <span className={`text-sm ${active ? "text-[#C9A45C]" : "text-[#C9A45C]/70"}`}>
                        {item.icon}
                      </span>
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Footer Admin User & Logout */}
        <div className="p-3 border-t border-[#641B2E]/60 bg-[#1A050B]">
          <div className="flex items-center justify-between px-3 py-2 bg-[#3B101D]/70 rounded-xl mb-2 border border-[#641B2E]/40">
            <div className="truncate">
              <span className="text-[10px] font-bold uppercase text-[#C9A45C] block">● Super Admin</span>
              <span className="text-xs font-bold text-white truncate block">admin@vivahmyntra.com</span>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-950/40 rounded-xl transition-subtle cursor-pointer"
          >
            <FaSignOutAlt /> Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};

export default AdminSidebar;
