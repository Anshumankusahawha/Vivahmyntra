import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem("user");
      const role = localStorage.getItem("role");
      const token = localStorage.getItem("token");
      // Only treat as client user if token exists and role is user (not vendor or admin)
      if (savedUser && token && role !== "vendor" && role !== "admin") {
        return JSON.parse(savedUser);
      }
      return null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("user");
      const role = localStorage.getItem("role");
      const token = localStorage.getItem("token");
      if (savedUser && token && role !== "vendor" && role !== "admin") {
        setUser(JSON.parse(savedUser));
      } else if (role === "vendor" || role === "admin" || !token) {
        setUser(null);
      }
    } catch {
      setUser(null);
    }
  }, []);

  const login = (userData, token) => {
    localStorage.removeItem("vendorToken");
    localStorage.removeItem("vendor");
    localStorage.removeItem("adminToken");
    localStorage.setItem("user", JSON.stringify(userData));
    localStorage.setItem("token", token);
    localStorage.setItem("role", userData.role || "user");
    setUser(userData);
  };

  const logout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setUser(null);
  };

  const isClientLoggedIn = Boolean(
    user &&
    localStorage.getItem("token") &&
    localStorage.getItem("role") !== "vendor" &&
    localStorage.getItem("role") !== "admin"
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        isClientLoggedIn,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
