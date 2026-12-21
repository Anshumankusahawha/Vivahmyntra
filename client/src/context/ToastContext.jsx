import React, { createContext, useContext, useState } from "react";
import { FaCheckCircle, FaExclamationCircle, FaInfoCircle, FaTimes } from "react-icons/fa";

const ToastContext = createContext();

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const showToast = (message, type = "info") => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, 4000);
  };

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {/* Toast Overlay Container */}
      <div className="fixed bottom-4 right-4 left-4 sm:left-auto sm:right-5 sm:bottom-5 z-[70] flex flex-col gap-2.5 sm:max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center justify-between p-3.5 sm:p-4 rounded-xl shadow-xl border text-white transition-all duration-300 transform translate-y-0 text-xs sm:text-sm ${
              toast.type === "success"
                ? "bg-emerald-600 border-emerald-500"
                : toast.type === "error"
                ? "bg-rose-600 border-rose-500"
                : toast.type === "warning"
                ? "bg-amber-600 border-amber-500"
                : "bg-blue-600 border-blue-500"
            }`}
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              {toast.type === "success" && <FaCheckCircle className="text-base sm:text-xl shrink-0" />}
              {toast.type === "error" && <FaExclamationCircle className="text-base sm:text-xl shrink-0" />}
              {toast.type === "warning" && <FaExclamationCircle className="text-base sm:text-xl shrink-0" />}
              {toast.type === "info" && <FaInfoCircle className="text-base sm:text-xl shrink-0" />}
              <span className="font-medium break-words leading-snug">{toast.message}</span>
            </div>
            <button
              onClick={() => removeToast(toast.id)}
              className="text-white/80 hover:text-white transition ml-2 p-1 min-h-[32px] min-w-[32px] flex items-center justify-center cursor-pointer shrink-0"
              aria-label="Close notification"
            >
              <FaTimes />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
