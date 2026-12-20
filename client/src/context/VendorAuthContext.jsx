import { createContext, useContext, useEffect, useState } from "react";

const VendorAuthContext = createContext();

export const VendorAuthProvider = ({ children }) => {
  const [vendor, setVendor] = useState(() => {
    const savedVendor = localStorage.getItem("vendor");
    return savedVendor ? JSON.parse(savedVendor) : null;
  });

  useEffect(() => {
    const savedVendor = localStorage.getItem("vendor");
    if (savedVendor) {
      setVendor(JSON.parse(savedVendor));
    }
  }, []);

  const loginVendor = (vendorData, token) => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    localStorage.removeItem("adminToken");
    localStorage.setItem("vendor", JSON.stringify(vendorData));
    localStorage.setItem("vendorToken", token);
    localStorage.setItem("role", "vendor");
    setVendor(vendorData);
  };

  const logoutVendor = () => {
    localStorage.removeItem("vendor");
    localStorage.removeItem("vendorToken");
    localStorage.removeItem("role");
    setVendor(null);
  };

  return (
    <VendorAuthContext.Provider
      value={{
        vendor,
        loginVendor,
        logoutVendor,
      }}
    >
      {children}
    </VendorAuthContext.Provider>
  );
};

export const useVendorAuth = () => useContext(VendorAuthContext);