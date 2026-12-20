import mongoose from "mongoose";
import Service from "../models/Service.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";

const uploadBufferToCloudinary = (fileBuffer, folder = "vivah-services") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(fileBuffer).pipe(uploadStream);
  });
};

export const addService = async (req, res) => {
  try {
    const { title, category, price, advanceAmount, city, description, galleryUrls, imageUrl: manualUrl, options } = req.body;

    let imageUrl = manualUrl || "";

    // Cover image upload
    if (req.file) {
      const result = await uploadBufferToCloudinary(req.file.buffer);
      imageUrl = result.secure_url;
    } else if (req.files && req.files.length > 0) {
      const mainFile = req.files.find((f) => f.fieldname === "image" || f.fieldname === "mainImage");
      if (mainFile) {
        const result = await uploadBufferToCloudinary(mainFile.buffer);
        imageUrl = result.secure_url;
      }
    }

    let imagesList = [];
    if (imageUrl) imagesList.push(imageUrl);
    if (galleryUrls) {
      const extraUrls = Array.isArray(galleryUrls)
        ? galleryUrls
        : String(galleryUrls).split(",").map((u) => u.trim()).filter(Boolean);
      imagesList = [...new Set([...imagesList, ...extraUrls])];
    }

    // Process options
    let parsedOptions = [];
    if (options) {
      if (typeof options === "string") {
        try {
          parsedOptions = JSON.parse(options);
        } catch (e) {
          parsedOptions = [];
        }
      } else if (Array.isArray(options)) {
        parsedOptions = options;
      }
    }

    const processedOptions = [];
    for (let i = 0; i < parsedOptions.length; i++) {
      const opt = parsedOptions[i];
      const name = (opt.name || "").trim();
      const optPrice = Number(opt.price);

      if (!name) {
        return res.status(400).json({
          success: false,
          message: `Option #${i + 1} must have a name`,
        });
      }
      if (isNaN(optPrice) || optPrice < 0) {
        return res.status(400).json({
          success: false,
          message: `Option "${name}" price cannot be negative`,
        });
      }

      let optionImageUrl = opt.image || "";

      if (req.files && req.files.length > 0) {
        const fileForOption = req.files.find(
          (f) =>
            f.fieldname === `option_image_${i}` ||
            f.fieldname === `optionImage_${i}` ||
            f.fieldname === `option_file_${i}`
        );
        if (fileForOption) {
          const uploadRes = await uploadBufferToCloudinary(fileForOption.buffer);
          optionImageUrl = uploadRes.secure_url;
        }
      }

      processedOptions.push({
        name,
        price: optPrice,
        image: optionImageUrl,
        description: opt.description || "",
        isAvailable: opt.isAvailable !== undefined ? Boolean(opt.isAvailable) : true,
      });
    }

    const vendorUser = await User.findById(req.user.id);
    if (!vendorUser) {
      return res.status(404).json({ success: false, message: "Vendor account not found." });
    }

    if (vendorUser.role !== "vendor" && vendorUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: Only vendor accounts can publish service packages.",
      });
    }

    const isApproved =
      vendorUser.vendorStatus === "Approved" || vendorUser.verificationStatus === "Verified";

    if (!isApproved && vendorUser.role !== "admin") {
      return res.status(403).json({
        success: false,
        message:
          "Your vendor account is pending Admin approval. You cannot publish services until approved by Admin.",
      });
    }

    if (vendorUser.isBlocked) {
      return res.status(403).json({
        success: false,
        message: vendorUser.blockReason || "Your vendor account has been suspended by Admin.",
      });
    }

    const effectiveVillage = (req.body.village || req.body.villageLocality || vendorUser?.location?.village || vendorUser?.city || city || "").trim();

    const serviceLocation = {
      country: "India",
      state: {
        name: req.body.stateName || vendorUser?.location?.state?.name || "",
        code: req.body.stateCode || vendorUser?.location?.state?.code || "",
      },
      district: {
        name: req.body.districtName || vendorUser?.location?.district?.name || "",
        code: req.body.districtCode || vendorUser?.location?.district?.code || "",
      },
      village: effectiveVillage,
      pincode: req.body.pincode || vendorUser?.location?.pincode || "",
      address: req.body.address || vendorUser?.location?.address || vendorUser?.address || "",
    };

    const service = await Service.create({
      vendor: req.user.id,
      title,
      category,
      price: Number(price),
      advanceAmount: advanceAmount ? Number(advanceAmount) : 500,
      city: effectiveVillage || city || "India",
      location: serviceLocation,
      description,
      image: imageUrl,
      images: imagesList,
      options: processedOptions,
    });

    res.status(201).json({
      success: true,
      message: "Service Added Successfully",
      service,
    });
  } catch (error) {
    console.error("Add Service Error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to add service",
    });
  }
};

export const getAllServices = async (req, res) => {
  try {
    const { search, category, state, district, village, city, minPrice, maxPrice, sortBy, eventDate } = req.query;

    const query = {};

    if (eventDate) {
      let dateKey = "";
      if (typeof eventDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(eventDate.trim())) {
        dateKey = eventDate.trim();
      } else {
        const d = new Date(eventDate);
        if (!isNaN(d.getTime())) {
          const year = d.getFullYear();
          const month = String(d.getMonth() + 1).padStart(2, "0");
          const day = String(d.getDate()).padStart(2, "0");
          dateKey = `${year}-${month}-${day}`;
        }
      }

      if (dateKey) {
        const parsedDate = new Date(dateKey + "T00:00:00.000Z");
        const startOfDay = new Date(parsedDate);
        startOfDay.setUTCHours(0, 0, 0, 0);
        const endOfDay = new Date(parsedDate);
        endOfDay.setUTCHours(23, 59, 59, 999);

        const bookedVendorIds = await Booking.find({
          status: { $in: ["Accepted", "Advance Paid", "Completed"] },
          $or: [
            { eventDateKey: dateKey },
            { eventDate: { $gte: startOfDay, $lte: endOfDay } }
          ]
        }).distinct("vendor");

        if (bookedVendorIds.length > 0) {
          query.vendor = { $nin: bookedVendorIds };
        }
      }
    }

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: "i" } },
        { description: { $regex: search, $options: "i" } },
        { category: { $regex: search, $options: "i" } },
        { city: { $regex: search, $options: "i" } },
        { "location.village": { $regex: search, $options: "i" } },
        { "location.state.name": { $regex: search, $options: "i" } },
        { "location.district.name": { $regex: search, $options: "i" } },
        { "location.address": { $regex: search, $options: "i" } },
      ];
    }

    if (category && category !== "All") {
      query.category = category;
    }

    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Hierarchical Location Query Filters
    const locationConditions = [];

    if (state && state !== "All") {
      locationConditions.push({
        $or: [
          { "location.state.name": { $regex: state, $options: "i" } },
          { "location.state.code": { $regex: state, $options: "i" } },
        ],
      });
    }

    if (district && district !== "All") {
      locationConditions.push({
        "location.district.name": { $regex: district, $options: "i" },
      });
    }

    const effectiveLocalityFilter = village || city;
    if (effectiveLocalityFilter && effectiveLocalityFilter !== "All") {
      locationConditions.push({
        $or: [
          { city: { $regex: effectiveLocalityFilter, $options: "i" } },
          { "location.village": { $regex: effectiveLocalityFilter, $options: "i" } },
          { "location.address": { $regex: effectiveLocalityFilter, $options: "i" } },
        ],
      });
    }

    if (locationConditions.length > 0) {
      // Find matching vendors if service doesn't specify explicit location
      const vendorQuery = {};
      if (state && state !== "All") vendorQuery["location.state.name"] = { $regex: state, $options: "i" };
      if (district && district !== "All") vendorQuery["location.district.name"] = { $regex: district, $options: "i" };
      if (effectiveLocalityFilter && effectiveLocalityFilter !== "All") {
        vendorQuery.$or = [
          { city: { $regex: effectiveLocalityFilter, $options: "i" } },
          { "location.village": { $regex: effectiveLocalityFilter, $options: "i" } },
          { "location.address": { $regex: effectiveLocalityFilter, $options: "i" } },
        ];
      }

      const matchingVendorIds = await User.find(vendorQuery).distinct("_id");

      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { $and: locationConditions },
            { vendor: { $in: matchingVendorIds } },
          ],
        },
      ];
    }

    let sortOptions = { createdAt: -1 };
    if (sortBy === "price-asc") {
      sortOptions = { price: 1 };
    } else if (sortBy === "price-desc") {
      sortOptions = { price: -1 };
    } else if (sortBy === "rating-desc") {
      sortOptions = { averageRating: -1, numReviews: -1 };
    }

    // Filter out blocked vendors from public service directory
    const blockedVendorIds = await User.find({ isBlocked: true }).distinct("_id");
    if (blockedVendorIds.length > 0) {
      const existingNin = query.vendor?.$nin || [];
      query.vendor = { ...(query.vendor || {}), $nin: [...existingNin, ...blockedVendorIds] };
    }

    const services = await Service.find(query)
      .populate("vendor", "name phone email isVerified verificationStatus businessName whatsappNumber profileImage city location experienceYears establishmentYear coverImage isBlocked")
      .sort(sortOptions);

    // Safeguard: Filter out any services where vendor is null or blocked
    const activeServices = services.filter((s) => s.vendor && !s.vendor.isBlocked);

    res.status(200).json({
      success: true,
      count: activeServices.length,
      services: activeServices,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required to delete a service listing.",
      });
    }

    const service = await Service.findById(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    if (req.user.role !== "admin" && service.vendor && service.vendor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only delete your own service listing",
      });
    }

    await Service.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Service deleted successfully",
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateService = async (req, res) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: "Authentication required to edit a service listing.",
      });
    }

    const service = await Service.findById(id);

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found",
      });
    }

    if (req.user.role !== "admin" && service.vendor && service.vendor.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized: You can only edit your own service listing",
      });
    }

    const {
      title, category, price, advanceAmount, city, description, options,
      stateName, stateCode, districtName, districtCode, village, villageLocality, address, pincode
    } = req.body;

    const effectiveVillage = (village || villageLocality || city || "").trim();

    if (pincode !== undefined && pincode !== "" && !/^\d{6}$/.test(String(pincode).trim())) {
      return res.status(400).json({ success: false, message: "Pincode must be exactly 6 digits." });
    }

    if (title) service.title = title;
    if (category) service.category = category;
    if (price) service.price = Number(price);
    if (advanceAmount) service.advanceAmount = Number(advanceAmount);
    if (effectiveVillage) service.city = effectiveVillage;
    if (description !== undefined) service.description = description;

    if (!service.location) service.location = {};
    if (stateName !== undefined) service.location.state = { name: stateName, code: stateCode || "" };
    if (districtName !== undefined) service.location.district = { name: districtName, code: districtCode || "" };
    if (effectiveVillage !== "") service.location.village = effectiveVillage;
    if (pincode !== undefined) service.location.pincode = String(pincode).trim();
    if (address !== undefined) service.location.address = address;

    // Main Image Upload
    if (req.file) {
      const result = await uploadBufferToCloudinary(req.file.buffer);
      service.image = result.secure_url;
    } else if (req.files && req.files.length > 0) {
      const mainFile = req.files.find((f) => f.fieldname === "image" || f.fieldname === "mainImage");
      if (mainFile) {
        const result = await uploadBufferToCloudinary(mainFile.buffer);
        service.image = result.secure_url;
      }
    }

    // Options update
    if (options !== undefined) {
      let parsedOptions = [];
      if (typeof options === "string") {
        try {
          parsedOptions = JSON.parse(options);
        } catch (e) {
          parsedOptions = [];
        }
      } else if (Array.isArray(options)) {
        parsedOptions = options;
      }

      const processedOptions = [];
      for (let i = 0; i < parsedOptions.length; i++) {
        const opt = parsedOptions[i];
        const name = (opt.name || "").trim();
        const optPrice = Number(opt.price);

        if (!name) {
          return res.status(400).json({
            success: false,
            message: `Option #${i + 1} must have a name`,
          });
        }
        if (isNaN(optPrice) || optPrice < 0) {
          return res.status(400).json({
            success: false,
            message: `Option "${name}" price cannot be negative`,
          });
        }

        let optionImageUrl = opt.image || "";

        if (req.files && req.files.length > 0) {
          const fileForOption = req.files.find(
            (f) =>
              f.fieldname === `option_image_${i}` ||
              f.fieldname === `optionImage_${i}` ||
              f.fieldname === `option_file_${i}`
          );
          if (fileForOption) {
            const uploadRes = await uploadBufferToCloudinary(fileForOption.buffer);
            optionImageUrl = uploadRes.secure_url;
          }
        }

        processedOptions.push({
          _id: opt._id || undefined,
          name,
          price: optPrice,
          image: optionImageUrl,
          description: opt.description || "",
          isAvailable: opt.isAvailable !== undefined ? Boolean(opt.isAvailable) : true,
        });
      }

      service.options = processedOptions;
    }

    await service.save();

    res.json({
      success: true,
      message: "Service Updated Successfully",
      service,
    });

  } catch (error) {
    console.error("Update Service Error:", error);
    res.status(500).json({
      success: false,
      message: error.message || "Failed to update service",
    });
  }
};

export const getMyServices = async (req, res) => {
  try {

    const services = await Service.find({
      vendor: req.user.id,
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      services,
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


export const getServiceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Service ID format",
      });
    }

    const service = await Service.findById(id).populate(
      "vendor",
      "name email phone city location isVerified verificationStatus businessName whatsappNumber profileImage coverImage experienceYears establishmentYear category aadhaarStatus panStatus bankStatus"
    );

    if (!service) {
      return res.status(404).json({
        success: false,
        message: "Service not found or no longer available",
      });
    }

    res.json({
      success: true,
      service,
    });
  } catch (error) {
    console.error("Get Service By ID Error:", error);
    res.status(500).json({
      success: false,
      message: "Server Error",
    });
  }
};