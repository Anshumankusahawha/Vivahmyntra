import React, { useState } from "react";
import AdminSidebar from "./AdminSidebar";
import { FaBars, FaExternalLinkAlt } from "react-icons/fa";
import { Link } from "react-router-dom";

const AdminLayout = ({
  children,
  title = "Admin Control Center",
  subtitle = "VivahMyntra Wedding Services Management",
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col font-body text-[#252126]">
      {/* Sidebar Component */}
      <AdminSidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main Content Area (offset by sidebar width on desktop) */}
      <div className="lg:pl-64 flex flex-col flex-1 min-w-0">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-[#E8D5B5]/60 sticky top-0 z-30 px-3.5 sm:px-6 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl text-[#3B101D] hover:bg-[#FFF8ED] transition-subtle cursor-pointer touch-target shrink-0"
              title="Open Navigation"
              aria-label="Open Navigation"
            >
              <FaBars className="text-lg" />
            </button>

            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-bold font-heading text-[#3B101D] tracking-tight leading-tight truncate">
                {title}
              </h1>
              <p className="text-[11px] text-[#252126]/60 font-medium hidden sm:block truncate">
                {subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <Link
              to="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 text-xs font-bold text-[#3B101D] hover:text-[#641B2E] px-3 py-1.5 rounded-xl border border-[#E8D5B5] hover:border-[#C9A45C] transition-subtle"
              title="View Public Marketplace"
            >
              <FaExternalLinkAlt className="text-[10px] text-[#C9A45C]" /> Live Marketplace
            </Link>

            <div className="flex items-center gap-2 pl-2 border-l border-[#E8D5B5]/60">
              <span className="w-8 h-8 rounded-full bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/40 flex items-center justify-center font-bold text-xs">
                A
              </span>
              <span className="text-xs font-bold text-[#3B101D] hidden md:inline">
                Super Admin
              </span>
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="p-4 sm:p-6 lg:p-8 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
