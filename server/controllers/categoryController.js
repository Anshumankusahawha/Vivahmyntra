import Category from "../models/Category.js";
import Service from "../models/Service.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";

const DEFAULT_CATEGORIES = [
  { name: "Photography", icon: "FaCamera", description: "Professional wedding photography and videography services.", image: "https://images.unsplash.com/photo-1537633552985-df8429e8048b?w=600&auto=format&fit=crop&q=80" },
  { name: "Catering", icon: "FaUtensils", description: "Delicious multi-cuisine wedding food and beverage catering.", image: "https://images.unsplash.com/photo-1555244162-803834f70033?w=600&auto=format&fit=crop&q=80" },
  { name: "Flower Decoration", icon: "FaSpa", description: "Exquisite mandap and floral stage decorations.", image: "https://images.unsplash.com/photo-1519741497674-611481863552?w=600&auto=format&fit=crop&q=80" },
  { name: "DJ & Sound", icon: "FaMusic", description: "High-energy DJs, sound systems, and sangeet beats.", image: "https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=80" },
  { name: "Banquet Hall", icon: "FaBuilding", description: "Luxury wedding venues, marriage halls, and lawns.", image: "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?w=600&auto=format&fit=crop&q=80" },
  { name: "Bridal Makeup", icon: "FaMagic", description: "Glamorous bridal makeup artist services and hairstyling.", image: "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?w=600&auto=format&fit=crop&q=80" },
  { name: "Tent & Lighting", icon: "FaLightbulb", description: "Grand tenting, royal shamiana, and ambient lighting.", image: "https://images.unsplash.com/photo-1464366400600-7168b8af9bc3?w=600&auto=format&fit=crop&q=80" },
  { name: "Mehendi Artist", icon: "FaPaintBrush", description: "Traditional and modern designer Mehendi artists.", image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?w=600&auto=format&fit=crop&q=80" },
];

export const getCategories = async (req, res) => {
  try {
    let categories = await Category.find({ isActive: true }).sort({ name: 1 });

    // Seed default categories if none exist
    if (categories.length === 0) {
      const seedData = DEFAULT_CATEGORIES.map((cat) => ({
        ...cat,
        slug: cat.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
      }));

      await Category.insertMany(seedData);
      categories = await Category.find({ isActive: true }).sort({ name: 1 });
    }

    // Attach service count to each category
    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const serviceCount = await Service.countDocuments({
          category: { $regex: new RegExp(`^${cat.name}$`, "i") },
        });
        return {
          ...cat.toObject(),
          serviceCount,
        };
      })
    );

    res.json({
      success: true,
      categories: categoriesWithCount,
    });
  } catch (error) {
    console.error("Get Categories Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getAllAdminCategories = async (req, res) => {
  try {
    const categories = await Category.find().sort({ createdAt: -1 });

    const categoriesWithCount = await Promise.all(
      categories.map(async (cat) => {
        const serviceCount = await Service.countDocuments({
          category: { $regex: new RegExp(`^${cat.name}$`, "i") },
        });
        return {
          ...cat.toObject(),
          serviceCount,
        };
      })
    );

    res.json({
      success: true,
      categories: categoriesWithCount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const createCategory = async (req, res) => {
  try {
    const { name, icon, description, isActive, imageUrl: manualUrl } = req.body;

    if (!name) {
      return res.status(400).json({ success: false, message: "Category name is required" });
    }

    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

    const exists = await Category.findOne({ $or: [{ name }, { slug }] });
    if (exists) {
      return res.status(400).json({ success: false, message: "Category already exists" });
    }

    let imageUrl = manualUrl || "";

    if (req.file) {
      const uploadFromBuffer = () => {
        return new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            { folder: "vivah-categories" },
            (error, result) => {
              if (error) return reject(error);
              resolve(result);
            }
          );
          streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
        });
      };
      const result = await uploadFromBuffer();
      imageUrl = result.secure_url;
    }

    const category = await Category.create({
      name,
      slug,
      icon: icon || "FaConciergeBell",
      description: description || "",
      image: imageUrl,
      isActive: isActive !== undefined ? isActive : true,
    });

    res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
    });
  } catch (error) {
    console.error("Create Category Error:", error);
    res.status(500).json({ success: false, message: error.message || "Server error" });
  }
};

export const updateCategory = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, icon, description, isActive, imageUrl: manualUrl } = req.body;

    const category = await Category.findById(id);
    if (!category) {
      return res.status(404).json({ success: false, message: "Category not found" });
    }

    if (name) {
      category.name = name;
      category.slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    }
    if (icon) category.icon = icon;
    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;
    if (manualUrl) category.image = manualUrl;

    if (req.file) {
      const uploadFromBuffer = () => {
        return new Promise((resolve, reject) => {
          const uploadStream = cloudinary.uploader.upload_stream(
            { folder: "vivah-categories" },
            (error, result) => {
              if (error) return reject(error);
              resolve(result);
            }
          );
          streamifier.createReadStream(req.file.buffer).pipe(uploadStream);
        });
      };
      const result = await uploadFromBuffer();
      category.image = result.secure_url;
    }

    await category.save();

    res.json({
      success: true,
      message: "Category updated successfully",
      category,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message || "Server error" });
  }
};

export const deleteCategory = async (req, res) => {
  try {
    const { id } = req.params;
    await Category.findByIdAndDelete(id);

    res.json({
      success: true,
      message: "Category deleted successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};
