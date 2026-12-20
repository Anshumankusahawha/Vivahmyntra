import React from "react";
import { FaUserCircle, FaBars } from "react-icons/fa";
import { Link } from "react-router-dom";
import NotificationDropdown from "../NotificationDropdown";

const Topbar = ({ onMenuClick }) => {
  return (
    <div className="bg-white shadow-xs border-b border-[#E8D5B5]/60 px-4 sm:px-8 py-3.5 sm:py-4 flex justify-between items-center font-body sticky top-0 z-30">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          className="lg:hidden p-2 rounded-xl text-[#3B101D] hover:bg-[#FFF8ED] transition-colors touch-target flex items-center justify-center shrink-0 border border-[#E8D5B5]"
          title="Open Menu"
          aria-label="Open Menu"
        >
          <FaBars className="text-lg" />
        </button>

        <div className="min-w-0">
          <h2 className="text-base sm:text-xl font-bold font-heading text-[#3B101D] truncate">
            Vendor Control Center
          </h2>
          <p className="text-[#252126]/60 text-xs hidden sm:block truncate">
            Manage your wedding services, calendar availability, and booking requests.
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <NotificationDropdown />

        <Link
          to="/vendor/edit-profile"
          title="Vendor Profile"
          className="touch-target flex items-center justify-center"
        >
          <FaUserCircle className="text-2xl sm:text-3xl text-[#641B2E] hover:text-[#3B101D] transition-subtle" />
        </Link>
      </div>
    </div>
  );
};

export default Topbar;
