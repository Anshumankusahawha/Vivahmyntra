import React, { useState, useEffect, useRef } from "react";
import { FaBell, FaCheckDouble, FaCircle } from "react-icons/fa";
import { useNavigate } from "react-router-dom";
import API, { getActiveAuthToken } from "../services/api";

const NotificationDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef(null);
  const navigate = useNavigate();

  const token = getActiveAuthToken();

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const res = await API.get("/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setNotifications(res.data.notifications || []);
        setUnreadCount(res.data.unreadCount || 0);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    }
  };

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 15000); // Auto refresh every 15s
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleMarkAllRead = async () => {
    try {
      await API.put("/notifications/read-all", {}, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (error) {
      console.error(error);
    }
  };

  const handleNotificationClick = async (notif) => {
    if (!notif.isRead) {
      try {
        await API.put(`/notifications/${notif._id}/read`, {}, {
          headers: { Authorization: `Bearer ${token}` },
        });
        setNotifications(notifications.map((n) => n._id === notif._id ? { ...n, isRead: true } : n));
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        console.error(err);
      }
    }
    setIsOpen(false);
    if (notif.link) {
      navigate(notif.link);
    }
  };

  if (!token) return null;

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 text-stone-700 hover:text-[#641B2E] transition focus:outline-none cursor-pointer"
        title="Notifications"
      >
        <FaBell className="text-xl sm:text-2xl" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-[#641B2E] text-white text-[10px] font-bold rounded-full h-4 w-4 sm:h-5 sm:w-5 flex items-center justify-center border-2 border-white shadow-xs">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="fixed inset-x-3 top-16 sm:inset-x-auto sm:absolute sm:top-auto sm:right-0 sm:mt-3 sm:w-96 max-w-none sm:max-w-[calc(100vw-2rem)] bg-white rounded-2xl shadow-2xl border border-stone-200/80 z-[65] overflow-hidden font-body">
          <div className="flex items-center justify-between px-5 py-4 bg-[#FFF8ED] border-b border-[#C9A45C]/30">
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-black text-stone-900 text-sm sm:text-base">Notifications</h3>
              {unreadCount > 0 && (
                <span className="bg-[#641B2E] text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="text-xs text-[#641B2E] hover:text-[#3B101D] font-bold flex items-center gap-1 transition cursor-pointer"
              >
                <FaCheckDouble /> Mark all read
              </button>
            )}
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-stone-100 text-xs">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-stone-400">
                <FaBell className="text-4xl mx-auto mb-2 opacity-30 text-[#C9A45C]" />
                <p className="text-xs">No notifications yet</p>
              </div>
            ) : (
              notifications.map((notif) => (
                <div
                  key={notif._id}
                  onClick={() => handleNotificationClick(notif)}
                  className={`p-4 hover:bg-[#FFF8ED]/50 cursor-pointer transition flex items-start gap-3 ${
                    !notif.isRead ? "bg-[#FFF8ED]/30 font-medium" : "opacity-80"
                  }`}
                >
                  {!notif.isRead ? (
                    <FaCircle className="text-[#C9A45C] text-[8px] mt-1.5 shrink-0" />
                  ) : (
                    <div className="w-2 shrink-0" />
                  )}
                  <div className="flex-1">
                    <h4 className="text-xs font-bold text-stone-900 leading-tight">
                      {notif.title}
                    </h4>
                    <p className="text-[11px] text-stone-600 mt-1 leading-relaxed">
                      {notif.message}
                    </p>
                    <span className="text-[10px] text-stone-400 mt-1 block">
                      {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} • {new Date(notif.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationDropdown;
