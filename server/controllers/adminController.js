import User from "../models/User.js";
import Service from "../models/Service.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import Review from "../models/Review.js";
import Notification from "../models/Notification.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import mongoose from "mongoose";
import {
  sendVendorBookingNotification,
  sendClientPaymentConfirmationNotification,
  sendClientPaymentRejectedNotification,
  isWhatsAppConfigured,
  getWhatsAppConfigSummary,
  getWhatsAppTemplateCatalog,
} from "../utils/whatsappService.js";
import { sendEmail } from "../utils/sendEmail.js";
import { PAYMENT_STATUSES } from "../config/paymentConfig.js";
import { sanitizePaymentRecord } from "./paymentController.js";
import { getJwtSecret } from "../middleware/authMiddleware.js";
import {
  finalizeCouponRedemptionOnApproval,
  releaseCouponReservation,
  COUPON_STATUS_LABELS,
} from "../services/couponService.js";

// ================= Admin Login Controller =================
export const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check user in DB
    const user = await User.findOne({ email: normalizedEmail });

    if (!user || user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Access Denied: Invalid admin credentials.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid admin password.",
      });
    }

    const jwtSecret = getJwtSecret();
    const token = jwt.sign(
      {
        id: user._id,
        role: "admin",
      },
      jwtSecret,
      {
        expiresIn: "7d",
      }
    );

    res.status(200).json({
      success: true,
      message: "Admin Authentication Successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: "admin",
      },
    });
  } catch (error) {
    console.error("Admin Login Error:", error);
    res.status(500).json({ success: false, message: "Server error during admin login" });
  }
};

// ================= Admin Dashboard Analytics =================
export const getAdminAnalytics = async (req, res) => {
  try {
    const totalClients = await User.countDocuments({ role: "user" });
    const totalVendors = await User.countDocuments({ role: "vendor" });

    const pendingVendorApprovals = await User.countDocuments({
      role: "vendor",
      $or: [
        { vendorStatus: "Pending" },
        { verificationStatus: { $in: ["Pending", "Under Review"] } },
      ],
    });

    const approvedVendors = await User.countDocuments({
      role: "vendor",
      $or: [
        { vendorStatus: "Approved" },
        { verificationStatus: "Verified" },
      ],
    });

    const rejectedVendors = await User.countDocuments({
      role: "vendor",
      $or: [
        { vendorStatus: "Rejected" },
        { verificationStatus: "Rejected" },
      ],
    });

    const totalServices = await Service.countDocuments();
    const totalBookings = await Booking.countDocuments();

    const pendingBookings = await Booking.countDocuments({ status: "Pending" });
    const acceptedBookings = await Booking.countDocuments({
      status: { $in: ["Accepted", "Confirmed", "Advance Paid", "Completed"] },
    });
    const rejectedBookings = await Booking.countDocuments({
      status: { $in: ["Rejected", "Cancelled"] },
    });

    const onlineBookings = await Booking.countDocuments({ bookingType: "Online" });
    const offlineBookings = await Booking.countDocuments({ bookingType: "Offline" });

    const totalAdvancePayments = await Payment.countDocuments({
      status: { $in: ["Advance Paid", "Paid"] },
    });
    const pendingPaymentVerifications = await Payment.countDocuments({
      status: PAYMENT_STATUSES.VERIFICATION_PENDING,
    });

    const paidPaymentDocs = await Payment.find({ status: { $in: ["Advance Paid", "Paid"] } });
    const totalAdvanceRevenue = paidPaymentDocs.reduce(
      (sum, p) => sum + (p.advanceAmount || p.amount || 0),
      0
    );
    const totalRevenue = paidPaymentDocs.reduce(
      (sum, p) => sum + (p.totalAmount || p.amount || 0),
      0
    );

    // Latest Registrations (Clients & Vendors)
    const recentClients = await User.find({ role: "user" })
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(5);

    const recentVendors = await User.find({ role: "vendor" })
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(5);

    // Recent Bookings with full relationships & response metadata
    const recentBookings = await Booking.find()
      .populate("service", "title price category")
      .populate("customer", "name email phone")
      .populate("vendor", "name businessName email phone city")
      .sort({ createdAt: -1 })
      .limit(6);

    res.json({
      success: true,
      analytics: {
        totalClients,
        totalVendors,
        pendingVendorApprovals,
        approvedVendors,
        rejectedVendors,
        totalServices,
        totalBookings,
        pendingBookings,
        acceptedBookings,
        rejectedBookings,
        onlineBookings,
        offlineBookings,
        totalAdvancePayments,
        pendingPaymentVerifications,
        totalAdvanceRevenue,
        totalRevenue,
        recentClients,
        recentVendors,
        recentBookings,
      },
    });
  } catch (error) {
    console.error("Admin Analytics Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= 1. CLIENT MANAGEMENT APIS =================

// Get all clients with real stats and filters
export const getAllClients = async (req, res) => {
  try {
    const { search, status } = req.query;

    const query = { role: "user" };

    if (status === "active") {
      query.isBlocked = { $ne: true };
    } else if (status === "blocked") {
      query.isBlocked = true;
    }

    if (search && search.trim()) {
      const q = search.trim();
      query.$or = [
        { name: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } },
      ];
    }

    const clients = await User.find(query).select("-password").sort({ createdAt: -1 });

    const totalClients = await User.countDocuments({ role: "user" });
    const activeClients = await User.countDocuments({ role: "user", isBlocked: { $ne: true } });
    const blockedClients = await User.countDocuments({ role: "user", isBlocked: true });

    res.json({
      success: true,
      clients,
      stats: {
        totalClients,
        activeClients,
        blockedClients,
      },
    });
  } catch (error) {
    console.error("Get All Clients Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Toggle Client Block Status
export const toggleBlockClient = async (req, res) => {
  try {
    const { id } = req.params;
    const { isBlocked, blockReason } = req.body;

    const client = await User.findById(id);
    if (!client) {
      return res.status(404).json({ success: false, message: "User account not found" });
    }

    client.isBlocked = isBlocked !== undefined ? isBlocked : !client.isBlocked;
    if (client.isBlocked && blockReason) {
      client.blockReason = blockReason;
    } else if (!client.isBlocked) {
      client.blockReason = "";
    }

    await client.save();

    res.json({
      success: true,
      message: `Client account ${client.isBlocked ? "blocked" : "unblocked"} successfully`,
      client: {
        id: client._id,
        name: client.name,
        email: client.email,
        isBlocked: client.isBlocked,
        blockReason: client.blockReason,
      },
    });
  } catch (error) {
    console.error("Toggle Block Client Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Get Client Details with full booking history
export const getClientDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const client = await User.findById(id).select("-password");

    if (!client) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }

    const bookings = await Booking.find({
      $or: [{ customer: id }, { customerEmail: client.email }],
    })
      .populate("service", "title price category")
      .populate("vendor", "name businessName phone email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      client,
      bookings,
    });
  } catch (error) {
    console.error("Get Client Details Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= 2. VENDOR MANAGEMENT APIS =================

// Get all vendors with verification filter and stats
export const getAllVendors = async (req, res) => {
  try {
    const { search, status } = req.query;

    const query = { role: "vendor" };

    if (status === "pending") {
      query.$or = [
        { vendorStatus: "Pending" },
        { verificationStatus: { $in: ["Pending", "Under Review"] } },
      ];
    } else if (status === "approved" || status === "verified") {
      query.$or = [
        { vendorStatus: "Approved" },
        { verificationStatus: "Verified" },
      ];
    } else if (status === "rejected") {
      query.$or = [
        { vendorStatus: "Rejected" },
        { verificationStatus: "Rejected" },
      ];
    }

    if (search && search.trim()) {
      const q = search.trim();
      const searchConditions = [
        { name: { $regex: q, $options: "i" } },
        { businessName: { $regex: q, $options: "i" } },
        { email: { $regex: q, $options: "i" } },
        { phone: { $regex: q, $options: "i" } },
        { city: { $regex: q, $options: "i" } },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchConditions }];
        delete query.$or;
      } else {
        query.$or = searchConditions;
      }
    }

    const vendors = await User.find(query).select("-password").sort({ createdAt: -1 });

    const totalVendors = await User.countDocuments({ role: "vendor" });
    const pendingVendors = await User.countDocuments({
      role: "vendor",
      $or: [
        { vendorStatus: "Pending" },
        { verificationStatus: { $in: ["Pending", "Under Review"] } },
      ],
    });
    const approvedVendors = await User.countDocuments({
      role: "vendor",
      $or: [
        { vendorStatus: "Approved" },
        { verificationStatus: "Verified" },
      ],
    });
    const rejectedVendors = await User.countDocuments({
      role: "vendor",
      $or: [
        { vendorStatus: "Rejected" },
        { verificationStatus: "Rejected" },
      ],
    });

    res.json({
      success: true,
      vendors,
      stats: {
        totalVendors,
        pendingVendors,
        approvedVendors,
        rejectedVendors,
      },
    });
  } catch (error) {
    console.error("Get All Vendors Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Vendor Verification Status Update (Approve / Reject)
export const updateVendorVerificationStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason, aadhaarStatus, panStatus, bankStatus } = req.body;

    if (!["Pending", "Under Review", "Verified", "Approved", "Rejected", "Suspended"].includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid verification status" });
    }

    const user = await User.findById(id);
    if (!user || user.role !== "vendor") {
      return res.status(404).json({ success: false, message: "Vendor not found" });
    }

    const effectiveStatus = status === "Approved" ? "Verified" : status;
    user.verificationStatus = effectiveStatus;
    user.isVerified = effectiveStatus === "Verified";
    user.vendorStatus = effectiveStatus === "Verified" ? "Approved" : status === "Rejected" ? "Rejected" : "Pending";

    if (effectiveStatus === "Rejected") {
      user.rejectionReason =
        rejectionReason ||
        "Your vendor registration request could not be validated. Please contact admin or re-upload clear proof documents.";
    } else if (effectiveStatus === "Verified") {
      user.rejectionReason = "";
      if (aadhaarStatus) user.aadhaarStatus = aadhaarStatus;
      else if (user.aadhaarDoc || user.aadhaarNumber) user.aadhaarStatus = "Verified";

      if (panStatus) user.panStatus = panStatus;
      else if (user.panDoc || user.panNumber) user.panStatus = "Verified";

      if (bankStatus) user.bankStatus = bankStatus;
    } else {
      if (rejectionReason !== undefined) user.rejectionReason = rejectionReason;
    }

    if (aadhaarStatus) user.aadhaarStatus = aadhaarStatus;
    if (panStatus) user.panStatus = panStatus;
    if (bankStatus) user.bankStatus = bankStatus;

    await user.save();

    res.json({
      success: true,
      message: `Vendor verification status updated to ${status}`,
      vendor: user,
    });
  } catch (error) {
    console.error("Vendor Verification Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Toggle Vendor Block Status
export const toggleBlockVendor = async (req, res) => {
  try {
    const { id } = req.params;
    const { isBlocked, blockReason } = req.body;

    const vendor = await User.findById(id);
    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({ success: false, message: "Vendor not found" });
    }

    vendor.isBlocked = isBlocked !== undefined ? isBlocked : !vendor.isBlocked;
    if (vendor.isBlocked && blockReason) {
      vendor.blockReason = blockReason;
    } else if (!vendor.isBlocked) {
      vendor.blockReason = "";
    }

    await vendor.save();

    res.json({
      success: true,
      message: `Vendor account ${vendor.isBlocked ? "blocked" : "unblocked"} successfully`,
      vendor: {
        id: vendor._id,
        name: vendor.name,
        businessName: vendor.businessName,
        isBlocked: vendor.isBlocked,
        blockReason: vendor.blockReason,
      },
    });
  } catch (error) {
    console.error("Toggle Block Vendor Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Get Full Vendor Details for Inspection
export const getVendorVerificationDetails = async (req, res) => {
  try {
    const { id } = req.params;
    const vendor = await User.findById(id).select("-password");

    if (!vendor || vendor.role !== "vendor") {
      return res.status(404).json({ success: false, message: "Vendor not found" });
    }

    const services = await Service.find({ vendor: id }).sort({ createdAt: -1 });
    const bookingsCount = await Booking.countDocuments({ vendor: id });

    res.json({
      success: true,
      vendor,
      services,
      bookingsCount,
    });
  } catch (error) {
    console.error("Get Vendor Verification Details Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const toggleVendorFeatured = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user || user.role !== "vendor") {
      return res.status(404).json({ success: false, message: "Vendor not found" });
    }

    user.isFeatured = !user.isFeatured;
    await user.save();

    res.json({
      success: true,
      message: `Vendor ${user.isFeatured ? "featured" : "unfeatured"} successfully`,
      isFeatured: user.isFeatured,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= 3. ROLE RESTRICTION & USER DELETION =================

// Disabled manual role switching as per Requirement 1
export const updateUserRole = async (req, res) => {
  return res.status(400).json({
    success: false,
    message: "Manual role modification is disabled. Account roles are permanently determined at registration.",
  });
};

export const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;

    // Remove services and bookings associated if vendor/user
    await Service.deleteMany({ vendor: id });
    await Booking.deleteMany({ $or: [{ customer: id }, { vendor: id }] });
    await User.findByIdAndDelete(id);

    res.json({
      success: true,
      message: "User and associated data removed successfully",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Legacy fallback
export const getAllUsers = async (req, res) => {
  try {
    const users = await User.find({ role: { $in: ["user", "vendor"] } })
      .select("-password")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      users,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= 4. ALL PLATFORM BOOKINGS & MONITORING =================

export const getAllAdminBookings = async (req, res) => {
  try {
    const { status, type, paymentStatus, search, date } = req.query;

    const query = {};

    if (status) {
      if (status === "Pending") query.status = "Pending";
      else if (status === "Accepted") query.status = { $in: ["Accepted", "Confirmed"] };
      else if (status === "Advance Paid") query.status = "Advance Paid";
      else if (status === "Rejected") query.status = { $in: ["Rejected", "Cancelled"] };
      else if (status !== "all" && status !== "All") query.status = status;
    }

    if (type && type !== "all" && type !== "All") {
      query.bookingType = type;
    }

    if (paymentStatus && paymentStatus !== "all" && paymentStatus !== "All") {
      if (paymentStatus === "Advance Paid") {
        query.$or = [
          { status: "Advance Paid" },
          { paymentStatus: { $in: ["Advance Paid", "Paid"] } },
          { advancePaid: true },
        ];
      } else if (paymentStatus === "Unpaid") {
        query.paymentStatus = { $in: ["Not Initiated", "Awaiting Payment", "Not Paid", "Unpaid", "Pending"] };
        query.advancePaid = { $ne: true };
      } else if (paymentStatus === "Paid" || paymentStatus === "Fully Paid") {
        query.paymentStatus = { $in: ["Paid", "Paid Offline", "Advance Paid"] };
      } else {
        query.paymentStatus = paymentStatus;
      }
    }

    if (date) {
      query.eventDateKey = date;
    }

    if (search && search.trim()) {
      const q = search.trim();
      const searchFilter = [
        { customerName: { $regex: q, $options: "i" } },
        { customerPhone: { $regex: q, $options: "i" } },
        { customerEmail: { $regex: q, $options: "i" } },
        { address: { $regex: q, $options: "i" } },
      ];
      if (query.$or) {
        query.$and = [{ $or: query.$or }, { $or: searchFilter }];
        delete query.$or;
      } else {
        query.$or = searchFilter;
      }
    }

    const bookings = await Booking.find(query)
      .populate("service", "title price category image")
      .populate("customer", "name email phone")
      .populate("vendor", "name businessName email phone city location")
      .sort({ createdAt: -1 });

    // Calculate Platform-Wide Real Booking Statistics
    const allBookings = await Booking.find().select("status bookingType paymentStatus advancePaid");

    const totalBookings = allBookings.length;
    const pendingResponse = allBookings.filter((b) => b.status === "Pending").length;
    const acceptedByVendor = allBookings.filter(
      (b) => b.status === "Accepted" || b.status === "Confirmed" || b.status === "Advance Paid" || b.status === "Completed"
    ).length;
    const rejectedByVendor = allBookings.filter(
      (b) => b.status === "Rejected" || b.status === "Cancelled"
    ).length;
    const advancePaidCount = allBookings.filter(
      (b) => b.status === "Advance Paid" || b.paymentStatus === "Advance Paid" || b.paymentStatus === "Paid" || b.advancePaid
    ).length;
    const unpaidCount = allBookings.filter(
      (b) => !b.advancePaid && (b.paymentStatus === "Not Initiated" || b.paymentStatus === "Awaiting Payment" || b.paymentStatus === "Not Paid" || b.paymentStatus === "Unpaid" || b.paymentStatus === "Pending")
    ).length;
    const onlineBookings = allBookings.filter((b) => b.bookingType === "Online").length;
    const offlineBookings = allBookings.filter((b) => b.bookingType === "Offline").length;

    res.json({
      success: true,
      bookings,
      stats: {
        totalBookings,
        pendingResponse,
        acceptedByVendor,
        rejectedByVendor,
        advancePaid: advancePaidCount,
        unpaid: unpaidCount,
        onlineBookings,
        offlineBookings,
      },
    });
  } catch (error) {
    console.error("Get All Admin Bookings Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// Get Single Booking Details for Admin
export const getAdminBookingById = async (req, res) => {
  try {
    const { id } = req.params;
    const booking = await Booking.findById(id)
      .populate("service", "title price category image description")
      .populate("customer", "name email phone city")
      .populate("vendor", "name businessName email phone city location whatsappNumber");

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    res.json({
      success: true,
      booking,
    });
  } catch (error) {
    console.error("Get Booking By ID Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= WhatsApp Monitoring & Notification Retries =================
export const retryVendorWhatsAppNotification = async (req, res) => {
  try {
    const { id } = req.params;

    let query = Booking.findById(id);
    if (typeof query?.populate === "function") {
      const popRes = query.populate("service", "title price advanceAmount");
      if (typeof popRes?.populate === "function") {
        query = popRes.populate("vendor", "name businessName email phone city location whatsappNumber whatsappOptedOut");
      } else {
        query = popRes;
      }
    }
    const booking = await query;

    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    if (booking.status !== "Pending") {
      return res.status(400).json({
        success: false,
        message: `Cannot retry vendor notification: Booking is already ${booking.status}.`,
      });
    }

    // Do not send duplicate notifications when retrying an already delivered or responded message
    if (booking.whatsappTracking?.vendorNotification?.status === "delivered") {
      return res.status(400).json({
        success: false,
        message: "Vendor notification has already been delivered. Duplicate retry prevented.",
      });
    }

    if (booking.whatsappTracking?.vendorResponse?.received) {
      return res.status(400).json({
        success: false,
        message: "Vendor has already responded to this booking request.",
      });
    }

    const now = new Date();
    const waResult = await sendVendorBookingNotification(booking, booking.vendor, booking.service);

    const prevRetryCount = booking.whatsappTracking?.vendorNotification?.retryCount || 0;
    booking.whatsappTracking.vendorNotification = {
      status: waResult.success ? "sent" : (waResult.skipped ? "skipped" : "failed"),
      messageId: waResult.messageId || booking.whatsappTracking?.vendorNotification?.messageId || "",
      sentAt: waResult.success ? now : booking.whatsappTracking?.vendorNotification?.sentAt,
      deliveredAt: null,
      readAt: null,
      error: waResult.error || "",
      recipientPhone: waResult.recipientPhone || booking.vendor?.whatsappNumber || booking.vendor?.phone || "",
      retryCount: prevRetryCount + 1,
      lastRetryAt: now,
    };

    booking.whatsappTracking.history.push({
      eventType: waResult.success ? "admin_retried_vendor_whatsapp" : "admin_retry_whatsapp_failed",
      timestamp: now,
      details: waResult.success
        ? `Admin retried vendor WhatsApp notification (Attempt #${prevRetryCount + 1})`
        : `Admin retry failed/skipped: ${waResult.error}`,
    });

    await booking.save();

    res.json({
      success: waResult.success,
      message: waResult.success
        ? "Vendor WhatsApp notification retried successfully!"
        : `Notification ${waResult.skipped ? "skipped" : "failed"}: ${waResult.error}`,
      booking,
    });
  } catch (error) {
    console.error("Retry Vendor WhatsApp Error:", error);
    res.status(500).json({ success: false, message: "Server error retrying notification" });
  }
};

export const getWhatsAppConfigStatus = async (req, res) => {
  try {
    const summary = getWhatsAppConfigSummary();
    res.json({
      success: true,
      ...summary,
      templates: Object.values(getWhatsAppTemplateCatalog()),
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= 5. SERVICES & CATEGORIES =================

export const getAllAdminServices = async (req, res) => {
  try {
    const services = await Service.find()
      .populate("vendor", "name businessName email phone city")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      services,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const deleteAdminService = async (req, res) => {
  try {
    const { id } = req.params;
    await Service.findByIdAndDelete(id);
    await Booking.deleteMany({ service: id });

    res.json({
      success: true,
      message: "Service deleted by admin",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server error" });
  }
};

// ================= 6. PAYMENTS & REVIEWS =================

const generateReceiptNumber = (paymentId) => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = String(paymentId || crypto.randomBytes(2).toString("hex"))
    .slice(-4)
    .toUpperCase();
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `VIV-RCPT-${datePart}-${suffix}${rand}`;
};

export const getAllAdminPayments = async (req, res) => {
  try {
    const { status, search } = req.query;
    const query = {};

    if (status && status !== "all" && status !== "All") {
      query.status = status;
    }

    const payments = await Payment.find(query)
      .populate("customer", "name email phone")
      .populate("vendor", "name businessName email phone")
      .populate("service", "title price category")
      .populate(
        "booking",
        "eventDate status bookingType paymentStatus customerName customerEmail customerPhone address totalAmount advanceAmount originalAdvanceAmount couponCode couponDiscount couponStatus couponExpiresAt remainingAmount"
      )
      .populate("verifiedBy", "name email")
      .populate("approvedBy", "name email")
      .populate("rejectedBy", "name email")
      .sort({ createdAt: -1 });

    let filteredPayments = payments.map((p) =>
      sanitizePaymentRecord(p, { includeScreenshotUrl: true })
    );

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      filteredPayments = filteredPayments.filter((p) => {
        const bookingId = String(p.booking?._id || p.booking || "").toLowerCase();
        const utr = String(p.utrNumber || p.transactionId || "").toLowerCase();
        const customerName = String(p.customer?.name || p.booking?.customerName || "").toLowerCase();
        const customerEmail = String(p.customer?.email || p.booking?.customerEmail || "").toLowerCase();
        const vendorName = String(p.vendor?.businessName || p.vendor?.name || "").toLowerCase();
        const serviceTitle = String(p.service?.title || "").toLowerCase();
        return (
          bookingId.includes(q) ||
          utr.includes(q) ||
          customerName.includes(q) ||
          customerEmail.includes(q) ||
          vendorName.includes(q) ||
          serviceTitle.includes(q)
        );
      });
    }

    const allPayments = await Payment.find().select("status advanceAmount amount");
    const verificationPending = allPayments.filter(
      (p) => p.status === PAYMENT_STATUSES.VERIFICATION_PENDING
    ).length;
    const paidDocs = allPayments.filter(
      (p) => p.status === PAYMENT_STATUSES.PAID || p.status === "Advance Paid"
    );
    const rejectedCount = allPayments.filter(
      (p) => p.status === PAYMENT_STATUSES.REJECTED
    ).length;
    const awaitingPayment = allPayments.filter(
      (p) => p.status === PAYMENT_STATUSES.AWAITING_PAYMENT
    ).length;
    const refundPending = allPayments.filter(
      (p) => p.status === PAYMENT_STATUSES.REFUND_PENDING
    ).length;
    const refunded = allPayments.filter(
      (p) => p.status === PAYMENT_STATUSES.REFUNDED
    ).length;
    const totalRevenue = paidDocs.reduce((acc, p) => acc + (p.advanceAmount || p.amount || 0), 0);

    res.json({
      success: true,
      payments: filteredPayments,
      stats: {
        totalTransactions: allPayments.length,
        verificationPending,
        totalPaid: paidDocs.length,
        rejectedCount,
        awaitingPayment,
        refundPending,
        refunded,
        totalRevenue,
      },
    });
  } catch (error) {
    console.error("Get All Payments Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const getAdminPaymentById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid payment ID" });
    }

    const payment = await Payment.findById(id)
      .populate("customer", "name email phone city")
      .populate("vendor", "name businessName email phone city")
      .populate("service", "title price category image")
      .populate("booking")
      .populate("verifiedBy", "name email")
      .populate("approvedBy", "name email")
      .populate("rejectedBy", "name email");

    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found" });
    }

    res.json({
      success: true,
      payment: sanitizePaymentRecord(payment, { includeScreenshotUrl: true }),
    });
  } catch (error) {
    console.error("Get Admin Payment By ID Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

export const approveAdminPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { adminNote = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid payment ID" });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found" });
    }

    if (payment.status === PAYMENT_STATUSES.PAID || payment.status === "Advance Paid") {
      return res.status(400).json({
        success: false,
        message: "Payment is already verified and marked as Paid.",
      });
    }

    if (payment.status !== PAYMENT_STATUSES.VERIFICATION_PENDING) {
      return res.status(400).json({
        success: false,
        message: `Only payments with status 'Verification Pending' can be approved (current: ${payment.status}).`,
      });
    }

    const adminUser = await User.findById(req.user.id).select("name email");
    const now = new Date();
    const previousStatus = payment.status;
    const receiptNumber = payment.receiptNumber || generateReceiptNumber(payment._id);
    const hasCoupon = Boolean(payment.couponRedemption || payment.couponCode);
    const approveAuditEntry = {
      action: "PAYMENT_APPROVED",
      performedBy: req.user.id,
      performedByRole: "admin",
      performedByName: adminUser?.name || "Admin",
      previousStatus,
      newStatus: PAYMENT_STATUSES.PAID,
      note:
        String(adminNote || "").trim() ||
        (hasCoupon
          ? `Manual UPI payment verified (Coupon ${payment.couponCode} discount ₹${payment.couponDiscount || 0} redeemed).`
          : "Manual UPI payment verified in receiving account."),
      ipAddress: req.ip || "",
      timestamp: now,
    };

    // Atomically transition Verification Pending -> Paid when connected to MongoDB
    let approvedPayment = payment;
    if (mongoose.connection?.readyState === 1 && typeof Payment.findOneAndUpdate === "function") {
      const atomicUpdated = await Payment.findOneAndUpdate(
        { _id: id, status: PAYMENT_STATUSES.VERIFICATION_PENDING },
        {
          $set: {
            status: PAYMENT_STATUSES.PAID,
            verifiedBy: req.user.id,
            verifiedAt: now,
            approvedBy: req.user.id,
            approvedAt: now,
            paidAt: now,
            paymentDate: now,
            rejectionReason: "",
            screenshotResubmissionRequested: false,
            adminNote: String(adminNote || "").trim(),
            receiptNumber,
            ...(hasCoupon ? { couponStatus: COUPON_STATUS_LABELS.REDEEMED } : {}),
          },
          $push: { auditLogs: approveAuditEntry },
        },
        { returnDocument: "after" }
      );
      if (!atomicUpdated) {
        return res.status(409).json({
          success: false,
          message: "Payment approval already processed or status changed. Please refresh.",
        });
      }
      approvedPayment = atomicUpdated;
    } else {
      payment.status = PAYMENT_STATUSES.PAID;
      payment.verifiedBy = req.user.id;
      payment.verifiedAt = now;
      payment.approvedBy = req.user.id;
      payment.approvedAt = now;
      payment.paidAt = now;
      payment.paymentDate = now;
      payment.rejectionReason = "";
      payment.screenshotResubmissionRequested = false;
      payment.adminNote = String(adminNote || "").trim();
      payment.receiptNumber = receiptNumber;
      if (hasCoupon) {
        payment.couponStatus = COUPON_STATUS_LABELS.REDEEMED;
      }
      payment.auditLogs.push(approveAuditEntry);
      await payment.save();
    }

    const booking = await Booking.findById(approvedPayment.booking)
      .populate("service", "title price category")
      .populate("vendor", "name businessName email phone");

    // Permanently redeem coupon ONLY after admin approves manual UPI payment
    let redeemedCoupon = null;
    if (hasCoupon || booking?.couponRedemption || booking?.couponCode) {
      redeemedCoupon = await finalizeCouponRedemptionOnApproval({
        booking,
        payment: approvedPayment,
        adminUserId: req.user.id,
        adminName: adminUser?.name || "Admin",
        ipAddress: req.ip || "",
      });
    }

    if (booking) {
      const effectiveTotal =
        approvedPayment.totalAmount || booking.totalAmount || booking.service?.price || 0;
      const effectiveAdvance =
        approvedPayment.advanceAmount || booking.advanceAmount || 1000;
      const effectiveDiscount = Number(
        approvedPayment.couponDiscount ?? booking.couponDiscount ?? 0
      );
      const effectiveOriginalAdvance = Number(
        approvedPayment.originalAdvanceAmount ||
          booking.originalAdvanceAmount ||
          effectiveAdvance + effectiveDiscount
      );
      const effectiveCouponCode =
        approvedPayment.couponCode || booking.couponCode || redeemedCoupon?.couponCode || "";

      // Keep booking status separate from payment status
      booking.paymentStatus = PAYMENT_STATUSES.PAID;
      booking.advancePaid = true;
      booking.paymentId = approvedPayment.utrNumber || approvedPayment.transactionId;
      booking.paymentVerifiedAt = now;
      booking.paymentRejectionReason = "";
      booking.receiptNumber = receiptNumber;
      booking.totalAmount = effectiveTotal;
      booking.originalAdvanceAmount = effectiveOriginalAdvance;
      booking.advanceAmount = effectiveAdvance;
      // Remaining balance is ALWAYS calculated from ORIGINAL advance (never penalize vendor for coupon)
      booking.remainingAmount = Math.max(0, effectiveTotal - effectiveOriginalAdvance);
      if (effectiveCouponCode) {
        booking.couponCode = effectiveCouponCode;
        booking.couponDiscount = effectiveDiscount;
        booking.couponStatus = COUPON_STATUS_LABELS.REDEEMED;
        booking.couponExpiresAt = null;
      }
      await booking.save();

      // Notify Customer
      if (booking.customer) {
        await Notification.create({
          recipient: booking.customer,
          sender: req.user.id,
          title: "Advance Payment Verified & Paid",
          message: `Your UPI advance payment of ₹${booking.advanceAmount.toLocaleString("en-IN")} (UTR: ${approvedPayment.utrNumber}) for "${booking.service?.title || "Service"}" has been verified.${effectiveCouponCode ? ` Coupon ${effectiveCouponCode} saved ₹${effectiveDiscount}!` : ""} Receipt #${receiptNumber} is ready!`,
          link: `/payment/${booking._id}`,
        });
      }

      // Notify Vendor
      if (booking.vendor?._id || booking.vendor) {
        await Notification.create({
          recipient: booking.vendor._id || booking.vendor,
          sender: booking.customer || req.user.id,
          title: "Advance Payment Verified",
          message: `Admin verified customer ${booking.customerName}'s UPI advance payment of ₹${booking.advanceAmount.toLocaleString("en-IN")} for "${booking.service?.title || "Service"}". Remaining ₹${booking.remainingAmount.toLocaleString("en-IN")} due offline.`,
          link: "/vendor/bookings",
        });
      }

      // Send email receipt notice (non-blocking)
      if (booking.customerEmail) {
        sendEmail({
          to: booking.customerEmail,
          subject: `Advance Payment Verified (${receiptNumber}) - VivahMyntra`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
              <h2 style="color: #641B2E;">Advance Payment Confirmed</h2>
              <p>Dear <strong>${booking.customerName}</strong>,</p>
              <p>Your manual UPI advance payment has been verified by our team.</p>
              <ul>
                <li><strong>Receipt No:</strong> ${receiptNumber}</li>
                <li><strong>Booking ID:</strong> #VIV-${booking._id.toString().substring(0, 8).toUpperCase()}</li>
                <li><strong>Service:</strong> ${booking.service?.title || "Wedding Service"}</li>
                <li><strong>UTR Number:</strong> ${approvedPayment.utrNumber}</li>
                ${
                  effectiveCouponCode
                    ? `<li><strong>Original Advance:</strong> ₹${effectiveOriginalAdvance.toLocaleString("en-IN")}</li>
                       <li><strong>Coupon Applied:</strong> ${effectiveCouponCode} (-₹${effectiveDiscount.toLocaleString("en-IN")})</li>`
                    : ""
                }
                <li><strong>Advance Paid:</strong> ₹${booking.advanceAmount.toLocaleString("en-IN")}</li>
                <li><strong>Remaining Balance (Offline):</strong> ₹${booking.remainingAmount.toLocaleString("en-IN")}</li>
              </ul>
              <p>You can view and print your official advance payment receipt from your VivahMyntra account.</p>
              <p>Warm regards,<br>Team VivahMyntra</p>
            </div>
          `,
        });
      }

      // Non-blocking WhatsApp notification if configured
      try {
        if (!booking.whatsappTracking) {
          booking.whatsappTracking = {
            paymentNotification: { status: "not_sent" },
            history: [],
          };
        }
        const payWaResult = await sendClientPaymentConfirmationNotification(booking, approvedPayment, booking.service);
        booking.whatsappTracking.paymentNotification = {
          status: payWaResult.success ? "sent" : payWaResult.skipped ? "skipped" : "failed",
          messageId: payWaResult.messageId || "",
          sentAt: payWaResult.success ? now : null,
          deliveredAt: null,
          readAt: null,
          error: payWaResult.error || "",
          recipientPhone: booking.customerPhone,
        };
        booking.whatsappTracking.history.push({
          eventType: payWaResult.success ? "customer_payment_whatsapp_sent" : "customer_payment_whatsapp_failed",
          timestamp: now,
          details: payWaResult.success
            ? `Sent advance payment receipt WhatsApp to ${booking.customerPhone}`
            : `Advance payment WhatsApp skipped/failed: ${payWaResult.error}`,
        });
        await booking.save();
      } catch (waErr) {
        console.error("Admin payment approval WhatsApp error:", waErr.message);
      }
    }

    res.json({
      success: true,
      message: "Payment verified and marked as Paid. Receipt generated.",
      payment: sanitizePaymentRecord(approvedPayment, { includeScreenshotUrl: true }),
      booking,
    });
  } catch (error) {
    console.error("Approve Payment Error:", error);
    res.status(500).json({ success: false, message: "Server error approving payment" });
  }
};

export const rejectAdminPayment = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid payment ID" });
    }

    const cleanReason = String(reason || "").trim();
    if (!cleanReason || cleanReason.length < 3) {
      return res.status(400).json({
        success: false,
        message: "A rejection reason (at least 3 characters) is required.",
      });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found" });
    }

    if (payment.status === PAYMENT_STATUSES.PAID || payment.status === "Advance Paid") {
      return res.status(400).json({
        success: false,
        message: "Cannot reject a payment that has already been marked as Paid.",
      });
    }

    const adminUser = await User.findById(req.user.id).select("name email");
    const now = new Date();
    const previousStatus = payment.status;

    const hasCoupon = Boolean(payment.couponRedemption || payment.couponCode);
    payment.status = PAYMENT_STATUSES.REJECTED;
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = now;
    payment.rejectedBy = req.user.id;
    payment.rejectedAt = now;
    payment.rejectionReason = cleanReason;
    payment.screenshotResubmissionRequested = false;
    if (hasCoupon) {
      payment.couponStatus = COUPON_STATUS_LABELS.RELEASED;
    }
    payment.auditLogs.push({
      action: "PAYMENT_REJECTED",
      performedBy: req.user.id,
      performedByRole: "admin",
      performedByName: adminUser?.name || "Admin",
      previousStatus,
      newStatus: PAYMENT_STATUSES.REJECTED,
      reason: cleanReason,
      ipAddress: req.ip || "",
      timestamp: now,
    });
    await payment.save();

    const booking = await Booking.findById(payment.booking).populate("service", "title");
    if (booking) {
      booking.paymentStatus = PAYMENT_STATUSES.REJECTED;
      booking.advancePaid = false;
      booking.paymentRejectionReason = cleanReason;

      // Release reserved coupon so a rejected payment does NOT consume the customer's first-time offer
      if (hasCoupon || booking.couponRedemption || booking.couponCode) {
        await releaseCouponReservation({
          booking,
          payment,
          actorId: req.user.id,
          actorRole: "admin",
          reason: `Released due to rejected payment: ${cleanReason}`,
          ipAddress: req.ip || "",
        });
      }

      await booking.save();

      if (booking.customer) {
        await Notification.create({
          recipient: booking.customer,
          sender: req.user.id,
          title: "Payment Proof Rejected",
          message: `Your payment proof for "${booking.service?.title || "Service"}" was rejected. Reason: ${cleanReason}. You can submit new payment proof.`,
          link: `/payment/${booking._id}`,
        });
      }

      if (booking.customerEmail) {
        sendEmail({
          to: booking.customerEmail,
          subject: "Payment Proof Rejected - Action Required - VivahMyntra",
          html: `
            <div style="font-family: Arial, sans-serif; padding: 20px; color: #333;">
              <h2 style="color: #be123c;">Payment Proof Rejected</h2>
              <p>Dear <strong>${booking.customerName}</strong>,</p>
              <p>Your advance payment submission (UTR: <strong>${payment.utrNumber || "N/A"}</strong>) could not be verified.</p>
              <p><strong>Reason:</strong> ${cleanReason}</p>
              <p>Please review the reason and upload a valid payment proof in your VivahMyntra booking payment page.</p>
              <p>Warm regards,<br>Team VivahMyntra</p>
            </div>
          `,
        });
      }

      try {
        await sendClientPaymentRejectedNotification(booking, cleanReason, booking.service);
      } catch (waErr) {
        console.error("Admin payment rejection WhatsApp error:", waErr.message);
      }
    }

    res.json({
      success: true,
      message: "Payment rejected. Client can now submit new payment proof.",
      payment: sanitizePaymentRecord(payment, { includeScreenshotUrl: true }),
      booking,
    });
  } catch (error) {
    console.error("Reject Payment Error:", error);
    res.status(500).json({ success: false, message: "Server error rejecting payment" });
  }
};

export const requestNewPaymentScreenshot = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid payment ID" });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found" });
    }

    if (payment.status === PAYMENT_STATUSES.PAID || payment.status === "Advance Paid") {
      return res.status(400).json({
        success: false,
        message: "Cannot request a new screenshot for an already Paid transaction.",
      });
    }

    const cleanNote =
      String(reason || "").trim() ||
      "Please upload a clearer payment screenshot showing the UTR number, paid amount, and date.";

    const adminUser = await User.findById(req.user.id).select("name email");
    const now = new Date();
    const previousStatus = payment.status;

    payment.status = PAYMENT_STATUSES.AWAITING_PAYMENT;
    payment.screenshotResubmissionRequested = true;
    payment.rejectionReason = cleanNote;
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = now;
    payment.auditLogs.push({
      action: "NEW_SCREENSHOT_REQUESTED",
      performedBy: req.user.id,
      performedByRole: "admin",
      performedByName: adminUser?.name || "Admin",
      previousStatus,
      newStatus: PAYMENT_STATUSES.AWAITING_PAYMENT,
      reason: cleanNote,
      ipAddress: req.ip || "",
      timestamp: now,
    });
    await payment.save();

    const booking = await Booking.findById(payment.booking).populate("service", "title");
    if (booking) {
      booking.paymentStatus = PAYMENT_STATUSES.AWAITING_PAYMENT;
      booking.advancePaid = false;
      booking.paymentRejectionReason = cleanNote;
      await booking.save();

      if (booking.customer) {
        await Notification.create({
          recipient: booking.customer,
          sender: req.user.id,
          title: "New Payment Screenshot Requested",
          message: `Admin requested a new screenshot for "${booking.service?.title || "Service"}": ${cleanNote}`,
          link: `/payment/${booking._id}`,
        });
      }

      try {
        await sendClientPaymentRejectedNotification(booking, cleanNote, booking.service);
      } catch (waErr) {
        console.error("Admin screenshot request WhatsApp error:", waErr.message);
      }
    }

    res.json({
      success: true,
      message: "New screenshot requested. Client has been notified to re-upload proof.",
      payment: sanitizePaymentRecord(payment, { includeScreenshotUrl: true }),
      booking,
    });
  } catch (error) {
    console.error("Request New Screenshot Error:", error);
    res.status(500).json({ success: false, message: "Server error requesting new screenshot" });
  }
};

export const updateAdminPaymentRefundStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid payment ID" });
    }

    if (
      status !== PAYMENT_STATUSES.REFUND_PENDING &&
      status !== PAYMENT_STATUSES.REFUNDED
    ) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'Refund Pending' or 'Refunded'.",
      });
    }

    const payment = await Payment.findById(id);
    if (!payment) {
      return res.status(404).json({ success: false, message: "Payment record not found" });
    }

    const adminUser = await User.findById(req.user.id).select("name email");
    const now = new Date();
    const previousStatus = payment.status;

    payment.status = status;
    payment.verifiedBy = req.user.id;
    payment.verifiedAt = now;
    payment.auditLogs.push({
      action:
        status === PAYMENT_STATUSES.REFUND_PENDING
          ? "REFUND_MARKED_PENDING"
          : "REFUND_COMPLETED",
      performedBy: req.user.id,
      performedByRole: "admin",
      performedByName: adminUser?.name || "Admin",
      previousStatus,
      newStatus: status,
      reason: String(reason || "").trim(),
      ipAddress: req.ip || "",
      timestamp: now,
    });
    await payment.save();

    const booking = await Booking.findById(payment.booking);
    if (booking) {
      booking.paymentStatus = status;
      if (status === PAYMENT_STATUSES.REFUNDED) {
        booking.advancePaid = false;
      }
      await booking.save();

      if (booking.customer) {
        await Notification.create({
          recipient: booking.customer,
          sender: req.user.id,
          title: `Payment Status Updated: ${status}`,
          message: `Your advance payment status has been updated to ${status}${reason ? ` (${reason})` : ""}.`,
          link: `/payment/${booking._id}`,
        });
      }
    }

    res.json({
      success: true,
      message: `Payment status updated to ${status}`,
      payment: sanitizePaymentRecord(payment, { includeScreenshotUrl: true }),
      booking,
    });
  } catch (error) {
    console.error("Update Refund Status Error:", error);
    res.status(500).json({ success: false, message: "Server error updating refund status" });
  }
};

export const getAllAdminReviews = async (req, res) => {
  try {
    const reviews = await Review.find()
      .populate("user", "name email")
      .populate("service", "title category")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      reviews,
    });
  } catch (error) {
    console.error("Get All Reviews Error:", error);
    res.status(500).json({ success: false, message: "Server error" });
  }
};

