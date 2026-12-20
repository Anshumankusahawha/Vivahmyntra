import { Navigate, useLocation } from "react-router-dom";
import { useVendorAuth } from "../context/VendorAuthContext";

const VendorProtectedRoute = ({ children }) => {
  const { vendor } = useVendorAuth();
  const location = useLocation();

  if (!vendor) {
    const currentPath = location.pathname + location.search;
    return (
      <Navigate
        to={`/vendor/login?redirect=${encodeURIComponent(currentPath)}`}
        replace
      />
    );
  }

  // Pending, Rejected or Blocked vendors cannot access operational vendor dashboard
  if (vendor.isBlocked || vendor.vendorStatus === "Rejected" || vendor.vendorStatus === "Pending") {
    return <Navigate to="/vendor/login?error=account_not_active" replace />;
  }

  return children;
};

export default VendorProtectedRoute;