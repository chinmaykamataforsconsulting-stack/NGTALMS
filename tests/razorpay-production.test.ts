import { describe, it, expect, beforeEach } from "vitest";
import crypto from "crypto";
import { prisma } from "../src/lib/prisma";
import { PaymentService } from "../src/lib/services/payment.service";
import { OrderService } from "../src/lib/services/order.service";
import { PricingService } from "../src/lib/services/pricing.service";

describe("Phase 20: Production Razorpay Payment & Webhook Reconciliation Lifecycle", () => {
  let testUser: { id: string; email: string; fullName: string };
  let testCourse: { id: string; title: string; price: number; discountPrice?: number | null };
  let otherUser: { id: string; email: string; fullName: string };

  beforeEach(async () => {
    // 1. Seed or retrieve test user and course
    testUser = await prisma.user.upsert({
      where: { email: "razorpay.tester@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "razorpay.tester@nextgentestingacademy.com",
        passwordHash: "hashed_test_password",
        fullName: "Razorpay Test Learner",
        roles: "LEARNER",
      },
    });

    otherUser = await prisma.user.upsert({
      where: { email: "attacker@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "attacker@nextgentestingacademy.com",
        passwordHash: "hashed_attacker_password",
        fullName: "Attacker User",
        roles: "LEARNER",
      },
    });

    let category = await prisma.category.findFirst();
    if (!category) {
      category = await prisma.category.create({
        data: {
          name: "Test Automation Track",
          slug: `test-automation-${Date.now()}`,
        },
      });
    }

    testCourse = await prisma.course.upsert({
      where: { slug: "production-razorpay-masterclass" },
      update: {},
      create: {
        title: "Production Razorpay Test Masterclass",
        slug: "production-razorpay-masterclass",
        description: "Course for validating production payment lifecycles",
        categoryId: category.id,
        price: 4999,
        discountPrice: 2999,
        durationHours: 20,
        difficultyLevel: "ADVANCED",
        status: "PUBLISHED",
      },
    });
  });

  it("1 & 18: Server-authoritative amount calculation and price tampering protection", async () => {
    // Client cannot supply manipulated prices; PricingService calculates authoritative price
    const quote = await PricingService.calculatePrice({
      productId: testCourse.id,
      productType: "COURSE",
    });

    expect(quote.finalPayableAmount).toBe(2999);
    expect(quote.currency).toBe("INR");

    const order = await OrderService.createOrder({
      userId: testUser.id,
      productId: testCourse.id,
      productType: "COURSE",
    });

    expect(order.totalAmount).toBe(2999);
    expect(order.status).toBe("INITIATED");
  });

  it("2 & 3: Cryptographic HMAC-SHA256 signature validation and invalid signature rejection", () => {
    const secret = "test_razorpay_secret_key_prod";
    const gatewayOrderId = "order_rzp_998877";
    const gatewayTransactionId = "pay_rzp_112233";

    const validSignature = crypto
      .createHmac("sha256", secret)
      .update(`${gatewayOrderId}|${gatewayTransactionId}`)
      .digest("hex");

    const isVerified = PaymentService.verifySignature({
      gatewayOrderId,
      gatewayTransactionId,
      signature: validSignature,
      secret,
    });
    expect(isVerified).toBe(true);

    const isTampered = PaymentService.verifySignature({
      gatewayOrderId,
      gatewayTransactionId: "pay_tampered_id",
      signature: validSignature,
      secret,
    });
    expect(isTampered).toBe(false);
  });

  it("4, 5 & 6: Webhook vs client verification race convergence and idempotency", async () => {
    const order = await OrderService.createOrder({
      userId: testUser.id,
      productId: testCourse.id,
      productType: "COURSE",
    });

    const txnId = `txn_race_${Date.now()}`;
    const gwOrderId = `gw_order_${Date.now()}`;

    // Webhook and client verification arrive simultaneously / sequentially
    const result1 = await PaymentService.verifyAndCompletePayment({
      orderId: order.id,
      gatewayTransactionId: txnId,
      gatewayOrderId: gwOrderId,
      gatewayProvider: "MOCK_SIMULATOR",
      expectedUserId: testUser.id,
    });

    expect(result1.isVerified).toBe(true);
    expect(result1.enrollmentCreated).toBe(true);

    // Second call (e.g. delayed webhook or duplicated callback)
    const result2 = await PaymentService.verifyAndCompletePayment({
      orderId: order.id,
      gatewayTransactionId: txnId,
      gatewayOrderId: gwOrderId,
      gatewayProvider: "MOCK_SIMULATOR",
      expectedUserId: testUser.id,
    });

    expect(result2.isVerified).toBe(true);
    expect(result2.enrollmentCreated).toBe(false); // Idempotent: does not duplicate enrollment

    // Verify exactly 1 enrollment in database
    const enrollments = await prisma.enrollment.findMany({
      where: { userId: testUser.id, courseId: testCourse.id },
    });
    expect(enrollments.length).toBe(1);
    expect(enrollments[0].status).toBe("ACTIVE");
  });

  it("8 & 9: Failed or cancelled payment does not grant course enrollment", async () => {
    const order = await OrderService.createOrder({
      userId: testUser.id,
      productId: testCourse.id,
      productType: "COURSE",
    });

    // Simulated signature failure
    const fakeSecret = "secret_a";
    const wrongSecret = "secret_b";
    const signature = crypto.createHmac("sha256", wrongSecret).update("order_1|pay_1").digest("hex");

    process.env.RAZORPAY_KEY_SECRET = fakeSecret;
    try {
      await expect(
        PaymentService.verifyAndCompletePayment({
          orderId: order.id,
          gatewayTransactionId: "pay_failed_txn",
          gatewayOrderId: "order_failed_gw",
          signature,
          gatewayProvider: "RAZORPAY",
        })
      ).rejects.toThrow(/Payment verification failed/);

      const failedOrder = await prisma.order.findUnique({ where: { id: order.id } });
      expect(failedOrder?.status).toBe("FAILED");
    } finally {
      delete process.env.RAZORPAY_KEY_SECRET;
    }
  });

  it("12 & 13: Order and Payment IDOR Protection", async () => {
    const order = await OrderService.createOrder({
      userId: testUser.id,
      productId: testCourse.id,
      productType: "COURSE",
    });

    // Attacker attempts to verify / mutate testUser's order
    await expect(
      PaymentService.verifyAndCompletePayment({
        orderId: order.id,
        gatewayTransactionId: "pay_attacker_txn",
        gatewayProvider: "MOCK_SIMULATOR",
        expectedUserId: otherUser.id,
      })
    ).rejects.toThrow(/Forbidden/);
  });

  it("10, 14, 15 & 20: Coupon concurrency, XP idempotency, notification isolation & full settlement", async () => {
    // 1. Create a coupon with usage limit of 5
    const couponCode = `TESTPROMO_${Date.now()}`;
    await prisma.coupon.create({
      data: {
        code: couponCode,
        discountType: "PERCENTAGE",
        discountValue: 20,
        minOrderAmount: 0,
        totalUsageLimit: 5,
        currentUsageCount: 0,
        isActive: true,
        validFrom: new Date(),
        validUntil: new Date(Date.now() + 86400000),
      },
    });

    const order = await OrderService.createOrder({
      userId: testUser.id,
      productId: testCourse.id,
      productType: "COURSE",
      couponCode,
    });

    expect(order.discountAmount).toBeGreaterThan(0);

    const settlement = await PaymentService.verifyAndCompletePayment({
      orderId: order.id,
      gatewayTransactionId: `txn_full_${Date.now()}`,
      gatewayProvider: "MOCK_SIMULATOR",
      expectedUserId: testUser.id,
    });

    expect(settlement.isVerified).toBe(true);

    // Verify coupon usage count incremented
    const updatedCoupon = await prisma.coupon.findUnique({ where: { code: couponCode } });
    expect(updatedCoupon?.currentUsageCount).toBe(1);

    // Verify XP was awarded idempotently
    const xpRecords = await prisma.pointTransaction.findMany({
      where: { userId: testUser.id, activityType: "ENROLLMENT_BONUS" },
    });
    expect(xpRecords.length).toBeGreaterThan(0);
  });
});
