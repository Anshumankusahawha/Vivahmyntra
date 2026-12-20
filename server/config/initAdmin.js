import User from "../models/User.js";
import bcrypt from "bcryptjs";

export const initializeAdminAccount = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      console.log("⚠️ [ADMIN INIT]: ADMIN_EMAIL or ADMIN_PASSWORD missing in server environment file (.env).");
      return;
    }

    const normalizedEmail = adminEmail.trim().toLowerCase();

    // Check if Admin exists by email or role
    let adminUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { role: "admin" }],
    });

    if (!adminUser) {
      const hashedPassword = await bcrypt.hash(adminPassword, 10);
      adminUser = await User.create({
        name: "System Admin",
        email: normalizedEmail,
        phone: "+919999999999",
        password: hashedPassword,
        role: "admin",
        isVerified: true,
        verificationStatus: "Verified",
        vendorStatus: "Approved",
      });
      console.log(`✅ [ADMIN INIT SUCCESS]: Admin account created for email '${normalizedEmail}' with role 'admin'.`);
    } else {
      // Ensure email, role, and password hash are up-to-date
      let needsSave = false;
      if (adminUser.email !== normalizedEmail) {
        adminUser.email = normalizedEmail;
        needsSave = true;
      }
      if (adminUser.role !== "admin") {
        adminUser.role = "admin";
        needsSave = true;
      }

      // Check if password hash matches current env password
      const isPasswordSame = await bcrypt.compare(adminPassword, adminUser.password);
      if (!isPasswordSame) {
        adminUser.password = await bcrypt.hash(adminPassword, 10);
        needsSave = true;
      }

      if (needsSave) {
        await adminUser.save();
        console.log(`✅ [ADMIN INIT UPDATED]: Admin credentials synchronized for '${normalizedEmail}'.`);
      } else {
        console.log(`ℹ️ [ADMIN INIT EXISTS]: Admin account '${normalizedEmail}' is active and verified.`);
      }
    }
  } catch (error) {
    console.error("🔥 [ADMIN INIT ERROR]:", error.message);
  }
};
