import nodemailer from "nodemailer";

export const sendEmail = async ({ to, subject, html, text }) => {
  try {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;

    if (!user || !pass) {
      console.log("📧 [Email Simulation Mode]:");
      console.log(`To: ${to}`);
      console.log(`Subject: ${subject}`);
      console.log(`Content Preview: ${text || html.replace(/<[^>]*>?/gm, "").substring(0, 100)}...`);
      return true;
    }

    const transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: {
        user,
        pass,
      },
    });

    const info = await transporter.sendMail({
      from: `"VivahMyntra" <${user}>`,
      to,
      subject,
      text: text || html.replace(/<[^>]*>?/gm, ""),
      html,
    });

    console.log("✉️ Email sent successfully:", info.messageId);
    return true;
  } catch (error) {
    console.error("❌ Email send error:", error.message);
    // Don't crash application if email fails
    return false;
  }
};
