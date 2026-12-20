import React, { useState, useEffect } from "react";
import API from "../../services/api";
import VendorLayout from "../../components/Vendor/VendorLayout";
import LocationSelector from "../../components/LocationSelector";
import { useVendorAuth } from "../../context/VendorAuthContext";
import { useToast } from "../../context/ToastContext";
import {
  FaUser,
  FaStore,
  FaPhone,
  FaWhatsapp,
  FaMapMarkerAlt,
  FaShieldAlt,
  FaFileUpload,
  FaCheckCircle,
  FaTimesCircle,
  FaExclamationTriangle,
  FaSave,
  FaCamera,
  FaLock,
  FaBuilding,
  FaIdCard,
  FaFilePdf,
} from "react-icons/fa";

const CATEGORY_OPTIONS = [
  "Banquet Hall",
  "Catering",
  "Photography",
  "Flower & Decor",
  "DJ & Sound",
  "Tent & Setup",
  "Decoration",
  "Makeup & Hair",
  "Bridal Wear",
  "Mehendi Artist",
  "Wedding Planner",
  "Other Services",
];

const EditVendorProfile = () => {
  const { vendor, loginVendor } = useVendorAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [vendorProfile, setVendorProfile] = useState(null);
  const [completion, setCompletion] = useState({ percentage: 0, checklist: [] });

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    businessName: "",
    category: "Decoration",
    phone: "",
    whatsappNumber: "",
    businessDescription: "",
    experienceYears: "0",
    establishmentYear: "",
    employeeCount: "",
    address: "",
    pincode: "",
    mapUrl: "",
    stateName: "",
    districtName: "",
    cityName: "",
    gstNumber: "",
    businessRegistrationNumber: "",
    aadhaarNumber: "",
    panNumber: "",
  });

  // Image & Document Upload File States
  const [profileImageFile, setProfileImageFile] = useState(null);
  const [coverImageFile, setCoverImageFile] = useState(null);
  const [aadhaarDocFile, setAadhaarDocFile] = useState(null);
  const [panDocFile, setPanDocFile] = useState(null);
  const [gstDocFile, setGstDocFile] = useState(null);
  const [businessProofDocFile, setBusinessProofDocFile] = useState(null);

  // Previews
  const [profilePreview, setProfilePreview] = useState("");
  const [coverPreview, setCoverPreview] = useState("");

  const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

  useEffect(() => {
    fetchProfile();
  }, [token]);

  const fetchProfile = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const res = await API.get("/vendor/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        const v = res.data.vendor;
        setVendorProfile(v);
        setCompletion(res.data.completion || { percentage: 0, checklist: [] });

        setFormData({
          name: v.name || "",
          businessName: v.businessName || "",
          category: v.category || "Decoration",
          phone: v.phone || "",
          whatsappNumber: v.whatsappNumber || "",
          businessDescription: v.businessDescription || "",
          experienceYears: v.experienceYears !== undefined ? String(v.experienceYears) : "0",
          establishmentYear: v.establishmentYear ? String(v.establishmentYear) : "",
          employeeCount: v.employeeCount || "",
          address: v.location?.address || v.address || "",
          pincode: v.location?.pincode || "",
          mapUrl: v.location?.mapUrl || "",
          stateName: v.location?.state?.name || "",
          districtName: v.location?.district?.name || "",
          village: v.location?.village || v.location?.city?.name || v.city || "",
          cityName: v.location?.village || v.location?.city?.name || v.city || "",
          gstNumber: v.gstNumber || "",
          businessRegistrationNumber: v.businessRegistrationNumber || "",
          aadhaarNumber: v.aadhaarNumber || "",
          panNumber: v.panNumber || "",
        });

        setProfilePreview(v.profileImage || "");
        setCoverPreview(v.coverImage || "");
      }
    } catch (error) {
      console.error("Fetch vendor profile error:", error);
      showToast("Failed to load vendor profile", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleTextChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleLocationChange = (loc) => {
    setFormData((prev) => ({ ...prev, ...loc }));
  };

  const handleFileChange = (e, setter, previewSetter = null) => {
    const file = e.target.files[0];
    if (file) {
      setter(file);
      if (previewSetter) {
        previewSetter(URL.createObjectURL(file));
      }
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) return;

    try {
      setSubmitting(true);
      const data = new FormData();

      // Append text fields
      Object.keys(formData).forEach((key) => {
        data.append(key, formData[key]);
      });

      // Append files if selected
      if (profileImageFile) data.append("profileImage", profileImageFile);
      if (coverImageFile) data.append("coverImage", coverImageFile);
      if (aadhaarDocFile) data.append("aadhaarDoc", aadhaarDocFile);
      if (panDocFile) data.append("panDoc", panDocFile);
      if (gstDocFile) data.append("gstDoc", gstDocFile);
      if (businessProofDocFile) data.append("businessProofDoc", businessProofDocFile);

      const res = await API.put("/vendor/profile", data, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data.success) {
        showToast("Vendor profile & verification details updated successfully!", "success");
        setVendorProfile(res.data.vendor);
        setCompletion(res.data.completion);

        // Update local context
        if (loginVendor) {
          loginVendor(res.data.vendor, token);
        }
      }
    } catch (error) {
      console.error("Update profile error:", error);
      showToast(error.response?.data?.message || "Failed to update profile", "error");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <VendorLayout>
        <div className="py-20 text-center text-gray-400">Loading vendor profile editor...</div>
      </VendorLayout>
    );
  }

  return (
    <VendorLayout>
      {/* Header Title Banner */}
      <div className="bg-gradient-to-r from-[#641B2E] via-[#4A1220] to-[#2A0812] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 mb-6 sm:mb-8 shadow-xl relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5 sm:gap-6 border border-[#C9A45C]/30">
        <div>
          <span className="bg-[#C9A45C]/20 border border-[#C9A45C]/40 text-[#C9A45C] px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider inline-block">
            Vendor Management Portal
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold font-heading tracking-tight mt-2.5">Edit Vendor Profile & Credentials</h1>
          <p className="text-[#FFF8ED]/80 text-xs sm:text-sm mt-1.5 max-w-xl">
            Update your business details, hierarchical location, and upload verification documents to earn the Verified Vendor badge.
          </p>
        </div>

        {/* Completion Widget Badge + Public Profile Preview */}
        <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-3 shrink-0 w-full md:w-auto">
          <div className="bg-black/25 backdrop-blur-md p-4 rounded-2xl border border-[#C9A45C]/30 text-center w-full sm:w-auto">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#C9A45C] block">Profile Completion</span>
            <span className="text-2xl sm:text-3xl font-black text-white">{completion.percentage}%</span>
            <div className="w-full sm:w-36 h-2 bg-white/20 rounded-full mt-2 mx-auto overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${
                  completion.percentage >= 80 ? "bg-emerald-400" : completion.percentage >= 50 ? "bg-amber-400" : "bg-rose-400"
                }`}
                style={{ width: `${completion.percentage}%` }}
              />
            </div>
          </div>

          {vendorProfile?._id && (
            <a
              href={`/vendor/${vendorProfile._id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-center bg-[#C9A45C] hover:bg-[#b88e44] text-[#3B101D] font-bold px-4 py-2 rounded-xl text-xs transition shadow-xs"
            >
              View Public Profile →
            </a>
          )}
        </div>
      </div>

      {/* Main Form */}
      <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8 mb-12 font-body">
        {/* Card 1: Banner & Profile Photo Uploads */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm border border-[#E8D5B5]/60">
          <h2 className="text-base sm:text-lg font-bold font-heading text-[#3B101D] mb-5 sm:mb-6 flex items-center gap-2 border-b border-[#E8D5B5]/60 pb-3">
            <FaCamera className="text-[#C9A45C]" /> Cover & Profile Photo
          </h2>

          <div className="space-y-5 sm:space-y-6">
            {/* Cover Image Upload */}
            <div>
              <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-2">
                Business Cover Image (Banner)
              </label>
              <div className="relative h-40 sm:h-48 rounded-2xl bg-[#FFF8ED]/30 border-2 border-dashed border-[#E8D5B5] overflow-hidden flex items-center justify-center group hover:border-[#C9A45C] transition-subtle">
                {coverPreview ? (
                  <img src={coverPreview} alt="Cover preview" className="w-full h-full object-cover" />
                ) : (
                  <div className="text-center text-[#252126]/60 p-4">
                    <FaFileUpload className="text-3xl mx-auto mb-2 text-[#C9A45C]" />
                    <p className="text-xs font-semibold">Click to upload cover banner image</p>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, setCoverImageFile, setCoverPreview)}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
              </div>
            </div>

            {/* Profile Avatar Upload */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#FFF8ED] border-2 border-dashed border-[#C9A45C]/50 overflow-hidden flex items-center justify-center shrink-0">
                {profilePreview ? (
                  <img src={profilePreview} alt="Profile preview" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-bold font-heading text-[#641B2E]">
                    {formData.businessName ? formData.businessName.charAt(0) : "V"}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Vendor Profile Avatar / Business Logo
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileChange(e, setProfileImageFile, setProfilePreview)}
                  className="text-xs text-gray-500 w-full file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#FFF8ED] file:text-[#641B2E] hover:file:bg-[#E8D5B5]/40 cursor-pointer"
                />
                <p className="text-[11px] text-[#252126]/60 mt-1">PNG, JPG or WEBP (Max 5MB)</p>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2: Personal & Business Information */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm border border-[#E8D5B5]/60">
          <h2 className="text-base sm:text-lg font-bold font-heading text-[#3B101D] mb-5 sm:mb-6 flex items-center gap-2 border-b border-[#E8D5B5]/60 pb-3">
            <FaStore className="text-[#C9A45C]" /> Personal & Business Details
          </h2>

          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Owner / Contact Person Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleTextChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Business Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  name="businessName"
                  value={formData.businessName}
                  onChange={handleTextChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Primary Category
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleTextChange}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                >
                  {CATEGORY_OPTIONS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Phone Number <span className="text-rose-500">*</span>
                </label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleTextChange}
                  required
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  WhatsApp Contact Number
                </label>
                <input
                  type="tel"
                  name="whatsappNumber"
                  value={formData.whatsappNumber}
                  onChange={handleTextChange}
                  placeholder="+91 9876543210"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Years of Experience
                </label>
                <input
                  type="number"
                  name="experienceYears"
                  value={formData.experienceYears}
                  onChange={handleTextChange}
                  min="0"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Establishment Year
                </label>
                <input
                  type="number"
                  name="establishmentYear"
                  value={formData.establishmentYear}
                  onChange={handleTextChange}
                  placeholder="e.g. 2018"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                  Number of Employees
                </label>
                <input
                  type="text"
                  name="employeeCount"
                  value={formData.employeeCount}
                  onChange={handleTextChange}
                  placeholder="e.g. 10-25"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
                Business Description & Overview
              </label>
              <textarea
                name="businessDescription"
                value={formData.businessDescription}
                onChange={handleTextChange}
                rows="4"
                placeholder="Describe your services, decor styles, equipment details, or package inclusions..."
                className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
              />
            </div>
          </div>
        </div>

        {/* Card 3: Hierarchical Business Location */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm border border-[#E8D5B5]/60">
          <h2 className="text-base sm:text-lg font-bold font-heading text-[#3B101D] mb-5 sm:mb-6 flex items-center gap-2 border-b border-[#E8D5B5]/60 pb-3">
            <FaMapMarkerAlt className="text-[#C9A45C]" /> Business Location (Hierarchical)
          </h2>

          <LocationSelector
            selectedState={formData.stateName}
            selectedDistrict={formData.districtName}
            selectedVillage={formData.village || formData.cityName}
            pincode={formData.pincode}
            address={formData.address}
            onChange={handleLocationChange}
            layout="grid"
            theme="maroon"
          />

          <div className="mt-4">
            <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1.5">
              Google Maps Location Link (Optional)
            </label>
            <input
              type="url"
              name="mapUrl"
              value={formData.mapUrl}
              onChange={handleTextChange}
              placeholder="https://maps.google.com/..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
            />
          </div>
        </div>

        {/* Card 4: Verification Information & Private Document Uploads */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 shadow-sm border border-[#E8D5B5]/60">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-gray-100 pb-3 mb-6 gap-2">
            <h2 className="text-base sm:text-lg font-bold font-heading text-[#3B101D] flex items-center gap-2">
              <FaShieldAlt className="text-[#C9A45C]" /> Verification & Private Document Uploads
            </h2>
            <span className="text-xs bg-[#FFF8ED] text-[#641B2E] font-bold px-3 py-1 rounded-full border border-[#C9A45C]/40 self-start sm:self-auto">
              🔒 Strictly Confidential
            </span>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 mb-6 text-xs text-amber-800 flex items-start gap-3">
            <FaExclamationTriangle className="text-lg shrink-0 mt-0.5" />
            <div>
              <strong>Privacy Assurance:</strong> Your sensitive document files (Aadhaar, PAN, GST) and numbers are stored securely and <strong>NEVER displayed publicly</strong> on your vendor profile. Customers will only see a public <strong>✓ Verified</strong> badge once approved by Admin.
            </div>
          </div>

          {/* Current Status Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8">
            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-gray-400 block">Overall Account Status</span>
                <span
                  className={`text-sm font-black ${
                    vendorProfile?.verificationStatus === "Verified"
                      ? "text-emerald-600"
                      : vendorProfile?.verificationStatus === "Rejected"
                      ? "text-rose-600"
                      : "text-amber-600"
                  }`}
                >
                  {vendorProfile?.verificationStatus || "Pending"}
                </span>
              </div>
              {vendorProfile?.verificationStatus === "Verified" ? (
                <FaCheckCircle className="text-2xl text-emerald-500" />
              ) : (
                <FaExclamationTriangle className="text-2xl text-amber-500" />
              )}
            </div>

            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-gray-400 block">Aadhaar Status</span>
                <span className="text-sm font-black text-gray-700">
                  {vendorProfile?.aadhaarStatus || "Not Verified"}
                </span>
              </div>
              <FaIdCard className="text-2xl text-blue-500" />
            </div>

            <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-gray-400 block">PAN Status</span>
                <span className="text-sm font-black text-gray-700">
                  {vendorProfile?.panStatus || "Not Verified"}
                </span>
              </div>
              <FaFilePdf className="text-2xl text-purple-500" />
            </div>
          </div>

          {/* Document Forms */}
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {/* Aadhaar Upload */}
              <div className="p-4 sm:p-5 border border-gray-200 rounded-2xl space-y-3">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  1. Aadhaar Card Verification
                </label>
                <input
                  type="text"
                  name="aadhaarNumber"
                  value={formData.aadhaarNumber}
                  onChange={handleTextChange}
                  placeholder="Aadhaar Number (Securely Saved)"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
                <div>
                  <span className="text-[11px] text-gray-400 block mb-1">Aadhaar Document Copy</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e, setAadhaarDocFile)}
                    className="text-xs text-gray-500 w-full file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-gray-100 file:text-gray-700 cursor-pointer"
                  />
                  {vendorProfile?.aadhaarDoc && (
                    <span className="text-[11px] text-emerald-600 font-bold block mt-1">✓ Document Uploaded</span>
                  )}
                </div>
              </div>

              {/* PAN Upload */}
              <div className="p-4 sm:p-5 border border-gray-200 rounded-2xl space-y-3">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  2. PAN Card Verification
                </label>
                <input
                  type="text"
                  name="panNumber"
                  value={formData.panNumber}
                  onChange={handleTextChange}
                  placeholder="PAN Card Number (Securely Saved)"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
                <div>
                  <span className="text-[11px] text-gray-400 block mb-1">PAN Document Copy</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e, setPanDocFile)}
                    className="text-xs text-gray-500 w-full file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-gray-100 file:text-gray-700 cursor-pointer"
                  />
                  {vendorProfile?.panDoc && (
                    <span className="text-[11px] text-emerald-600 font-bold block mt-1">✓ Document Uploaded</span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
              {/* GST Upload */}
              <div className="p-4 sm:p-5 border border-gray-200 rounded-2xl space-y-3">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  3. GST Number & Certificate (Optional)
                </label>
                <input
                  type="text"
                  name="gstNumber"
                  value={formData.gstNumber}
                  onChange={handleTextChange}
                  placeholder="GSTIN (Optional)"
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
                <div>
                  <span className="text-[11px] text-gray-400 block mb-1">GST Certificate File</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e, setGstDocFile)}
                    className="text-xs text-gray-500 w-full file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-gray-100 file:text-gray-700 cursor-pointer"
                  />
                  {vendorProfile?.gstDoc && (
                    <span className="text-[11px] text-emerald-600 font-bold block mt-1">✓ Certificate Uploaded</span>
                  )}
                </div>
              </div>

              {/* Business Registration / Proof */}
              <div className="p-4 sm:p-5 border border-gray-200 rounded-2xl space-y-3">
                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                  4. Business Registration Proof (Optional)
                </label>
                <input
                  type="text"
                  name="businessRegistrationNumber"
                  value={formData.businessRegistrationNumber}
                  onChange={handleTextChange}
                  placeholder="Reg No. or License No."
                  className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
                <div>
                  <span className="text-[11px] text-gray-400 block mb-1">Business License / Utility Bill Copy</span>
                  <input
                    type="file"
                    accept="image/*,application/pdf"
                    onChange={(e) => handleFileChange(e, setBusinessProofDocFile)}
                    className="text-xs text-gray-500 w-full file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-gray-100 file:text-gray-700 cursor-pointer"
                  />
                  {(vendorProfile?.businessProofDoc || vendorProfile?.verificationDocument) && (
                    <span className="text-[11px] text-emerald-600 font-bold block mt-1">✓ Business Proof Uploaded</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Submit Action Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-4 bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60">
          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-8 py-3.5 sm:py-4 rounded-xl sm:rounded-2xl text-sm sm:text-base transition-subtle shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer min-h-[44px]"
          >
            <FaSave className="text-[#C9A45C]" /> {submitting ? "Saving Changes..." : "Save Profile & Verification Docs"}
          </button>
        </div>
      </form>
    </VendorLayout>
  );
};

export default EditVendorProfile;
