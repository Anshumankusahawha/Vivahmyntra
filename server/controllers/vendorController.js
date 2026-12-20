import User from "../models/User.js";
import Service from "../models/Service.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";

const uploadBufferToCloudinary = (fileBuffer, folder = "vivah-vendor-docs") => {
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

export const calculateCompletionPercentage = (vendor) => {
  const checklist = [
    { key: "businessName", label: "Business Name", completed: Boolean(vendor.businessName && vendor.businessName.trim()) },
    { key: "name", label: "Owner Name", completed: Boolean(vendor.name && vendor.name.trim()) },
    { key: "phone", label: "Phone Number", completed: Boolean(vendor.phone && vendor.phone.trim()) },
    { key: "email", label: "Email Address", completed: Boolean(vendor.email && vendor.email.trim()) },
    { key: "state", label: "State", completed: Boolean(vendor.location?.state?.name) },
    { key: "district", label: "District", completed: Boolean(vendor.location?.district?.name) },
    { key: "village", label: "Village / Locality", completed: Boolean(vendor.location?.village || vendor.location?.city?.name || vendor.city) },
    { key: "address", label: "Full Address", completed: Boolean(vendor.location?.address || vendor.address) },
    { key: "pincode", label: "Pincode", completed: Boolean(vendor.location?.pincode && /^\d{6}$/.test(vendor.location.pincode)) },
    { key: "businessDescription", label: "Business Description", completed: Boolean(vendor.businessDescription && vendor.businessDescription.trim().length > 10) },
    { key: "profileImage", label: "Profile Photo", completed: Boolean(vendor.profileImage && vendor.profileImage.trim()) },
    { key: "verificationDocs", label: "Verification Documents", completed: Boolean(vendor.businessProofDoc || vendor.panDoc || vendor.aadhaarDoc || vendor.verificationDocument) },
  ];

  const completedCount = checklist.filter((item) => item.completed).length;
  const percentage = Math.round((completedCount / checklist.length) * 100);

  return { percentage, checklist };
};

// GET /api/vendor/profile
export const getMyVendorProfile = async (req, res) => {
  try {
    const vendor = await User.findById(req.user.id);
    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({ success: false, message: "Vendor account not found" });
    }

    const completion = calculateCompletionPercentage(vendor);

    // Fetch stats
    const totalServices = await Service.countDocuments({ vendor: vendor._id });
    const totalBookings = await Booking.countDocuments({ vendor: vendor._id });
    const completedBookings = await Booking.countDocuments({ vendor: vendor._id, status: { $in: ["Completed", "Accepted", "Advance Paid"] } });

    // Reviews calculation
    const vendorServices = await Service.find({ vendor: vendor._id }).select("_id");
    const serviceIds = vendorServices.map((s) => s._id);
    const reviews = await Review.find({ service: { $in: serviceIds } });

    const totalReviews = reviews.length;
    const avgRating = totalReviews > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) : 0;

    res.json({
      success: true,
      vendor,
      completion,
      stats: {
        totalServices,
        totalBookings,
        completedBookings,
        totalReviews,
        avgRating: Math.round(avgRating * 10) / 10,
        responseRate: "98%",
        responseTime: "< 2 Hours",
      },
    });
  } catch (error) {
    console.error("Get My Vendor Profile Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// PUT /api/vendor/profile
export const updateMyVendorProfile = async (req, res) => {
  try {
    const vendor = await User.findById(req.user.id);
    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({ success: false, message: "Vendor account not found" });
    }

    const {
      name,
      businessName,
      category,
      phone,
      whatsappNumber,
      businessDescription,
      experienceYears,
      establishmentYear,
      employeeCount,
      address,
      pincode,
      mapUrl,
      stateName,
      stateCode,
      districtName,
      districtCode,
      village,
      villageLocality,
      cityName,
      city,
      gstNumber,
      businessRegistrationNumber,
      aadhaarNumber,
      panNumber,
    } = req.body;

    const effectiveVillage = (village || villageLocality || cityName || city || "").trim();

    if (pincode !== undefined && pincode !== "" && !/^\d{6}$/.test(String(pincode).trim())) {
      return res.status(400).json({ success: false, message: "Pincode must be exactly 6 digits." });
    }

    if (name) vendor.name = name;
    if (businessName) vendor.businessName = businessName;
    if (category) vendor.category = category;
    if (phone) vendor.phone = phone;
    if (whatsappNumber !== undefined) vendor.whatsappNumber = whatsappNumber;
    if (businessDescription !== undefined) vendor.businessDescription = businessDescription;
    if (experienceYears !== undefined) vendor.experienceYears = Number(experienceYears) || 0;
    if (establishmentYear !== undefined) vendor.establishmentYear = Number(establishmentYear) || null;
    if (employeeCount !== undefined) vendor.employeeCount = employeeCount;
    if (address !== undefined) vendor.address = address;
    if (effectiveVillage) vendor.city = effectiveVillage;

    // Structured Location update
    if (!vendor.location) vendor.location = {};
    if (stateName !== undefined) vendor.location.state = { name: stateName, code: stateCode || "" };
    if (districtName !== undefined) vendor.location.district = { name: districtName, code: districtCode || "" };
    if (effectiveVillage !== "") vendor.location.village = effectiveVillage;
    if (pincode !== undefined) vendor.location.pincode = String(pincode).trim();
    if (address !== undefined) vendor.location.address = address;
    if (mapUrl !== undefined) vendor.location.mapUrl = mapUrl;

    // Verification Numbers update
    if (gstNumber !== undefined) vendor.gstNumber = gstNumber;
    if (businessRegistrationNumber !== undefined) vendor.businessRegistrationNumber = businessRegistrationNumber;
    if (aadhaarNumber !== undefined) {
      vendor.aadhaarNumber = aadhaarNumber;
      if (aadhaarNumber.trim()) vendor.aadhaarStatus = "Pending";
    }
    if (panNumber !== undefined) {
      vendor.panNumber = panNumber;
      if (panNumber.trim()) vendor.panStatus = "Pending";
    }

    // Handle File Uploads via Multer & Cloudinary
    if (req.files) {
      const filesArr = Array.isArray(req.files) ? req.files : Object.values(req.files).flat();

      for (const file of filesArr) {
        const fieldName = file.fieldname;
        const uploadRes = await uploadBufferToCloudinary(file.buffer);

        if (fieldName === "profileImage") {
          vendor.profileImage = uploadRes.secure_url;
        } else if (fieldName === "coverImage") {
          vendor.coverImage = uploadRes.secure_url;
        } else if (fieldName === "aadhaarDoc") {
          vendor.aadhaarDoc = uploadRes.secure_url;
          vendor.aadhaarStatus = "Pending";
        } else if (fieldName === "panDoc") {
          vendor.panDoc = uploadRes.secure_url;
          vendor.panStatus = "Pending";
        } else if (fieldName === "gstDoc") {
          vendor.gstDoc = uploadRes.secure_url;
        } else if (fieldName === "businessProofDoc" || fieldName === "verificationDocument") {
          vendor.businessProofDoc = uploadRes.secure_url;
          vendor.verificationDocument = uploadRes.secure_url;
        }
      }
    }

    // If documents or verification info updated, set overall status to "Under Review" if it was "Pending" or "Rejected"
    if (req.files && (req.files.aadhaarDoc || req.files.panDoc || req.files.businessProofDoc || req.files.gstDoc)) {
      if (vendor.verificationStatus === "Pending" || vendor.verificationStatus === "Rejected") {
        vendor.verificationStatus = "Under Review";
      }
    }

    await vendor.save();

    const completion = calculateCompletionPercentage(vendor);

    res.json({
      success: true,
      message: "Vendor Profile updated successfully!",
      vendor,
      completion,
    });
  } catch (error) {
    console.error("Update Vendor Profile Error:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to update profile" });
  }
};
