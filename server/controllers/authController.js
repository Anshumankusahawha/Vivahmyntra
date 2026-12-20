import mongoose from "mongoose";
import User from "../models/User.js";
import Service from "../models/Service.js";
import Booking from "../models/Booking.js";
import Review from "../models/Review.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import { sendEmail } from "../utils/sendEmail.js";
import { sendAdminWhatsAppAlert } from "../utils/whatsappService.js";
import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";
import { getJwtSecret } from "../middleware/authMiddleware.js";

const uploadBufferToCloudinary = (fileBuffer, folder = "vivah-profiles") => {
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

// ================= Customer Register =================
export const registerUser = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;
    console.log(`\n🔑 [AUTH LOG - Customer Register]: Email=${email}, Name=${name}`);

    const exists = await User.findOne({ email: email?.toLowerCase() });

    if (exists) {
      console.log(`❌ [AUTH LOG - Customer Register]: Account already exists for ${email}`);
      return res.status(400).json({
        success: false,
        message: "Account already exists with this email.",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email: email?.toLowerCase(),
      phone,
      password: hashedPassword,
      role: "user",
    });

    console.log(`✅ [AUTH LOG - Customer Register SUCCESS]: User ID=${user._id}, Role=${user.role}`);

    sendEmail({
      to: email,
      subject: "Welcome to VivahMyntra!",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #720b22;">Welcome to VivahMyntra, ${name}! 🎉</h2>
          <p>We are delighted to have you join VivahMyntra — Your Wedding, Our Services.</p>
          <br>
          <p>Warm regards,<br>Team VivahMyntra</p>
        </div>
      `,
    });

    const jwtSecret = getJwtSecret();
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      jwtSecret,
      {
        expiresIn: "7d",
      }
    );

    res.status(201).json({
      success: true,
      message: "Registration Successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        role: user.role,
      },
    });

  } catch (error) {
    console.error(`🔥 [AUTH LOG - Customer Register ERROR]:`, error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= Customer Login =================
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log(`\n🔑 [AUTH LOG - Customer Login Attempt]: RequestedURL=${req.originalUrl}, Email=${email}`);

    const user = await User.findOne({ email: email?.toLowerCase() });

    if (!user) {
      console.log(`❌ [AUTH LOG - Customer Login]: User Found=FALSE for email ${email}`);
      return res.status(404).json({
        success: false,
        message: "Customer account not found with this email",
      });
    }

    console.log(`ℹ️ [AUTH LOG - Customer Login]: User Found=TRUE, User Role=${user.role}`);

    // Role Validation: Reject vendors attempting customer login
    if (user.role === "vendor") {
      console.log(`⚠️ [AUTH LOG - Customer Login REJECTED]: Account ${email} is registered as Vendor, not Customer.`);
      return res.status(400).json({
        success: false,
        message: "This account is registered as a Vendor. Please use Vendor Login.",
      });
    }

    // Check if client account is blocked by admin
    if (user.isBlocked) {
      console.log(`🚫 [AUTH LOG - Customer Login BLOCKED]: Account ${email} is blocked.`);
      return res.status(403).json({
        success: false,
        message: user.blockReason || "Your account has been suspended by Admin. Please contact customer support.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    console.log(`🔐 [AUTH LOG - Customer Login]: Password Match Result=${isMatch}`);

    if (!isMatch) {
      console.log(`❌ [AUTH LOG - Customer Login]: Incorrect Password for ${email}`);
      return res.status(400).json({
        success: false,
        message: "Invalid password",
      });
    }

    const jwtSecret = getJwtSecret();
    const token = jwt.sign(
      {
        id: user._id,
        role: user.role,
      },
      jwtSecret,
      {
        expiresIn: "7d",
      }
    );

    console.log(`🎉 [AUTH LOG - Customer Login SUCCESS]: JWT Generated=TRUE, Token Length=${token.length}`);

    res.status(200).json({
      success: true,
      message: "Customer Login Successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        role: user.role,
      },
    });

  } catch (error) {
    console.error(`🔥 [AUTH LOG - Customer Login ERROR]:`, error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= Vendor Register =================
export const registerVendor = async (req, res) => {
  try {
    const {
      name,
      ownerName,
      businessName,
      email,
      phone,
      whatsappNumber,
      category,
      experienceYears,
      establishmentYear,
      employeeCount,
      businessDescription,
      address,
      pincode,
      stateName,
      stateCode,
      districtName,
      districtCode,
      village,
      villageLocality,
      cityName,
      city,
      password,
    } = req.body;

    const effectiveName = name || ownerName || businessName;
    const effectiveVillage = (village || villageLocality || cityName || city || "").trim();

    console.log(`\n🔑 [AUTH LOG - Vendor Register]: Email=${email}, BusinessName=${businessName || effectiveName}, State=${stateName}, District=${districtName}, Village=${effectiveVillage}`);

    if (!effectiveName || !email || !phone || !password) {
      return res.status(400).json({
        success: false,
        message: "Owner name, business name, email, phone, and password are required.",
      });
    }

    // Strict Location Validation
    if (!stateName || !stateName.trim()) {
      return res.status(400).json({ success: false, message: "State is required." });
    }
    if (!districtName || !districtName.trim()) {
      return res.status(400).json({ success: false, message: "District is required." });
    }
    if (!effectiveVillage) {
      return res.status(400).json({ success: false, message: "Village / Locality is required." });
    }
    if (!address || !address.trim()) {
      return res.status(400).json({ success: false, message: "Full Address is required." });
    }
    if (!pincode || !/^\d{6}$/.test(String(pincode).trim())) {
      return res.status(400).json({ success: false, message: "Pincode must be exactly 6 digits." });
    }

    const exists = await User.findOne({ email: email?.toLowerCase() });

    if (exists) {
      console.log(`❌ [AUTH LOG - Vendor Register]: Account already exists for ${email} with role=${exists.role}`);
      return res.status(400).json({
        success: false,
        message: `Account already exists with email '${email}'. If this is your account, please log in.`,
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const vendor = await User.create({
      name: effectiveName,
      businessName: businessName || effectiveName,
      email: email?.toLowerCase(),
      phone,
      whatsappNumber: whatsappNumber || phone,
      category: category || "",
      experienceYears: Number(experienceYears) || 0,
      establishmentYear: Number(establishmentYear) || null,
      employeeCount: employeeCount || "",
      businessDescription: businessDescription || "",
      address: address?.trim() || "",
      city: effectiveVillage,
      password: hashedPassword,
      role: "vendor",
      isVerified: false,
      verificationStatus: "Pending",
      vendorStatus: "Pending",
      location: {
        country: "India",
        state: { name: stateName.trim(), code: stateCode || "" },
        district: { name: districtName.trim(), code: districtCode || "" },
        village: effectiveVillage,
        pincode: String(pincode).trim(),
        address: address?.trim() || "",
      },
    });

    console.log(`✅ [AUTH LOG - Vendor Register SUCCESS]: Vendor ID=${vendor._id}, Role=${vendor.role}`);

    sendEmail({
      to: email,
      subject: "Welcome to VivahMyntra Vendor Community!",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
          <h2 style="color: #720b22;">Welcome Vendor ${effectiveName}! 💐</h2>
          <p>Thank you for registering with VivahMyntra. Your profile is currently under review by our admin team.</p>
          <br>
          <p>Best regards,<br>Team VivahMyntra</p>
        </div>
      `,
    });

    // Optional non-blocking Admin WhatsApp alert on new vendor registration
    try {
      await sendAdminWhatsAppAlert({
        templateKey: "admin_new_vendor",
        templateParams: [
          businessName || effectiveName,
          effectiveName,
          effectiveVillage || districtName || "India",
        ],
        text: `🆕 *New Vendor Registration – VivahMyntra*\nBusiness: ${businessName || effectiveName}\nOwner: ${effectiveName}\nCity: ${effectiveVillage || districtName}\nStatus: Pending Admin Verification`,
      });
    } catch (waErr) {
      console.error("Admin vendor registration WhatsApp alert error:", waErr.message);
    }

    res.status(201).json({
      success: true,
      message: "Vendor Registered Successfully. Your account is pending admin verification.",
      vendor,
    });

  } catch (error) {
    console.error(`🔥 [AUTH LOG - Vendor Register ERROR]:`, error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= Vendor Login =================
export const loginVendor = async (req, res) => {
  try {
    const { email, password } = req.body;
    console.log(`\n🔑 [AUTH LOG - Vendor Login Attempt]: RequestedURL=${req.originalUrl}, Email=${email}`);

    const vendor = await User.findOne({ email: email?.toLowerCase() });

    if (!vendor) {
      console.log(`❌ [AUTH LOG - Vendor Login]: Vendor Found=FALSE for email ${email}`);
      return res.status(404).json({
        success: false,
        message: "Vendor account not found with this email",
      });
    }

    console.log(`ℹ️ [AUTH LOG - Vendor Login]: Account Found=TRUE, Account Role=${vendor.role}`);

    // Role Validation: Reject customers attempting vendor login
    if (vendor.role === "user") {
      console.log(`⚠️ [AUTH LOG - Vendor Login REJECTED]: Account ${email} is registered as Customer, not Vendor.`);
      return res.status(400).json({
        success: false,
        message: "This account is registered as a Customer. Please use Customer Login.",
      });
    }

    const isMatch = await bcrypt.compare(password, vendor.password);
    console.log(`🔐 [AUTH LOG - Vendor Login]: Password Match Result=${isMatch}`);

    if (!isMatch) {
      console.log(`❌ [AUTH LOG - Vendor Login]: Incorrect Password for ${email}`);
      return res.status(400).json({
        success: false,
        message: "Invalid Password",
      });
    }

    // Vendor Approval Verification Check - pending vendors cannot log in
    const isApproved = vendor.vendorStatus === "Approved" || vendor.verificationStatus === "Verified";
    const isRejected = vendor.vendorStatus === "Rejected" || vendor.verificationStatus === "Rejected";

    if (isRejected) {
      console.log(`❌ [AUTH LOG - Vendor Login REJECTED]: Vendor ${email} registration was rejected.`);
      return res.status(403).json({
        success: false,
        message: "Your vendor registration request was rejected by Admin. Please contact admin support.",
        vendorStatus: "Rejected",
      });
    }

    if (!isApproved) {
      console.log(`⚠️ [AUTH LOG - Vendor Login BLOCKED]: Vendor ${email} status is PENDING admin approval.`);
      return res.status(403).json({
        success: false,
        message: "Your vendor registration request is pending Admin approval. You will be able to log in once approved by Admin.",
        vendorStatus: "Pending",
      });
    }

    // Check if vendor account is blocked by admin
    if (vendor.isBlocked) {
      console.log(`🚫 [AUTH LOG - Vendor Login BLOCKED]: Account ${email} is blocked by admin.`);
      return res.status(403).json({
        success: false,
        message: vendor.blockReason || "Your vendor account has been suspended by Admin. Please contact support.",
      });
    }

    const jwtSecret = getJwtSecret();
    const token = jwt.sign(
      {
        id: vendor._id,
        role: vendor.role,
      },
      jwtSecret,
      {
        expiresIn: "7d",
      }
    );

    console.log(`🎉 [AUTH LOG - Vendor Login SUCCESS]: JWT Generated=TRUE, Token Length=${token.length}`);

    res.status(200).json({
      success: true,
      message: "Vendor Login Successful",
      token,
      vendor: {
        id: vendor._id,
        name: vendor.name,
        businessName: vendor.businessName || vendor.name,
        email: vendor.email,
        phone: vendor.phone,
        city: vendor.city,
        role: vendor.role,
        isVerified: vendor.isVerified,
        verificationStatus: vendor.verificationStatus,
      },
    });

  } catch (error) {
    console.error(`🔥 [AUTH LOG - Vendor Login ERROR]:`, error);
    res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

// ================= Get Public Vendor Profile =================
export const getPublicVendorProfile = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate MongoDB ObjectId to return proper 404 instead of 500 CastError
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ success: false, message: "Vendor profile not found" });
    }

    // EXCLUDE SENSITIVE NUMBERS, PASSWORDS, AND PRIVATE VERIFICATION DOCUMENTS FOR PUBLIC VIEW
    const vendor = await User.findById(id).select(
      "-password -aadhaarNumber -panNumber -aadhaarDoc -panDoc -gstDoc -businessProofDoc -verificationDocument -gstNumber -businessRegistrationNumber -blockReason"
    );

    // Ensure vendor exists, has vendor role, and is not suspended/blocked
    if (!vendor || vendor.role !== "vendor" || vendor.isBlocked) {
      return res.status(404).json({ success: false, message: "Vendor profile not found" });
    }

    // Fetch all published services by this vendor
    const services = await Service.find({ vendor: id })
      .populate("vendor", "name businessName profileImage isVerified verificationStatus city location")
      .sort({ createdAt: -1 });

    const serviceIds = services.map((s) => s._id);

    // Calculate Trust Metrics
    const totalServices = services.length;
    const totalBookings = await Booking.countDocuments({ vendor: id });
    const completedBookings = await Booking.countDocuments({
      vendor: id,
      status: { $in: ["Completed", "Accepted", "Advance Paid"] },
    });

    // Extract unique categories listed by this vendor
    const serviceCategories = [
      ...new Set([vendor.category, ...services.map((s) => s.category)].filter(Boolean)),
    ];

    // Reviews for all services of this vendor
    const reviews = await Review.find({ service: { $in: serviceIds } })
      .populate("user", "name profileImage")
      .populate("service", "title")
      .sort({ createdAt: -1 });

    const totalReviews = reviews.length;
    const avgRating =
      totalReviews > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10
        : 0;

    res.json({
      success: true,
      vendor,
      services,
      reviews,
      trustMetrics: {
        isVerified: Boolean(vendor.isVerified || vendor.verificationStatus === "Verified"),
        verificationStatus: vendor.verificationStatus || "Pending",
        aadhaarVerified: vendor.aadhaarStatus === "Verified",
        panVerified: vendor.panStatus === "Verified",
        bankVerified: vendor.bankStatus === "Verified",
        experienceYears: vendor.experienceYears || 0,
        establishmentYear: vendor.establishmentYear || null,
        totalServices,
        totalBookings,
        completedBookings,
        averageRating: avgRating,
        totalReviews,
        serviceCategories,
        responseRate: "98%",
        responseTime: "< 2 Hours",
      },
    });
  } catch (error) {
    if (error.name === "CastError") {
      return res.status(404).json({ success: false, message: "Vendor profile not found" });
    }
    console.error("Get Vendor Profile Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= Get Authenticated Client Profile =================
export const getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select(
      "-password -resetPasswordToken -resetPasswordExpires"
    );
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    res.json({ success: true, user });
  } catch (error) {
    console.error("Get Profile Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= Update Authenticated Client Profile =================
export const updateProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const { name, phone, city } = req.body;
    if (name) user.name = name.trim();
    if (phone) user.phone = phone.trim();
    if (city !== undefined) user.city = city.trim();

    if (req.file) {
      const uploadRes = await uploadBufferToCloudinary(req.file.buffer, "vivah-avatars");
      user.profileImage = uploadRes.secure_url;
    }

    await user.save();

    res.json({
      success: true,
      message: "Profile updated successfully!",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        city: user.city,
        profileImage: user.profileImage,
        role: user.role,
      },
    });
  } catch (error) {
    console.error("Update Profile Error:", error);
    res.status(500).json({ success: false, message: error.message || "Failed to update profile" });
  }
};

// ================= Forgot Password =================
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, message: "Email is required" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.json({
        success: true,
        message: "If an account exists with that email, a password reset link has been sent.",
      });
    }

    const resetToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpires = new Date(Date.now() + 3600000); // 1 hour validity
    await user.save();

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(user.email)}`;

    sendEmail({
      to: user.email,
      subject: "VivahMyntra - Password Reset Request",
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; color: #252126; max-width: 600px; margin: 0 auto; border: 1px solid #E8D5B5; border-radius: 16px;">
          <h2 style="color: #641B2E; margin-bottom: 8px;">VivahMyntra Password Reset</h2>
          <p>Hello <strong>${user.name}</strong>,</p>
          <p>We received a request to reset your password. Click the button below to choose a new password:</p>
          <div style="margin: 24px 0; text-align: center;">
            <a href="${resetUrl}" style="background-color: #641B2E; color: #FFF8ED; padding: 12px 28px; text-decoration: none; font-weight: bold; border-radius: 8px; display: inline-block;">
              Reset Password
            </a>
          </div>
          <p style="font-size: 12px; color: #6b7280;">This link is valid for 1 hour. If you did not request a password reset, you can safely ignore this email.</p>
          <br>
          <p style="font-size: 13px; color: #3B101D;">Warm regards,<br>Team VivahMyntra</p>
        </div>
      `,
    });

    res.json({
      success: true,
      message: "If an account exists with that email, a password reset link has been sent.",
      ...(process.env.NODE_ENV !== "production" ? { resetToken, resetUrl } : {}),
    });
  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ success: false, message: "Failed to process password reset request" });
  }
};

// ================= Reset Password =================
export const resetPassword = async (req, res) => {
  try {
    const { token, email, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({ success: false, message: "Token and new password are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ success: false, message: "Password must be at least 6 characters long" });
    }

    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const query = {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    };
    if (email) {
      query.email = email.toLowerCase().trim();
    }

    const user = await User.findOne(query);

    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Password reset token is invalid or has expired. Please request a new link.",
      });
    }

    user.password = await bcrypt.hash(password, 10);
    user.resetPasswordToken = "";
    user.resetPasswordExpires = null;
    await user.save();

    res.json({
      success: true,
      message: "Password reset successful! You can now log in with your new password.",
    });
  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ success: false, message: "Failed to reset password" });
  }
};