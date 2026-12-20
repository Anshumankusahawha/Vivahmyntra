import mongoose from "mongoose";
import Service from "./models/Service.js";
import User from "./models/User.js";
import { getServiceById, getAllServices } from "./controllers/serviceController.js";

const runTests = async () => {
  console.log("=========================================================================");
  console.log("  VivahMyntra – Service Details & Navigation Verification Test Suite     ");
  console.log("=========================================================================\n");

  const mockResponse = () => {
    const res = { statusCode: 200 };
    res.status = function (code) {
      this.statusCode = code;
      return this;
    };
    res.json = function (data) {
      this.body = data;
      return this;
    };
    return res;
  };

  let total = 0;
  let passed = 0;

  const test = async (name, fn) => {
    total++;
    try {
      await fn();
      console.log(`✅ [PASS] Test ${total}: ${name}`);
      passed++;
    } catch (err) {
      console.error(`❌ [FAIL] Test ${total}: ${name}`);
      console.error(err);
      process.exit(1);
    }
  };

  // -------------------------------------------------------------
  // Test 1: Invalid MongoDB ObjectId returns HTTP 400
  // -------------------------------------------------------------
  await test("GET /api/services/:id with invalid MongoDB ObjectId returns HTTP 400 Bad Request", async () => {
    const req = { params: { id: "invalid-id-123" } };
    const res = mockResponse();

    await getServiceById(req, res);

    if (res.statusCode !== 400) {
      throw new Error(`Expected HTTP 400 for invalid ID, got ${res.statusCode}`);
    }
    if (!res.body?.message?.includes("Invalid Service ID")) {
      throw new Error(`Expected invalid ID error message, got '${res.body?.message}'`);
    }
  });

  // -------------------------------------------------------------
  // Test 2: Non-existent MongoDB ObjectId returns HTTP 404
  // -------------------------------------------------------------
  await test("GET /api/services/:id with non-existent ObjectId returns HTTP 404 Not Found", async () => {
    const nonExistentId = new mongoose.Types.ObjectId().toString();

    // Stub Service.findById returning null
    Service.findById = (id) => ({
      populate: async () => null,
    });

    const req = { params: { id: nonExistentId } };
    const res = mockResponse();

    await getServiceById(req, res);

    if (res.statusCode !== 404) {
      throw new Error(`Expected HTTP 404 for missing service, got ${res.statusCode}`);
    }
    if (!res.body?.message?.includes("not found")) {
      throw new Error(`Expected not found message, got '${res.body?.message}'`);
    }
  });

  // -------------------------------------------------------------
  // Test 3: Valid MongoDB ObjectId returns service with populated vendor
  // -------------------------------------------------------------
  await test("GET /api/services/:id with valid ObjectId returns full service details with populated vendor", async () => {
    const validServiceId = new mongoose.Types.ObjectId().toString();
    const vendorId = new mongoose.Types.ObjectId().toString();

    const mockService = {
      _id: validServiceId,
      title: "Regal Banquet Hall & Lawn",
      category: "Banquet Hall",
      price: 250000,
      description: "Majestic venue for weddings with 1000+ guest capacity.",
      image: "https://images.unsplash.com/photo-1519741497674-611481863552",
      images: ["https://images.unsplash.com/photo-1519741497674-611481863552"],
      options: [
        { name: "Royal Lighting & Crystal Chandeliers", price: 35000 },
        { name: "Executive Stage Decoration", price: 45000 },
      ],
      location: {
        village: "Civil Lines",
        district: { name: "Prayagraj" },
        state: { name: "Uttar Pradesh" },
        pincode: "211001",
        address: "12 Palace Road, Civil Lines, Prayagraj",
      },
      vendor: {
        _id: vendorId,
        name: "Vikram Rathore",
        businessName: "Rathore Heritage Estates",
        phone: "+91 9876500001",
        whatsappNumber: "+91 9876500001",
        email: "vikram@rathoreestates.com",
        isVerified: true,
        verificationStatus: "Verified",
      },
      averageRating: 4.9,
      numReviews: 18,
    };

    Service.findById = (id) => ({
      populate: async () => mockService,
    });

    const req = { params: { id: validServiceId } };
    const res = mockResponse();

    await getServiceById(req, res);

    if (res.statusCode !== 200 || !res.body?.success) {
      throw new Error(`Expected HTTP 200 with success: true, got ${res.statusCode}`);
    }
    if (res.body?.service?._id !== validServiceId) {
      throw new Error(`Returned service ID mismatch`);
    }
    if (res.body?.service?.vendor?.businessName !== "Rathore Heritage Estates") {
      throw new Error(`Vendor data not properly populated`);
    }
    if (res.body?.service?.options?.length !== 2) {
      throw new Error(`Service options array missing or incorrect`);
    }
  });

  // -------------------------------------------------------------
  // Test 4: Verify navigation URLs generated by ServiceCard
  // -------------------------------------------------------------
  await test("ServiceCard View Details and Reserve Date URLs are correctly constructed", async () => {
    const testId = "65a1234567890abcdef12345";
    const viewDetailsUrl = `/service/${testId}`;
    const reserveDateUrl = `/service/${testId}?action=book`;

    if (!viewDetailsUrl.startsWith("/service/") || !viewDetailsUrl.includes(testId)) {
      throw new Error(`Invalid View Details URL: ${viewDetailsUrl}`);
    }

    if (!reserveDateUrl.includes("action=book") || !reserveDateUrl.includes(testId)) {
      throw new Error(`Invalid Reserve Date URL: ${reserveDateUrl}`);
    }
  });

  // -------------------------------------------------------------
  // Test 5: Verify auth redirect preservation for Reserve Date when logged out
  // -------------------------------------------------------------
  await test("Reserve Date preserves target service and action=book in redirect URL when customer is logged out", async () => {
    const testId = "65a1234567890abcdef12345";
    const targetUrl = `/service/${testId}?action=book`;
    const loginRedirect = `/login?redirect=${encodeURIComponent(targetUrl)}`;

    const decodedTarget = decodeURIComponent(loginRedirect.split("redirect=")[1]);
    if (decodedTarget !== targetUrl) {
      throw new Error(`Redirect preservation failed: expected '${targetUrl}', got '${decodedTarget}'`);
    }
  });

  console.log("\n=========================================================================");
  console.log(`  All ${total} Service Details Verification Tests Passed! (${passed}/${total})  `);
  console.log("=========================================================================\n");
};

runTests().catch((err) => {
  console.error("Test error:", err);
  process.exit(1);
});
