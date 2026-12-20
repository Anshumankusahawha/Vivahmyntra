import React, { useState } from "react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";

const VendorLayout = ({ children }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 font-body flex flex-col">
      {/* Sidebar (drawer on mobile/tablet, fixed on desktop) */}
      <Sidebar mobileOpen={mobileOpen} setMobileOpen={setMobileOpen} />

      {/* Main Content Area (offset by sidebar on lg+) */}
      <div className="lg:pl-72 flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <Topbar onMenuClick={() => setMobileOpen(true)} />

        {/* Page Content */}
        <main className="p-4 sm:p-6 lg:p-8 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
};

export default VendorLayout;
