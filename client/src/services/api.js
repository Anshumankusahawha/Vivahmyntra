import axios from "axios";

const rawApiUrl = (
  import.meta.env.VITE_API_URL ||
  import.meta.env.VITE_API_BASE_URL ||
  "http://localhost:5000/api"
)
  .trim()
  .replace(/\/+$/, "");

export const API_BASE_URL = rawApiUrl.endsWith("/api")
  ? rawApiUrl
  : `${rawApiUrl}/api`;

const API = axios.create({
  baseURL: API_BASE_URL,
});

// Resolve the active token safely based on the currently signed-in role
export const getActiveAuthToken = () => {
  const role = localStorage.getItem("role");
  if (role === "vendor") {
    return localStorage.getItem("vendorToken") || localStorage.getItem("token");
  }
  if (role === "admin") {
    return localStorage.getItem("adminToken") || localStorage.getItem("token");
  }
  return (
    localStorage.getItem("token") ||
    localStorage.getItem("vendorToken") ||
    localStorage.getItem("adminToken")
  );
};

// Automatically inject JWT Token from LocalStorage on outgoing requests
API.interceptors.request.use(
  (config) => {
    const token = getActiveAuthToken();

    if (token && !config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    // Let browser/Axios set multipart boundary automatically for FormData uploads
    if (config.data instanceof FormData && config.headers["Content-Type"]) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor to handle session expiration cleanly
API.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      console.warn("Session expired or unauthorized request:", error.response.data?.message);
    }
    return Promise.reject(error);
  }
);

export default API;
