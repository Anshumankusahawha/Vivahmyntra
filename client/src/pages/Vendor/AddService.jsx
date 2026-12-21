import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import API from "../../services/api";
import VendorLayout from "../../components/Vendor/VendorLayout";
import LocationSelector from "../../components/LocationSelector";
import { useToast } from "../../context/ToastContext";
import {
  FaPlusCircle,
  FaUpload,
  FaImage,
  FaMapMarkerAlt,
  FaTag,
  FaList,
  FaPlus,
  FaTrash,
  FaEdit,
  FaCheck,
  FaTimes,
  FaLayerGroup,
} from "react-icons/fa";

const AddService = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [formData, setFormData] = useState({
    title: "",
    category: "",
    price: "",
    advanceAmount: "",
    stateName: "",
    districtName: "",
    village: "",
    city: "",
    address: "",
    pincode: "",
    description: "",
    imageUrl: "",
  });

  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);

  // Dynamic Options State
  const [options, setOptions] = useState([]);
  const [showOptionForm, setShowOptionForm] = useState(false);
  const [editingOptionIdx, setEditingOptionIdx] = useState(null);
  const [optionForm, setOptionForm] = useState({
    name: "",
    price: "",
    description: "",
    imageUrl: "",
    file: null,
    previewUrl: "",
    isAvailable: true,
  });

  useEffect(() => {
    fetchCategories();
    fetchVendorDefaultLocation();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await API.get("/categories");
      if (res.data.success) {
        setCategories(res.data.categories || []);
      }
    } catch (err) {
      console.error("Error fetching categories:", err);
    }
  };

  const fetchVendorDefaultLocation = async () => {
    const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await API.get("/vendor/profile", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success && res.data.vendor) {
        const v = res.data.vendor;
        const locState = v.location?.state?.name || "";
        const locDistrict = v.location?.district?.name || "";
        const locVillage = v.location?.village || v.location?.city?.name || v.city || "";
        const locAddress = v.location?.address || v.address || "";
        const locPincode = v.location?.pincode || "";

        setFormData((prev) => ({
          ...prev,
          stateName: prev.stateName || locState,
          districtName: prev.districtName || locDistrict,
          village: prev.village || locVillage,
          city: prev.city || locVillage,
          address: prev.address || locAddress,
          pincode: prev.pincode || locPincode,
        }));
      }
    } catch (e) {
      console.error("Fetch vendor default location error:", e);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleLocationChange = (loc) => {
    setFormData((prev) => ({
      ...prev,
      ...loc,
      city: loc.village || loc.cityName || prev.city || prev.village,
    }));
  };

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImage(file);
    setPreview(URL.createObjectURL(file));
  };

  // Option Form Handlers
  const handleOptionChange = (e) => {
    const { name, value, type, checked } = e.target;
    setOptionForm({
      ...optionForm,
      [name]: type === "checkbox" ? checked : value,
    });
  };

  const handleOptionFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setOptionForm({
      ...optionForm,
      file,
      previewUrl: URL.createObjectURL(file),
    });
  };

  const handleSaveOption = () => {
    if (!optionForm.name.trim()) {
      showToast("Option name is required", "error");
      return;
    }
    if (optionForm.price === "" || Number(optionForm.price) < 0) {
      showToast("Option price cannot be negative", "error");
      return;
    }

    const optData = {
      name: optionForm.name.trim(),
      price: Number(optionForm.price),
      description: optionForm.description.trim(),
      image: optionForm.file ? "" : optionForm.imageUrl.trim(),
      file: optionForm.file,
      previewUrl: optionForm.previewUrl || optionForm.imageUrl,
      isAvailable: optionForm.isAvailable,
    };

    if (editingOptionIdx !== null) {
      const updated = [...options];
      updated[editingOptionIdx] = optData;
      setOptions(updated);
      showToast("Option updated", "success");
    } else {
      setOptions([...options, optData]);
      showToast("Option added", "success");
    }

    // Reset option form
    setOptionForm({
      name: "",
      price: "",
      description: "",
      imageUrl: "",
      file: null,
      previewUrl: "",
      isAvailable: true,
    });
    setEditingOptionIdx(null);
    setShowOptionForm(false);
  };

  const handleEditOption = (idx) => {
    const opt = options[idx];
    setOptionForm({
      name: opt.name,
      price: opt.price,
      description: opt.description || "",
      imageUrl: opt.image || "",
      file: opt.file || null,
      previewUrl: opt.previewUrl || opt.image || "",
      isAvailable: opt.isAvailable !== false,
    });
    setEditingOptionIdx(idx);
    setShowOptionForm(true);
  };

  const handleDeleteOption = (idx) => {
    setOptions(options.filter((_, i) => i !== idx));
    showToast("Option removed", "info");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const { title, category, price, stateName, districtName, village, city, address, pincode } = formData;
    const effectiveVillage = (village || city || "").trim();

    if (!title || !category || !price) {
      showToast("Please fill in all basic service details (Title, Category, Price)", "error");
      return;
    }

    if (!stateName || !stateName.trim()) {
      showToast("Please select State for the service location", "warning");
      return;
    }

    if (!districtName || !districtName.trim()) {
      showToast("Please select District for the service location", "warning");
      return;
    }

    if (!effectiveVillage) {
      showToast("Please enter Village / Locality for the service location", "warning");
      return;
    }

    if (!address || !address.trim()) {
      showToast("Please enter Full Address for the service location", "warning");
      return;
    }

    if (!pincode || !/^\d{6}$/.test(String(pincode).trim())) {
      showToast("Pincode must be exactly 6 digits", "error");
      return;
    }

    try {
      setLoading(true);

      const data = new FormData();
      data.append("title", title);
      data.append("category", category);
      data.append("price", price);
      data.append("stateName", stateName);
      data.append("districtName", districtName);
      data.append("village", effectiveVillage);
      data.append("city", effectiveVillage);
      data.append("address", address);
      data.append("pincode", String(pincode).trim());
      data.append("description", formData.description);

      if (formData.advanceAmount) {
        data.append("advanceAmount", formData.advanceAmount);
      }

      if (formData.imageUrl) {
        data.append("imageUrl", formData.imageUrl);
      }

      if (image) {
        data.append("image", image);
      }

      // Serialize Options array & append option image files
      const cleanOptions = options.map((opt) => ({
        name: opt.name,
        price: Number(opt.price),
        description: opt.description || "",
        image: opt.file ? "" : opt.image || "",
        isAvailable: opt.isAvailable !== false,
      }));
      data.append("options", JSON.stringify(cleanOptions));

      options.forEach((opt, idx) => {
        if (opt.file) {
          data.append(`option_image_${idx}`, opt.file);
        }
      });

      const token = localStorage.getItem("vendorToken") || localStorage.getItem("token");

      const res = await API.post(
        "/services/add",
        data,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "multipart/form-data",
          },
        }
      );

      if (res.data.success) {
        showToast(res.data.message || "Service published successfully!", "success");
        navigate("/vendor/services");
      }
    } catch (error) {
      console.error("Add service error:", error);
      showToast(error.response?.data?.message || "Failed to publish service", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <VendorLayout>
      <div className="max-w-4xl mx-auto font-body">
        <div className="flex items-center justify-between mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-heading text-[#3B101D] flex items-center gap-2">
              <FaPlusCircle className="text-[#641B2E]" /> Add New Wedding Service
            </h1>
            <p className="text-[#252126]/70 text-xs sm:text-sm mt-1">
              Publish a new wedding service package with dynamic add-on options and clear location details.
            </p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-[#E8D5B5]/60 p-4 sm:p-8 space-y-6 sm:space-y-8"
        >
          {/* Section 1: Basic Details */}
          <div>
            <h2 className="text-lg font-bold font-heading text-[#3B101D] mb-4 pb-2 border-b border-[#E8D5B5]/60 flex items-center gap-2">
              <FaList className="text-[#C9A45C]" /> Basic Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Service Title *
                </label>
                <input
                  type="text"
                  name="title"
                  value={formData.title}
                  onChange={handleChange}
                  placeholder="e.g. Royal DJ Sound / Bridal HD Makeup"
                  className="w-full border border-[#E8D5B5] rounded-xl p-3 text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Category *
                </label>
                <select
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="w-full border border-[#E8D5B5] rounded-xl p-3 text-sm text-[#252126] focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] bg-white"
                  required
                >
                  <option value="">Select Category</option>
                  {categories.map((cat) => (
                    <option key={cat._id} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Base Service Price (₹) *
                </label>
                <input
                  type="number"
                  name="price"
                  value={formData.price}
                  onChange={handleChange}
                  placeholder="e.g. 15000"
                  className="w-full border border-[#E8D5B5] rounded-xl p-3 text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Advance Booking Deposit (₹)
                </label>
                <input
                  type="number"
                  name="advanceAmount"
                  value={formData.advanceAmount}
                  onChange={handleChange}
                  placeholder="Default ₹500 (e.g. 1000)"
                  className="w-full border border-[#E8D5B5] rounded-xl p-3 text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                />
              </div>
            </div>
          </div>

          {/* Section 2: Service Location */}
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 pb-2 border-b border-[#E8D5B5]/60">
              <h2 className="text-lg font-bold font-heading text-[#3B101D] flex items-center gap-2">
                <FaMapMarkerAlt className="text-[#C9A45C] shrink-0" /> Service Location
              </h2>
              <span className="text-[10.5px] sm:text-[11px] font-bold text-[#641B2E] bg-[#FFF8ED] border border-[#C9A45C]/40 px-2.5 py-1 rounded-full self-start sm:self-auto">
                State → District → Locality → Address → Pincode
              </span>
            </div>
            <p className="text-xs text-[#252126]/60 mb-5">
              Location fields are pre-filled from your profile. You can edit them if this service operates at a different location.
            </p>

            <LocationSelector
              selectedState={formData.stateName}
              selectedDistrict={formData.districtName}
              selectedVillage={formData.village || formData.city}
              pincode={formData.pincode}
              address={formData.address}
              onChange={handleLocationChange}
              showAddressField={true}
              showPincodeField={true}
              theme="maroon"
            />
          </div>

          {/* Section 3: Description */}
          <div>
            <h2 className="text-lg font-bold font-heading text-[#3B101D] mb-4 pb-2 border-b border-[#E8D5B5]/60 flex items-center gap-2">
              Description & Inclusions
            </h2>

            <textarea
              rows="4"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Describe your service, package inclusions, terms, and highlights..."
              className="w-full border border-[#E8D5B5] rounded-xl p-3 text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
            ></textarea>
          </div>

          {/* Section 4: Main Cover Image Upload */}
          <div>
            <h2 className="text-lg font-bold font-heading text-[#3B101D] mb-4 pb-2 border-b border-[#E8D5B5]/60 flex items-center gap-2">
              <FaImage className="text-[#C9A45C]" /> Service Cover Image
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-center">
              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Upload Cover Image File
                </label>
                <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-[#E8D5B5] rounded-2xl cursor-pointer bg-[#FFF8ED]/30 hover:bg-[#FFF8ED] hover:border-[#C9A45C] transition-subtle">
                  <FaUpload className="text-2xl text-[#C9A45C] mb-2" />
                  <span className="text-xs font-bold text-[#3B101D]">Click to choose image file</span>
                  <span className="text-[10px] text-[#252126]/60 mt-1">PNG, JPG, WEBP up to 5MB</span>
                  <input type="file" accept="image/*" onChange={handleImage} className="hidden" />
                </label>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#3B101D] uppercase tracking-wider mb-1.5">
                  Or Paste Direct Image URL
                </label>
                <input
                  type="url"
                  name="imageUrl"
                  value={formData.imageUrl}
                  onChange={handleChange}
                  placeholder="https://example.com/image.jpg"
                  className="w-full border border-[#E8D5B5] rounded-xl p-3 text-sm text-[#252126] bg-white focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E] mb-3"
                />

                {preview && (
                  <div className="relative w-full h-24 rounded-xl overflow-hidden border border-[#E8D5B5] shadow-inner">
                    <img src={preview} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 5: Add-on Options Section */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-[#E8D5B5]/60">
              <h2 className="text-base sm:text-lg font-bold font-heading text-[#3B101D] flex items-center gap-2">
                <FaLayerGroup className="text-[#C9A45C] shrink-0" /> Dynamic Add-on Options ({options.length})
              </h2>

              {!showOptionForm && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingOptionIdx(null);
                    setOptionForm({
                      name: "",
                      price: "",
                      description: "",
                      imageUrl: "",
                      file: null,
                      previewUrl: "",
                      isAvailable: true,
                    });
                    setShowOptionForm(true);
                  }}
                  className="bg-[#FFF8ED] hover:bg-[#E8D5B5]/40 text-[#641B2E] font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-subtle border border-[#C9A45C]/50 cursor-pointer"
                >
                  <FaPlus className="text-[#C9A45C]" /> Add Option
                </button>
              )}
            </div>

            {/* Option Form Inline Modal */}
            {showOptionForm && (
              <div className="bg-[#FFF8ED]/50 border border-[#E8D5B5] p-5 rounded-2xl mb-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#E8D5B5] pb-2">
                  <h3 className="font-bold font-heading text-sm text-[#3B101D]">
                    {editingOptionIdx !== null ? "Edit Add-on Option" : "New Add-on Option"}
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowOptionForm(false)}
                    className="text-gray-400 hover:text-gray-600 cursor-pointer"
                  >
                    <FaTimes />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-[#3B101D] mb-1">Option Name *</label>
                    <input
                      type="text"
                      name="name"
                      value={optionForm.name}
                      onChange={handleOptionChange}
                      placeholder="e.g. Drone Photography Addon"
                      className="w-full border border-[#E8D5B5] rounded-xl p-2.5 text-xs bg-white text-[#252126] focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-[#3B101D] mb-1">Additional Price (₹) *</label>
                    <input
                      type="number"
                      name="price"
                      value={optionForm.price}
                      onChange={handleOptionChange}
                      placeholder="e.g. 5000"
                      min="0"
                      className="w-full border border-[#E8D5B5] rounded-xl p-2.5 text-xs bg-white text-[#252126] focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#3B101D] mb-1">Option Description</label>
                  <input
                    type="text"
                    name="description"
                    value={optionForm.description}
                    onChange={handleOptionChange}
                    placeholder="Brief description of what this option includes..."
                    className="w-full border border-[#E8D5B5] rounded-xl p-2.5 text-xs bg-white text-[#252126] focus:outline-none focus:border-[#641B2E] focus:ring-1 focus:ring-[#641B2E]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                  <div>
                    <label className="block text-xs font-bold text-[#3B101D] mb-1">Option Image (Optional)</label>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleOptionFile}
                      className="w-full max-w-full text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-[#FFF8ED] file:text-[#641B2E] hover:file:bg-[#E8D5B5]/40 cursor-pointer"
                    />
                  </div>

                  <div className="flex items-center gap-2 pt-3 sm:pt-0">
                    <input
                      type="checkbox"
                      id="optAvailable"
                      name="isAvailable"
                      checked={optionForm.isAvailable}
                      onChange={handleOptionChange}
                      className="w-4 h-4 text-[#641B2E] rounded focus:ring-[#641B2E] accent-[#641B2E]"
                    />
                    <label htmlFor="optAvailable" className="text-xs font-bold text-[#252126] cursor-pointer">
                      Available for booking
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowOptionForm(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-gray-500 hover:bg-gray-100 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveOption}
                    className="bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-5 py-2 rounded-xl text-xs shadow-sm transition-subtle cursor-pointer"
                  >
                    Save Option
                  </button>
                </div>
              </div>
            )}

            {/* List of Added Options */}
            {options.length === 0 ? (
              <p className="text-xs text-[#252126]/50 italic bg-[#FFF8ED]/40 p-4 rounded-xl border border-dashed border-[#E8D5B5] text-center">
                No add-on options added yet. Click "+ Add Option" to offer package customizations to customers.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {options.map((opt, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 bg-white rounded-2xl border border-[#E8D5B5]/80 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-gray-900 truncate">{opt.name}</div>
                      <div className="text-[#641B2E] font-bold">+₹{Number(opt.price).toLocaleString("en-IN")}</div>
                      {opt.description && <div className="text-gray-400 text-[11px] truncate">{opt.description}</div>}
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditOption(idx)}
                        className="p-1.5 text-gray-500 hover:text-[#641B2E] hover:bg-gray-100 rounded-lg transition-subtle cursor-pointer"
                      >
                        <FaEdit />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOption(idx)}
                        className="p-1.5 text-gray-500 hover:text-rose-600 hover:bg-gray-100 rounded-lg transition-subtle cursor-pointer"
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Submit Button */}
          <div className="pt-4 border-t border-[#E8D5B5]/60 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => navigate("/vendor/services")}
              className="w-full sm:w-auto px-6 py-3 rounded-xl font-bold text-gray-500 hover:bg-gray-100 text-xs sm:text-sm transition-subtle cursor-pointer touch-target flex items-center justify-center"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={loading}
              className="w-full sm:w-auto bg-[#641B2E] hover:bg-[#3B101D] text-white font-bold px-8 py-3 rounded-xl shadow-md transition-subtle text-xs sm:text-sm disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer touch-target"
            >
              <FaPlus className="text-[#C9A45C]" /> {loading ? "Publishing Service..." : "Publish Wedding Service"}
            </button>
          </div>
        </form>
      </div>
    </VendorLayout>
  );
};

export default AddService;