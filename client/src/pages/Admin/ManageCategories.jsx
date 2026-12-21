import React, { useEffect, useState } from "react";
import API from "../../services/api";
import AdminLayout from "../../components/Admin/AdminLayout";
import {
  FaFolderPlus,
  FaEdit,
  FaTrash,
  FaPlus,
  FaLayerGroup,
  FaSpinner,
} from "react-icons/fa";
import { useToast } from "../../context/ToastContext";

const ManageCategories = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const [formData, setFormData] = useState({
    name: "",
    icon: "FaConciergeBell",
    description: "",
    imageUrl: "",
    isActive: true,
  });

  const token = localStorage.getItem("token");

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const res = await API.get("/categories/admin", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        setCategories(res.data.categories || []);
      }
    } catch (error) {
      console.error(error);
      showToast("Could not load categories", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleOpenModal = (category = null) => {
    if (category) {
      setEditingCategory(category);
      setFormData({
        name: category.name || "",
        icon: category.icon || "FaConciergeBell",
        description: category.description || "",
        imageUrl: category.image || "",
        isActive: category.isActive !== undefined ? category.isActive : true,
      });
    } else {
      setEditingCategory(null);
      setFormData({
        name: "",
        icon: "FaConciergeBell",
        description: "",
        imageUrl: "",
        isActive: true,
      });
    }
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      showToast("Category name is required", "error");
      return;
    }

    try {
      setSubmitting(true);
      if (editingCategory) {
        const res = await API.put(
          `/categories/admin/${editingCategory._id}`,
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data.success) {
          showToast("Category updated successfully", "success");
          fetchCategories();
          setShowModal(false);
        }
      } else {
        const res = await API.post(
          "/categories/admin",
          formData,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (res.data.success) {
          showToast("Category created successfully", "success");
          fetchCategories();
          setShowModal(false);
        }
      }
    } catch (error) {
      console.error(error);
      showToast(error.response?.data?.message || "Operation failed", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this category?")) return;

    try {
      const res = await API.delete(`/categories/admin/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data.success) {
        showToast("Category deleted successfully", "success");
        setCategories(categories.filter((c) => c._id !== id));
      }
    } catch (error) {
      showToast("Failed to delete category", "error");
    }
  };

  return (
    <AdminLayout title="Service Categories" subtitle="Create and curate wedding service categories for vendor listings & search filters">
      {/* Top Banner / Actions */}
      <div className="bg-[#3B101D] text-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 mb-6 sm:mb-8 shadow-sm border border-[#C9A45C]/30 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#641B2E] border border-[#C9A45C]/40 flex items-center justify-center text-2xl text-[#C9A45C] shrink-0">
            <FaLayerGroup />
          </div>
          <div>
            <h2 className="text-xl sm:text-2xl font-heading font-black tracking-tight">Marketplace Categories</h2>
            <p className="text-stone-300 text-xs sm:text-sm mt-0.5">
              Categories structure services for discovery and vendor classification.
            </p>
          </div>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="w-full sm:w-auto justify-center bg-[#C9A45C] hover:bg-[#d4b16c] text-[#3B101D] px-5 py-2.5 rounded-xl font-bold transition shadow-xs flex items-center gap-2 text-xs sm:text-sm cursor-pointer min-h-[44px]"
        >
          <FaPlus /> Add New Category
        </button>
      </div>

      {/* Categories Grid */}
      {loading ? (
        <div className="text-center py-20 text-slate-400 text-sm">Loading categories...</div>
      ) : categories.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-2xl sm:rounded-3xl border border-slate-200/80 shadow-xs p-6">
          <FaFolderPlus className="text-5xl text-slate-300 mx-auto mb-3" />
          <h3 className="text-lg font-bold text-slate-700">No categories found</h3>
          <p className="text-slate-400 text-xs mt-1 mb-4">Click below to add your first category.</p>
          <button
            onClick={() => handleOpenModal()}
            className="w-full sm:w-auto justify-center bg-[#641B2E] text-white px-5 py-2.5 rounded-xl text-xs font-semibold hover:bg-[#3B101D] transition min-h-[44px]"
          >
            Add Category
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {categories.map((cat) => (
            <div
              key={cat._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-xs hover:shadow-md transition p-4 sm:p-5 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-32 w-full rounded-xl overflow-hidden mb-3 bg-slate-100">
                  <img
                    src={cat.image || "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&auto=format&fit=crop&q=80"}
                    alt={cat.name}
                    className="w-full h-full object-cover"
                  />
                  <span
                    className={`absolute top-2 right-2 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-full text-white ${
                      cat.isActive ? "bg-emerald-600" : "bg-slate-500"
                    }`}
                  >
                    {cat.isActive ? "Active" : "Inactive"}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900">{cat.name}</h3>
                <p className="text-xs text-slate-500 line-clamp-2 mt-1 mb-3">
                  {cat.description || "No description provided."}
                </p>
              </div>

              <div>
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 mb-3">
                  <span>Listings count:</span>
                  <span className="font-bold text-[#641B2E] bg-[#FFF8ED] px-2 py-0.5 rounded-full border border-[#C9A45C]/30 text-[11px]">
                    {cat.serviceCount || 0}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleOpenModal(cat)}
                    className="flex-1 bg-slate-100 text-slate-700 py-2 rounded-xl font-semibold hover:bg-[#FFF8ED] hover:text-[#641B2E] transition text-xs flex items-center justify-center gap-1 cursor-pointer min-h-[38px]"
                  >
                    <FaEdit /> Edit
                  </button>
                  <button
                    onClick={() => handleDelete(cat._id)}
                    className="bg-rose-50 text-rose-600 p-2 min-h-[38px] min-w-[38px] flex items-center justify-center rounded-xl hover:bg-rose-100 transition text-xs cursor-pointer"
                    title="Delete category"
                  >
                    <FaTrash />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal for Add / Edit */}
      {showModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full p-4 sm:p-6 shadow-2xl relative border border-slate-100 my-auto max-h-[92vh] overflow-y-auto">
            <h2 className="text-lg font-heading font-black text-slate-900 mb-4">
              {editingCategory ? "Edit Category" : "Add New Category"}
            </h2>

            <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g. Photography, Catering, Mehndi Artist"
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-xs bg-slate-50 focus:outline-none focus:border-[#641B2E] focus:bg-white min-h-[40px]"
                  required
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Image URL
                </label>
                <input
                  type="url"
                  value={formData.imageUrl}
                  onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-xs bg-slate-50 focus:outline-none focus:border-[#641B2E] focus:bg-white min-h-[40px]"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief overview of services in this category"
                  className="w-full border border-slate-200 rounded-xl p-2.5 text-xs bg-slate-50 focus:outline-none focus:border-[#641B2E] focus:bg-white h-20 resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <input
                  type="checkbox"
                  id="isActiveToggle"
                  checked={formData.isActive}
                  onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                  className="w-4 h-4 text-[#641B2E] rounded accent-[#641B2E]"
                />
                <label htmlFor="isActiveToggle" className="text-xs text-slate-700 font-medium cursor-pointer">
                  Category is Active and Public
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2.5 text-xs text-slate-600 hover:text-slate-900 font-semibold cursor-pointer min-h-[40px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#641B2E] text-white px-5 py-2.5 rounded-xl font-bold text-xs hover:bg-[#3B101D] transition flex items-center gap-2 cursor-pointer shadow-xs min-h-[40px]"
                >
                  {submitting && <FaSpinner className="animate-spin" />}
                  {editingCategory ? "Save Changes" : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminLayout>
  );
};

export default ManageCategories;
