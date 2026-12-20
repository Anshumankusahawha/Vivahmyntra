import jwt from "jsonwebtoken";

/**
 * Resolve JWT signing/verification secret cleanly; fail closed in production if missing.
 */
export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("FATAL: JWT_SECRET environment variable is required in production.");
    }
    return "vivah_secret_key_fallback";
  }
  return secret;
};

export const verifyToken = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "No token provided",
      });
    }

    const token = authHeader.split(" ")[1];

    const decoded = jwt.verify(token, getJwtSecret());

    req.user = decoded;

    next();

  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid Token",
    });
  }
};

export const protect = verifyToken;

export const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Access denied. Role '${req.user?.role || "guest"}' is not authorized.`,
      });
    }
    next();
  };
};

export const isAdmin = authorizeRole("admin");
export const admin = isAdmin;

export const isVendor = authorizeRole("vendor");
export const vendor = isVendor;

// Client / Customer Only Authorization Middleware
export const isClient = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      success: false,
      message: "Authentication required. Please log in to continue.",
    });
  }

  const role = req.user.role || "user";
  if (role !== "user") {
    return res.status(403).json({
      success: false,
      message: `Access denied. ${role === "vendor" ? "Vendor" : "Admin"} accounts cannot perform customer booking actions.`,
    });
  }

  next();
};

export const isCustomer = isClient;
