import React, { useEffect, useState, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  FaUserEdit,
  FaSignOutAlt,
  FaBookmark,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaMapMarkerAlt,
  FaEnvelope,
  FaPhone,
  FaTimes,
  FaSave,
  FaCamera,
} from "react-icons/fa";
import Navbar from "../components/navbar";
import Footer from "../components/Footer";
import API from "../services/api";
import { useToast } from "../context/ToastContext";

const Profile = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const fileInputRef = useRef(null);

  const [profileData, setProfileData] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, accepted: 0, rejected: 0 });
  const [loading, setLoading] = useState(true);

  // Edit Profile Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editForm, setEditForm] = useState({ name: "", phone: "", city: "" });
  const [selectedAvatarFile, setSelectedAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const token = localStorage.getItem("token") || localStorage.getItem("vendorToken");

  useEffect(() => {
    const savedUser = localStorage.getItem("user");
    const savedVendor = localStorage.getItem("vendor");

    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        setProfileData(u);
        setEditForm({ name: u.name || "", phone: u.phone || "", city: u.city || "" });
      } catch (e) {
        console.error("Failed to parse user from localStorage", e);
      }
    } else if (savedVendor) {
      try {
        const v = JSON.parse(savedVendor);
        setProfileData(v);
        setEditForm({ name: v.name || "", phone: v.phone || "", city: v.city || "" });
      } catch (e) {
        console.error("Failed to parse vendor from localStorage", e);
      }
    }

    if (token) {
      fetchUserProfile();
    }
  }, [token]);

  const fetchUserProfile = async () => {
    try {
      const res = await API.get("/auth/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.success && res.data?.user) {
        const u = res.data.user;
        setProfileData(u);
        setEditForm({ name: u.name || "", phone: u.phone || "", city: u.city || "" });
        localStorage.setItem("user", JSON.stringify(u));
      }
    } catch (err) {
      console.warn("Could not fetch remote profile, using cached data:", err.message);
    }
  };

  useEffect(() => {
    fetchBookingsData();
  }, [token]);

  const fetchBookingsData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const role = localStorage.getItem("role");
      const endpoint =
        role === "vendor"
          ? "/bookings/vendor"
          : "/bookings/my-bookings";

      const res = await API.get(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.data.success) {
        const fetchedBookings = res.data.bookings || [];
        setBookings(fetchedBookings);
        setStats({
          total: fetchedBookings.length,
          pending: fetchedBookings.filter((b) => b.status === "Pending").length,
          accepted: fetchedBookings.filter((b) => b.status === "Accepted").length,
          rejected: fetchedBookings.filter((b) => b.status === "Rejected").length,
        });
      }
    } catch (err) {
      console.error("Fetch profile stats error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    showToast("Logged out successfully", "info");
    navigate("/login");
  };

  const handleAvatarChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setSelectedAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setSavingProfile(true);

    try {
      const formData = new FormData();
      formData.append("name", editForm.name);
      formData.append("phone", editForm.phone);
      formData.append("city", editForm.city);
      if (selectedAvatarFile) {
        formData.append("profileImage", selectedAvatarFile);
      }

      const res = await API.put("/auth/profile", formData, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data?.success && res.data?.user) {
        setProfileData(res.data.user);
        localStorage.setItem("user", JSON.stringify(res.data.user));
        showToast("Profile information updated successfully!", "success");
      } else {
        const updated = { ...profileData, ...editForm };
        setProfileData(updated);
        localStorage.setItem("user", JSON.stringify(updated));
        showToast("Profile information updated!", "success");
      }
      setEditModalOpen(false);
      setSelectedAvatarFile(null);
      setAvatarPreview("");
    } catch (err) {
      console.error("Profile update error:", err);
      // Fallback local persistence if server is unreachable
      const updated = { ...profileData, ...editForm };
      setProfileData(updated);
      localStorage.setItem("user", JSON.stringify(updated));
      showToast(err.response?.data?.message || "Profile updated locally", "success");
      setEditModalOpen(false);
    } finally {
      setSavingProfile(false);
    }
  };

  if (!profileData) {
    return (
      <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col justify-between font-body">
        <Navbar />
        <div className="text-center py-20 text-xl font-medium text-[#252126]/60">
          Loading User Profile...
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FFF8ED]/30 flex flex-col font-body">
      <Navbar />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10 w-full flex-grow">
        {/* Header Title */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mb-6 sm:mb-8 pb-4 border-b border-[#E8D5B5]/60 gap-3 sm:gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D]">Customer Profile & Dashboard</h1>
            <p className="text-[#252126]/70 text-xs sm:text-sm mt-1">Manage your account information and track booking history.</p>
          </div>

          <button
            onClick={() => setEditModalOpen(true)}
            className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-white font-semibold px-5 py-2.5 rounded-xl text-xs sm:text-sm transition-subtle flex items-center justify-center gap-2 shadow-md cursor-pointer touch-target"
          >
            <FaUserEdit className="text-[#C9A45C]" /> Edit Profile
          </button>
        </div>

        {/* User Info & Stats Overview */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 sm:gap-8 mb-6 sm:mb-10">
          {/* User Information Left Card */}
          <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm border border-[#E8D5B5]/60 flex flex-col justify-between">
            <div className="text-center">
              <div className="relative w-20 h-20 sm:w-28 sm:h-28 mx-auto">
                {profileData.profileImage ? (
                  <img
                    src={profileData.profileImage}
                    alt={profileData.name}
                    className="w-20 h-20 sm:w-28 sm:h-28 rounded-full object-cover shadow-md border-4 border-white"
                  />
                ) : (
                  <div className="w-20 h-20 sm:w-28 sm:h-28 rounded-full bg-gradient-to-br from-[#3B101D] via-[#641B2E] to-[#C9A45C] text-white font-bold font-heading text-2xl sm:text-4xl flex items-center justify-center shadow-md border-4 border-white">
                    {profileData.name ? profileData.name.charAt(0).toUpperCase() : "U"}
                  </div>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#3B101D] mt-3 sm:mt-4 truncate">
                {profileData.name}
              </h2>

              <span className="inline-block mt-1 bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider">
                {profileData.role || "Customer"}
              </span>

              <div className="mt-4 sm:mt-6 space-y-2.5 sm:space-y-3 text-xs sm:text-sm text-[#252126]/80 text-left bg-[#FFF8ED]/40 p-3.5 sm:p-4 rounded-2xl border border-[#E8D5B5]/60">
                <p className="flex items-center gap-2">
                  <FaEnvelope className="text-[#C9A45C] shrink-0" />
                  <span className="truncate">{profileData.email}</span>
                </p>
                <p className="flex items-center gap-2">
                  <FaPhone className="text-[#C9A45C] shrink-0" />
                  <span>{profileData.phone || "No Phone Provided"}</span>
                </p>
                <p className="flex items-center gap-2">
                  <FaMapMarkerAlt className="text-[#641B2E] shrink-0" />
                  <span>{profileData.city || "No Location Specified"}</span>
                </p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="mt-5 sm:mt-6 w-full bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-2 transition-subtle text-xs sm:text-sm cursor-pointer touch-target"
            >
              <FaSignOutAlt /> Logout Account
            </button>
          </div>

          {/* Right Section: Clickable Interactive Statistics Grid */}
          <div className="lg:col-span-2 space-y-4 sm:space-y-6">
            <h2 className="text-lg sm:text-xl font-bold font-heading text-[#3B101D]">Booking Summary Overview</h2>

            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              {/* Clickable Stat Card 1: Total Bookings */}
              <div
                onClick={() => navigate("/my-bookings")}
                className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">Total Bookings</span>
                  <span className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D] mt-0.5 sm:mt-1 block">{stats.total}</span>
                  <span className="text-[11px] sm:text-xs font-semibold text-[#641B2E] mt-1 sm:mt-2 block group-hover:underline">
                    View All →
                  </span>
                </div>
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-[#FFF8ED] text-[#641B2E] border border-[#C9A45C]/30 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-[#641B2E] group-hover:text-white transition-subtle shrink-0">
                  <FaBookmark />
                </div>
              </div>

              {/* Clickable Stat Card 2: Pending Bookings */}
              <div
                onClick={() => navigate("/my-bookings?status=Pending")}
                className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">Pending</span>
                  <span className="text-2xl sm:text-3xl font-bold font-heading text-amber-600 mt-0.5 sm:mt-1 block">{stats.pending}</span>
                  <span className="text-[11px] sm:text-xs font-semibold text-amber-700 mt-1 sm:mt-2 block group-hover:underline">
                    Filter →
                  </span>
                </div>
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-amber-600 group-hover:text-white transition-subtle shrink-0">
                  <FaClock />
                </div>
              </div>

              {/* Clickable Stat Card 3: Accepted Bookings */}
              <div
                onClick={() => navigate("/my-bookings?status=Accepted")}
                className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">Accepted</span>
                  <span className="text-2xl sm:text-3xl font-bold font-heading text-emerald-700 mt-0.5 sm:mt-1 block">{stats.accepted}</span>
                  <span className="text-[11px] sm:text-xs font-semibold text-emerald-700 mt-1 sm:mt-2 block group-hover:underline">
                    Filter →
                  </span>
                </div>
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-emerald-700 group-hover:text-white transition-subtle shrink-0">
                  <FaCheckCircle />
                </div>
              </div>

              {/* Clickable Stat Card 4: Rejected Bookings */}
              <div
                onClick={() => navigate("/my-bookings?status=Rejected")}
                className="bg-white p-3.5 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 hover:shadow-xl hover:border-[#C9A45C] transition-subtle cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="text-[10px] sm:text-xs font-bold text-[#252126]/60 uppercase tracking-wider block">Declined</span>
                  <span className="text-2xl sm:text-3xl font-bold font-heading text-rose-700 mt-0.5 sm:mt-1 block">{stats.rejected}</span>
                  <span className="text-[11px] sm:text-xs font-semibold text-rose-700 mt-1 sm:mt-2 block group-hover:underline">
                    Filter →
                  </span>
                </div>
                <div className="w-10 h-10 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-rose-50 text-rose-700 border border-rose-200 flex items-center justify-center text-lg sm:text-2xl group-hover:bg-rose-700 group-hover:text-white transition-subtle shrink-0">
                  <FaTimesCircle />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Booking History Table */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-sm border border-[#E8D5B5]/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-4 sm:mb-6 gap-2">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#3B101D]">Recent Booking History</h2>
              <p className="text-[#252126]/70 text-xs mt-0.5">Quick snapshot of your latest event bookings</p>
            </div>
            <Link
              to="/my-bookings"
              className="text-[#641B2E] hover:text-[#3B101D] text-xs sm:text-sm font-bold hover:underline self-start sm:self-auto"
            >
              Full Booking Page →
            </Link>
          </div>

          {loading ? (
            <div className="py-8 text-center text-[#252126]/50 text-xs sm:text-sm">Loading history...</div>
          ) : bookings.length === 0 ? (
            <div className="py-8 text-center text-[#252126]/60 text-xs sm:text-sm">No booking history available.</div>
          ) : (
            <>
              {/* Mobile Card View (block md:hidden) */}
              <div className="block md:hidden space-y-3">
                {bookings.slice(0, 5).map((b) => (
                  <div key={b._id} className="p-3.5 bg-[#FFF8ED]/30 rounded-xl border border-[#E8D5B5]/60 flex flex-col gap-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h4 className="font-semibold text-sm text-[#252126] truncate">{b.service?.title || "Service"}</h4>
                        <p className="text-xs text-gray-500">{b.vendor?.name || "Vendor"}</p>
                      </div>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        b.status === "Accepted"
                          ? "bg-emerald-100 text-emerald-800"
                          : b.status === "Pending"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-rose-100 text-rose-800"
                      }`}>
                        {b.status}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-1 border-t border-[#E8D5B5]/40 text-gray-600">
                      <span>Event: {new Date(b.eventDate).toLocaleDateString()}</span>
                      <span className="font-bold text-[#641B2E]">₹{Number(b.service?.price || 0).toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop/Tablet Table (hidden md:block) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#FFF8ED]/60 border-b border-[#E8D5B5]/60 text-xs font-bold text-[#3B101D] uppercase tracking-wider">
                      <th className="p-3">Service</th>
                      <th className="p-3">Vendor</th>
                      <th className="p-3">Event Date</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3 text-right">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E8D5B5]/40 text-sm">
                    {bookings.slice(0, 5).map((b) => (
                      <tr key={b._id} className="hover:bg-[#FFF8ED]/30 transition-subtle">
                        <td className="p-3 font-semibold text-[#252126]">{b.service?.title || "Service"}</td>
                        <td className="p-3 text-[#252126]/70">{b.vendor?.name || "Vendor"}</td>
                        <td className="p-3 text-[#252126]/70 text-xs">{new Date(b.eventDate).toLocaleDateString()}</td>
                        <td className="p-3 font-bold text-[#641B2E]">₹{Number(b.service?.price || 0).toLocaleString("en-IN")}</td>
                        <td className="p-3 text-right">
                          <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                            b.status === "Accepted"
                              ? "bg-emerald-100 text-emerald-800"
                              : b.status === "Pending"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}>
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {editModalOpen && (
        <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-5 sm:p-8 shadow-2xl relative border border-[#E8D5B5]/60 max-h-[90vh] overflow-y-auto my-auto">
            <button
              onClick={() => setEditModalOpen(false)}
              className="absolute top-4 right-4 sm:top-6 sm:right-6 text-gray-400 hover:text-gray-600 p-2 rounded-full hover:bg-gray-100 transition-subtle cursor-pointer min-h-[36px] min-w-[36px] flex items-center justify-center"
              aria-label="Close edit profile modal"
            >
              <FaTimes className="text-lg" />
            </button>

            <h3 className="text-xl font-bold font-heading text-[#3B101D] mb-1 pr-10">Edit Account Profile</h3>
            <p className="text-xs text-[#252126]/70 mb-6">Update your contact information.</p>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              {/* Profile Image Upload */}
              <div className="flex flex-col items-center mb-4">
                <div className="relative w-20 h-20 rounded-full border-2 border-[#C9A45C] overflow-hidden bg-[#FFF8ED] flex items-center justify-center">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover" />
                  ) : profileData.profileImage ? (
                    <img src={profileData.profileImage} alt="Current" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-[#641B2E]">
                      {editForm.name ? editForm.name.charAt(0).toUpperCase() : "U"}
                    </span>
                  )}
                </div>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleAvatarChange}
                  accept="image/*"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-2 text-xs font-semibold text-[#641B2E] hover:text-[#3B101D] flex items-center gap-1 cursor-pointer"
                >
                  <FaCamera className="text-[#C9A45C]" /> Change Avatar
                </button>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Full Name
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  required
                  className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="+91 9876543210"
                  className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  City Location
                </label>
                <input
                  type="text"
                  value={editForm.city}
                  onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                  placeholder="e.g. Mumbai"
                  className="w-full px-4 py-3 border border-[#E8D5B5] rounded-xl text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>

              <div className="pt-4 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setEditModalOpen(false)}
                  className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-[#E8D5B5] text-[#252126]/70 hover:bg-[#FFF8ED] text-sm font-semibold transition-subtle cursor-pointer min-h-[44px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="w-full sm:w-auto justify-center px-6 py-2.5 rounded-xl bg-[#641B2E] hover:bg-[#3B101D] text-white text-sm font-bold flex items-center gap-2 transition-subtle shadow-md disabled:opacity-50 cursor-pointer min-h-[44px]"
                >
                  <FaSave className="text-[#C9A45C]" /> {savingProfile ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
};

export default Profile;
