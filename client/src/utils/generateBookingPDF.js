import { jsPDF } from "jspdf";
import { LOGO_BASE64 } from "../assets/logoBase64";

/**
 * Generates and downloads a clean, professional VivahMyntra-branded Booking PDF.
 * @param {Object} booking - The full booking object from backend
 * @param {Object} currentVendor - Vendor details from auth / local storage
 */
export const generateBookingPDF = (booking, currentVendor = null) => {
  if (!booking) return;

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;

  // --- BRAND COLORS (Deep Maroon, Royal Gold, Warm Ivory) ---
  const primaryMaroon = [114, 11, 34];  // #720b22 Deep Maroon/Burgundy
  const royalGold = [197, 155, 39];     // #c59b27 Royal Gold
  const darkCharcoal = [31, 35, 40];    // #1f2328
  const mediumGray = [100, 105, 115];   // #646973
  const lightBg = [253, 251, 247];      // #fdfbf7 Warm Cream / Ivory
  const borderGray = [229, 231, 235];   // #e5e7eb
  const softMaroon = [159, 18, 57];     // #9f1239

  // --- EXTRACTED DATA ---
  const bookingId = booking._id || "N/A";
  const shortId = bookingId.length > 8 ? bookingId.substring(0, 8).toUpperCase() : bookingId;
  const bookingType = booking.bookingType || "Online";
  const bookingStatus = (booking.status || "Pending").toUpperCase();
  const isAdvancePaid =
    booking.status === "Advance Paid" ||
    booking.paymentStatus === "Advance Paid" ||
    booking.paymentStatus === "Paid" ||
    booking.advancePaid;

  const customerName = booking.customerName || "Valued Client";
  const customerEmail = booking.customerEmail || "Not Provided";
  const customerPhone = booking.customerPhone || "N/A";
  const eventAddress = booking.address || "Venue address to be confirmed";
  const customerMessage = booking.message || "No special requests mentioned.";

  const vendorName =
    booking.vendor?.businessName ||
    booking.vendor?.name ||
    currentVendor?.businessName ||
    currentVendor?.name ||
    "VivahMyntra Partner Vendor";
  const vendorEmail = booking.vendor?.email || currentVendor?.email || "vendor@vivahmyntra.com";
  const vendorPhone = booking.vendor?.phone || currentVendor?.phone || "N/A";

  const serviceTitle = booking.service?.title || "Wedding Service Package";
  const serviceCategory = booking.service?.category || "Wedding Services";

  const totalPrice = Number(booking.totalAmount || booking.service?.price || 0);
  const couponCode = booking.couponCode || "";
  const couponDiscount = Number(booking.couponDiscount || 0);
  const hasCoupon = Boolean(couponCode && couponDiscount > 0);
  const advanceAmount = Number(
    booking.advanceAmount || (isAdvancePaid ? (totalPrice > 0 ? Math.min(totalPrice, 1000) : 1000) : 0)
  );
  const originalAdvanceAmount = Number(
    booking.originalAdvanceAmount ||
      (hasCoupon ? advanceAmount + couponDiscount : advanceAmount)
  );
  const remainingAmount = Number(
    booking.remainingAmount !== undefined
      ? booking.remainingAmount
      : Math.max(0, totalPrice - originalAdvanceAmount)
  );
  const paymentStatus = (booking.paymentStatus || (isAdvancePaid ? "Advance Paid" : "Unpaid")).toUpperCase();
  const paymentId = booking.paymentId || (booking.paymentType === "Cash" ? "Cash on Hand" : "N/A");

  const eventDateFormatted = booking.eventDate
    ? new Date(booking.eventDate).toLocaleDateString("en-IN", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Date not specified";

  const creationDateFormatted = booking.createdAt
    ? new Date(booking.createdAt).toLocaleDateString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "N/A";

  // --- 1. HEADER BANNER ---
  doc.setFillColor(...primaryMaroon);
  doc.rect(0, 0, pageWidth, 28, "F");

  // Gold accent line
  doc.setFillColor(...royalGold);
  doc.rect(0, 27, pageWidth, 1.5, "F");

  // Circular VivahMyntra Logo Image
  try {
    if (LOGO_BASE64) {
      doc.addImage(LOGO_BASE64, "PNG", margin, 4, 20, 20);
    }
  } catch (err) {
    console.warn("Logo embed in PDF failed:", err);
  }

  // VivahMyntra Brand Logo / Title & Tagline
  const textLeft = margin + 23;
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("VivahMyntra", textLeft, 12);

  doc.setFont("helvetica", "italic");
  doc.setFontSize(8.5);
  doc.setTextColor(245, 215, 140); // Goldish cream
  doc.text("Your Wedding, Our Services", textLeft, 17);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(240, 230, 235);
  doc.text("OFFICIAL WEDDING BOOKING CONFIRMATION & VOUCHER", textLeft, 22);

  // Right Header Info
  doc.setFontSize(8);
  doc.setTextColor(255, 255, 255);
  doc.text(`Booking Ref: #${shortId}`, pageWidth - margin, 11, { align: "right" });
  doc.setFontSize(7.5);
  doc.setTextColor(230, 230, 230);
  doc.text(`Issued: ${creationDateFormatted}`, pageWidth - margin, 16, { align: "right" });
  doc.text(`Type: ${bookingType} Booking`, pageWidth - margin, 21, { align: "right" });

  let curY = 33;

  // --- 2. STATUS & SUMMARY BANNER ---
  const isAccepted = booking.status === "Accepted" || isAdvancePaid;
  doc.setFillColor(isAccepted ? 240 : 254, isAccepted ? 253 : 243, isAccepted ? 244 : 199);
  doc.setDrawColor(isAccepted ? 16 : 245, isAccepted ? 185 : 158, isAccepted ? 129 : 11);
  doc.roundedRect(margin, curY, contentWidth, 14, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  if (isAccepted) {
    doc.setTextColor(6, 95, 70);
    doc.text(`✓ BOOKING CONFIRMED & RESERVED [STATUS: ${bookingStatus}]`, margin + 5, curY + 6.5);
  } else {
    doc.setTextColor(146, 64, 14);
    doc.text(`⏳ BOOKING STATUS: ${bookingStatus}`, margin + 5, curY + 6.5);
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...mediumGray);
  doc.text(
    isAdvancePaid
      ? "Online Advance Payment Received. The selected date is locked on the VivahMyntra platform."
      : "Payment pending or scheduled for offline collection as per agreement.",
    margin + 5,
    curY + 11
  );

  curY += 18;

  // --- 3. TWO-COLUMN: CLIENT & VENDOR DETAILS ---
  const colWidth = (contentWidth - 6) / 2;
  const col1X = margin;
  const col2X = margin + colWidth + 6;

  // Left Box: Customer Details
  doc.setFillColor(...lightBg);
  doc.setDrawColor(...borderGray);
  doc.roundedRect(col1X, curY, colWidth, 42, 3, 3, "FD");

  doc.setFillColor(...primaryMaroon);
  doc.rect(col1X + 4, curY + 4, 3, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...primaryMaroon);
  doc.text("CLIENT / COUPLE DETAILS", col1X + 10, curY + 11);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...darkCharcoal);
  doc.text(customerName, col1X + 4, curY + 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...mediumGray);
  doc.text(`Phone: ${customerPhone}`, col1X + 4, curY + 26);
  doc.text(`Email: ${customerEmail}`, col1X + 4, curY + 31);
  const cityShort = booking.city ? `City: ${booking.city}` : "Location: As per venue";
  doc.text(cityShort, col1X + 4, curY + 36);

  // Right Box: Vendor Details
  doc.setFillColor(...lightBg);
  doc.setDrawColor(...borderGray);
  doc.roundedRect(col2X, curY, colWidth, 42, 3, 3, "FD");

  doc.setFillColor(...royalGold);
  doc.rect(col2X + 4, curY + 4, 3, 10, "F");
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...primaryMaroon);
  doc.text("VENDOR DETAILS", col2X + 10, curY + 11);

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...darkCharcoal);
  doc.text(vendorName, col2X + 4, curY + 20);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...mediumGray);
  doc.text(`Phone: ${vendorPhone}`, col2X + 4, curY + 26);
  doc.text(`Email: ${vendorEmail}`, col2X + 4, curY + 31);
  doc.text("Platform: VivahMyntra Verified Partner", col2X + 4, curY + 36);

  curY += 48;

  // --- 4. EVENT & SERVICE SPECIFICATIONS ---
  doc.setFillColor(...lightBg);
  doc.setDrawColor(...borderGray);
  doc.roundedRect(margin, curY, contentWidth, 36, 3, 3, "FD");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...primaryMaroon);
  doc.text("EVENT & SERVICE SPECIFICATIONS", margin + 4, curY + 7);

  doc.setDrawColor(...borderGray);
  doc.line(margin + 4, curY + 9, pageWidth - margin - 4, curY + 9);

  // Service Name & Category
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8.5);
  doc.setTextColor(...darkCharcoal);
  doc.text("Service Package:", margin + 4, curY + 16);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...softMaroon);
  doc.text(`${serviceTitle} (${serviceCategory})`, margin + 35, curY + 16);

  // Scheduled Date
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...darkCharcoal);
  doc.text("Scheduled Date:", margin + 4, curY + 22);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...primaryMaroon);
  doc.text(eventDateFormatted, margin + 35, curY + 22);

  // Venue Address
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...darkCharcoal);
  doc.text("Venue Address:", margin + 4, curY + 28);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(...mediumGray);
  const venueSplit = doc.splitTextToSize(eventAddress, contentWidth - 40);
  doc.text(venueSplit[0] || "N/A", margin + 35, curY + 28);

  // Customer Note
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...darkCharcoal);
  doc.text("Instructions:", margin + 4, curY + 33);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(...mediumGray);
  const msgSplit = doc.splitTextToSize(customerMessage, contentWidth - 40);
  doc.text(msgSplit[0] || "None", margin + 35, curY + 33);

  curY += 42;

  // --- 5. SELECTED SERVICE OPTIONS (if any) ---
  if (booking.selectedOptions && booking.selectedOptions.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...primaryMaroon);
    doc.text("SELECTED SERVICE CUSTOMIZATIONS & ADD-ONS", margin, curY);
    curY += 4;

    booking.selectedOptions.forEach((opt, idx) => {
      doc.setFillColor(255, 255, 255);
      doc.setDrawColor(...borderGray);
      doc.rect(margin, curY, contentWidth, 8, "FD");

      doc.setFont("helvetica", "bold");
      doc.setFontSize(8);
      doc.setTextColor(...darkCharcoal);
      doc.text(`${idx + 1}. ${opt.name}`, margin + 4, curY + 5.5);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(...softMaroon);
      doc.text(`+ ₹${Number(opt.price || 0).toLocaleString("en-IN")}`, pageWidth - margin - 4, curY + 5.5, { align: "right" });

      curY += 9;
    });

    curY += 3;
  }

  // --- 6. FINANCIAL & PAYMENT BREAKDOWN TABLE ---
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...primaryMaroon);
  doc.text("FINANCIAL & PAYMENT BREAKDOWN", margin, curY);

  curY += 4;

  // Table Header
  doc.setFillColor(...primaryMaroon);
  doc.rect(margin, curY, contentWidth, 7, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.text("DESCRIPTION", margin + 4, curY + 5);
  doc.text("TRANSACTION DETAILS", margin + 85, curY + 5);
  doc.text("AMOUNT (INR)", pageWidth - margin - 4, curY + 5, { align: "right" });

  curY += 7;

  // Table Rows
  const rows = [
    {
      desc: "Total Agreed Service Amount",
      detail: `Payment Mode: ${booking.paymentType || (bookingType === "Offline" ? "Direct" : "Online Gateway")}`,
      amount: `₹${totalPrice.toLocaleString("en-IN")}`,
      isBold: false,
    },
    {
      desc: "Advance Booking Deposit Paid",
      detail: `Txn ID: ${paymentId}`,
      amount: `₹${advanceAmount.toLocaleString("en-IN")}`,
      isBold: false,
      isGreen: isAdvancePaid,
    },
    {
      desc: "Remaining Balance Due at Event",
      detail: `Status: ${paymentStatus}`,
      amount: `₹${remainingAmount.toLocaleString("en-IN")}`,
      isBold: true,
    },
  ];

  rows.forEach((r, idx) => {
    doc.setFillColor(idx % 2 === 0 ? 255 : 253, idx % 2 === 0 ? 255 : 251, idx % 2 === 0 ? 255 : 247);
    doc.setDrawColor(...borderGray);
    doc.rect(margin, curY, contentWidth, 8, "FD");

    doc.setFont("helvetica", r.isBold ? "bold" : "normal");
    doc.setFontSize(8);
    doc.setTextColor(...darkCharcoal);
    doc.text(r.desc, margin + 4, curY + 5.5);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...mediumGray);
    doc.text(r.detail, margin + 85, curY + 5.5);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    if (r.isGreen) {
      doc.setTextColor(16, 140, 90);
    } else {
      doc.setTextColor(...darkCharcoal);
    }
    doc.text(r.amount, pageWidth - margin - 4, curY + 5.5, { align: "right" });

    curY += 8;
  });

  curY += 8;

  // --- 7. VERIFICATION STAMP & SIGNATURE SECTION ---
  doc.setDrawColor(...borderGray);
  doc.roundedRect(margin, curY, contentWidth, 24, 3, 3);

  // Left Verification Badge
  doc.setFont("helvetica", "bold");
  doc.setFontSize(8);
  doc.setTextColor(...primaryMaroon);
  doc.text("VERIFIED BY VIVAHMYNTRA PLATFORM", margin + 6, curY + 7);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(...mediumGray);
  doc.text("• This voucher is an authentic booking record generated by VivahMyntra.", margin + 6, curY + 12);
  doc.text("• The vendor has reserved the specified date in their official availability calendar.", margin + 6, curY + 17);
  doc.text("• For inquiries or dispute resolution, contact support@vivahmyntra.com.", margin + 6, curY + 21);

  // Right Signatures
  const sigX = pageWidth - margin - 60;
  doc.setDrawColor(180, 180, 180);
  doc.line(sigX, curY + 15, sigX + 54, curY + 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(...mediumGray);
  doc.text("Authorized Signature & Seal", sigX + 27, curY + 19, { align: "center" });

  // --- 8. FOOTER ---
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7);
  doc.setTextColor(156, 163, 175);
  doc.text(
    "VivahMyntra – Your Wedding, Our Services • Official Customer Record • www.vivahmyntra.com",
    pageWidth / 2,
    pageHeight - 6,
    { align: "center" }
  );

  // --- DOWNLOAD ACTION ---
  const safeCustomerName = customerName.replace(/[^a-zA-Z0-9]/g, "_");
  doc.save(`VivahMyntra_Booking_${safeCustomerName}_${shortId}.pdf`);
};
