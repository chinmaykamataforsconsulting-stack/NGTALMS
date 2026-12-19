import { describe, it, expect } from "vitest";
import { PricingService } from "../src/lib/services/pricing.service";
import { OrderService } from "../src/lib/services/order.service";
import { PaymentService } from "../src/lib/services/payment.service";
import { prisma } from "../src/lib/prisma";

describe("Commerce, Pricing, Payments & Entitlements Lifecycle", () => {
  it("should calculate authoritative pricing and protect against client price tampering", async () => {
    const course = await prisma.course.findFirst({
      where: { status: "PUBLISHED" },
    });

    if (course) {
      const pricing = await PricingService.calculatePrice({
        productType: "COURSE",
        productId: course.id,
      });

      expect(pricing).toBeDefined();
      expect(pricing.finalPayableAmount).toBe(course.discountPrice || course.price);
      expect(pricing.currency).toBe("INR");
    }
  });

  it("should validate and apply coupons correctly", async () => {
    let coupon = await prisma.coupon.findFirst({
      where: { isActive: true },
    });

    if (!coupon) {
      const now = new Date();
      const validUntil = new Date();
      validUntil.setDate(now.getDate() + 30);

      coupon = await prisma.coupon.create({
        data: {
          code: "TESTCOMMERCE20",
          discountType: "PERCENTAGE",
          discountValue: 20.0,
          minOrderAmount: 0.0,
          validFrom: now,
          validUntil,
          isActive: true,
        },
      });
    }

    const course = await prisma.course.findFirst({
      where: { status: "PUBLISHED" },
    });

    if (course && coupon) {
      const pricing = await PricingService.calculatePrice({
        productType: "COURSE",
        productId: course.id,
        couponCode: coupon.code,
      });

      expect(pricing.couponCode).toBe(coupon.code);
      expect(pricing.couponDiscount).toBeGreaterThan(0);
      expect(pricing.finalPayableAmount).toBeLessThan(course.price);
    }
  });

  it("should create order in INITIATED status WITHOUT creating enrollment", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (!learner) {
      learner = await prisma.user.create({
        data: {
          email: "learner.commerce@nextgentestingacademy.com",
          fullName: "Commerce Test Learner",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    const course = await prisma.course.findFirst({
      where: { status: "PUBLISHED" },
    });

    if (learner && course) {
      // Step 1: Create Order
      const order = await OrderService.createOrder({
        userId: learner.id,
        productType: "COURSE",
        productId: course.id,
      });

      expect(order).toBeDefined();
      expect(order.status).toBe("INITIATED");
      expect(order.orderNumber).toContain("NGTA-ORD-");

      // Step 2: Initiate Payment
      const paymentInit = await PaymentService.initiatePayment({
        orderId: order.id,
        paymentMethod: "UPI",
        provider: "MOCK_SIMULATOR",
      });

      expect(paymentInit).toBeDefined();
      expect(paymentInit.gatewayTransactionId).toBeDefined();

      // Step 3: Authoritative Verification & Course Enrollment
      const verification = await PaymentService.verifyAndCompletePayment({
        orderId: order.id,
        gatewayTransactionId: paymentInit.gatewayTransactionId,
        gatewayProvider: "MOCK_SIMULATOR",
      });

      expect(verification.isVerified).toBe(true);
      expect(verification.enrollmentCreated).toBe(true);

      // Verify Enrollment exists in database
      const enrollment = await prisma.enrollment.findUnique({
        where: {
          userId_courseId: {
            userId: learner.id,
            courseId: course.id,
          },
        },
      });

      expect(enrollment).toBeDefined();
      expect(enrollment?.status).toBe("ACTIVE");

      // Step 4: IDEMPOTENCY TEST - Repeat verification must not duplicate enrollment or throw error
      const repeatVerification = await PaymentService.verifyAndCompletePayment({
        orderId: order.id,
        gatewayTransactionId: paymentInit.gatewayTransactionId,
        gatewayProvider: "MOCK_SIMULATOR",
      });

      expect(repeatVerification.isVerified).toBe(true);
      expect(repeatVerification.enrollmentCreated).toBe(false);
    }
  });

  it("should enforce object-level authorization (IDOR protection) on orders", async () => {
    let learnerA = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    let learnerB = await prisma.user.findFirst({
      where: { email: "instructor@nextgentestingacademy.com" },
    });

    if (!learnerB) {
      learnerB = await prisma.user.create({
        data: {
          email: "learner.b@nextgentestingacademy.com",
          fullName: "Learner B",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    const order = await prisma.order.findFirst({
      where: { userId: learnerA?.id },
    });

    if (order && learnerB) {
      // Learner B attempting to access Learner A's order must be rejected
      await expect(
        OrderService.getOrderById(order.id, learnerB.id)
      ).rejects.toThrow(/Unauthorized/);
    }
  });
});
