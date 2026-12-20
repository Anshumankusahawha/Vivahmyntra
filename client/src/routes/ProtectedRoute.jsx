import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ProtectedRoute = ({ children }) => {
  const { user, isClientLoggedIn } = useAuth();
  const location = useLocation();

  const role = localStorage.getItem("role");
  const token = localStorage.getItem("token");

  // Client authentication check: must have token, user, and role !== vendor/admin
  const isAuthenticated = Boolean(
    (isClientLoggedIn || user) &&
    token &&
    role !== "vendor" &&
    role !== "admin"
  );

  if (!isAuthenticated) {
    const currentPath = location.pathname + location.search;
    return (
      <Navigate
        to={`/login?redirect=${encodeURIComponent(currentPath)}`}
        state={{ from: currentPath, message: "Please log in to access this page." }}
        replace
      />
    );
  }

  return children;
};

export default ProtectedRoute;
