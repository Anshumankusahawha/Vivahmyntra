import { calculatePaymentBreakdown, getAdvancePaymentAmount, getBusinessUpiId } from "./config/paymentConfig.js";

const runPaymentMockTests = async () => {
  console.log("=== Running In-Memory Payment Security & Logic Unit Tests ===");

  // Test 1: Advance calculation for ₹15,000 service
  const b1 = calculatePaymentBreakdown(15000);
  console.log("Test 1 (₹15,000 Service Breakdown):", b1);
  if (b1.totalAmount !== 15000 || b1.advanceAmount !== 1000 || b1.remainingAmount !== 14000) {
    throw new Error("Test 1 Failed");
  }
  console.log("✓ Test 1 Passed: Total ₹15,000 -> Advance ₹1,000, Remaining ₹14,000.");

  // Test 2: Advance calculation for ₹25,000 service
  const b2 = calculatePaymentBreakdown(25000);
  console.log("Test 2 (₹25,000 Service Breakdown):", b2);
  if (b2.totalAmount !== 25000 || b2.advanceAmount !== 1000 || b2.remainingAmount !== 24000) {
    throw new Error("Test 2 Failed");
  }
  console.log("✓ Test 2 Passed: Total ₹25,000 -> Advance ₹1,000, Remaining ₹24,000.");

  // Test 3: Business UPI ID
  const upi = getBusinessUpiId();
  console.log("Test 3 (Configured UPI ID):", upi);
  if (upi !== "6307662190@pthdfc") {
    throw new Error("Test 3 Failed");
  }
  console.log("✓ Test 3 Passed: Business UPI ID configured as 6307662190@pthdfc.");

  // Test 4: Default Advance Amount Configuration
  const adv = getAdvancePaymentAmount();
  console.log("Test 4 (Configured Advance Amount):", adv);
  if (adv !== 1000) {
    throw new Error("Test 4 Failed");
  }
  console.log("✓ Test 4 Passed: Configured Advance Amount is ₹1,000.");

  console.log("\n=============================================");
  console.log("🎉 ALL IN-MEMORY PAYMENT UNIT TESTS PASSED!");
  console.log("=============================================\n");
};

runPaymentMockTests();
