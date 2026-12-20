import React, { useEffect, useState } from "react";
import API from "../services/api";
import { FaImage, FaLock } from "react-icons/fa";

/**
 * Fetches and renders a protected payment screenshot using the authenticated Axios client.
 */
const ProtectedScreenshot = ({
  screenshotUrl,
  alt = "Payment Screenshot",
  className = "w-full h-auto rounded-xl object-contain",
  fallbackText = "Screenshot unavailable",
}) => {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    let currentObjectUrl = null;

    const loadImage = async () => {
      if (!screenshotUrl) {
        setLoading(false);
        setError(fallbackText);
        return;
      }

      try {
        setLoading(true);
        setError("");
        // Normalize relative /api/... path for API instance (which already has /api baseURL)
        const requestPath = screenshotUrl.startsWith("/api/")
          ? screenshotUrl.replace(/^\/api/, "")
          : screenshotUrl;

        const response = await API.get(requestPath, { responseType: "blob" });
        if (!active) return;

        currentObjectUrl = URL.createObjectURL(response.data);
        setBlobUrl(currentObjectUrl);
      } catch (err) {
        if (!active) return;
        setError(err.response?.data?.message || fallbackText);
      } finally {
        if (active) setLoading(false);
      }
    };

    loadImage();

    return () => {
      active = false;
      if (currentObjectUrl) {
        URL.revokeObjectURL(currentObjectUrl);
      }
    };
  }, [screenshotUrl, fallbackText]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8 bg-[#FFF8ED]/60 rounded-xl border border-[#E8D5B5] text-xs text-[#641B2E] font-medium">
        Loading protected screenshot...
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div className="flex flex-col items-center justify-center p-6 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-500 text-center gap-2">
        <FaLock className="text-slate-400 text-lg" />
        <span>{error || fallbackText}</span>
        <FaImage className="hidden" />
      </div>
    );
  }

  return <img src={blobUrl} alt={alt} className={className} />;
};

export default ProtectedScreenshot;
