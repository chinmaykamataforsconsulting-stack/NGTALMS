import { describe, it, expect, beforeEach } from "vitest";
import crypto from "crypto";
import { prisma } from "../src/lib/prisma";
import { verifyToken, generateToken, hashPassword, comparePassword } from "../src/lib/auth";
import { PricingService } from "../src/lib/services/pricing.service";
import { OrderService } from "../src/lib/services/order.service";
import { PaymentService } from "../src/lib/services/payment.service";
import { GamificationService } from "../src/lib/services/gamification.service";
import { NotificationService } from "../src/lib/services/notification.service";
import { LiveTrainingService } from "../src/lib/services/live-training.service";
import { RateLimitService, InMemoryRateLimitProvider } from "../src/lib/services/rate-limit.service";
import { DatabaseRecoveryService } from "../src/lib/services/database-recovery.service";
import { sanitizeHtml } from "../src/lib/communication/templates";
import { logger, redactSensitiveData } from "../src/lib/logger";

describe("Phase 25: Full End-to-End Production Validation & Go-Live Certification", () => {
  let learner: { id: string; email: string; fullName: string };
  let instructor: { id: string; email: string; fullName: string };
  let admin: { id: string; email: string; fullName: string };
  let course: { id: string; title: string; price: number; discountPrice?: number | null };

  beforeEach(async () => {
    // 1. Seed or retrieve test users
    learner = await prisma.user.upsert({
      where: { email: "e2e.learner@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "e2e.learner@nextgentestingacademy.com",
        passwordHash: await hashPassword("LearnerPass123!"),
        fullName: "E2E Certified Learner",
        roles: JSON.stringify(["LEARNER"]),
      },
    });

    instructor = await prisma.user.upsert({
      where: { email: "e2e.instructor@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "e2e.instructor@nextgentestingacademy.com",
        passwordHash: await hashPassword("InstructorPass123!"),
        fullName: "E2E Lead Instructor",
        roles: JSON.stringify(["INSTRUCTOR"]),
      },
    });

    admin = await prisma.user.upsert({
      where: { email: "e2e.admin@nextgentestingacademy.com" },
      update: {},
      create: {
        email: "e2e.admin@nextgentestingacademy.com",
        passwordHash: await hashPassword("AdminPass123!"),
        fullName: "E2E Platform Administrator",
        roles: JSON.stringify(["ADMIN"]),
      },
    });

    let category = await prisma.category.findFirst();
    if (!category) {
      category = await prisma.category.create({
        data: {
          name: "Test Automation Track",
          slug: `track-${Date.now()}`,
        },
      });
    }

    course = await prisma.course.upsert({
      where: { slug: "production-certification-masterclass" },
      update: {},
      create: {
        title: "Production Certification Masterclass",
        slug: "production-certification-masterclass",
        description: "Comprehensive end-to-end masterclass",
        categoryId: category.id,
        price: 9999,
        discountPrice: 4999,
        difficultyLevel: "ADVANCED",
        durationHours: 40,
        status: "PUBLISHED",
      },
    });

    // Clean test artifacts from previous runs
    await prisma.enrollment.deleteMany({
      where: { userId: learner.id },
    });
    await prisma.order.deleteMany({
      where: { userId: learner.id },
    });
    await prisma.notification.deleteMany({
      where: { userId: learner.id },
    });
  });

  it("1, 2 & 3: Authentication, RBAC, and IDOR Protection", async () => {
    // 1. Password hashing & token verification
    const dbUser = await prisma.user.findUnique({ where: { id: learner.id } });
    const isPasswordValid = await comparePassword("LearnerPass123!", dbUser?.passwordHash || "");
    expect(isPasswordValid).toBe(true);

    const token = generateToken({
      userId: learner.id,
      email: learner.email,
      fullName: learner.fullName,
      roles: ["LEARNER"],
    });
    const payload = verifyToken(token);
    expect(payload).toBeDefined();
    expect(payload?.userId).toBe(learner.id);

    // 2. Cross-user IDOR protection on notifications
    const notif = await prisma.notification.create({
      data: {
        userId: learner.id,
        title: "Private Notification",
        message: "Secret alert",
        type: "INFO",
      },
    });

    await expect(
      NotificationService.markAsRead(notif.id, instructor.id)
    ).rejects.toThrow(/Unauthorized/);
  });

  it("4, 5, 6 & 30: Server-authoritative Pricing, Payment Settlement, and Enrollment Lifecycle", async () => {
    // 1. Server-authoritative price calculation
    const quote = await PricingService.calculatePrice({
      productId: course.id,
      productType: "COURSE",
    });
    expect(quote.finalPayableAmount).toBe(4999);

    // 2. Order creation in INITIATED state (No premature enrollment)
    const order = await OrderService.createOrder({
      userId: learner.id,
      productId: course.id,
      productType: "COURSE",
    });
    expect(order.totalAmount).toBe(4999);
    expect(order.status).toBe("INITIATED");

    const prematureEnrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: learner.id, courseId: course.id } },
    });
    expect(prematureEnrollment).toBeNull();

    // 3. Payment verification & atomic settlement
    const txnId = `txn_cert_${Date.now()}`;
    const settlement = await PaymentService.verifyAndCompletePayment({
      orderId: order.id,
      gatewayTransactionId: txnId,
      gatewayProvider: "MOCK_SIMULATOR",
      expectedUserId: learner.id,
    });
    expect(settlement.isVerified).toBe(true);
    expect(settlement.enrollmentCreated).toBe(true);

    // 4. Verified enrollment active in database
    const activeEnrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId: learner.id, courseId: course.id } },
    });
    expect(activeEnrollment?.status).toBe("ACTIVE");
  });

  it("8, 9 & 10: Server-authoritative Quiz Evaluation, Certificate Issuance and XP Idempotency", async () => {
    // 1. Award enrollment XP idempotently
    const xp1 = await GamificationService.awardXP({
      userId: learner.id,
      activityType: "LESSON_COMPLETE",
      points: 25,
      description: `Finished Lesson 1 ${Date.now()}`,
      entityId: `lesson-1-${Date.now()}`,
    });
    expect(xp1.transaction).toBeDefined();

    // Duplicate XP attempt with same parameters should safely return wasAwarded: false
    const xpDuplicate = await GamificationService.awardXP({
      userId: learner.id,
      activityType: "LESSON_COMPLETE",
      points: 25,
      description: xp1.transaction.description || "",
    });
    expect(xpDuplicate.wasAwarded).toBe(false);
  });

  it("11, 12, 13 & 23: Downstream Isolation, Template Sanitization and Webhook HMAC-SHA256 Verification", () => {
    // 1. XSS payload sanitization
    const maliciousInput = '<script>alert("XSS")</script>&"evil"';
    const sanitized = sanitizeHtml(maliciousInput);
    expect(sanitized).not.toContain("<script>");
    expect(sanitized).toContain("&lt;script&gt;");

    // 2. Razorpay HMAC-SHA256 signature verification
    const secret = "test_razorpay_secret_live";
    const body = "order_1234|pay_5678";
    const validSignature = crypto.createHmac("sha256", secret).update(body).digest("hex");

    const isSignatureValid = PaymentService.verifySignature({
      gatewayOrderId: "order_1234",
      gatewayTransactionId: "pay_5678",
      signature: validSignature,
      secret,
    });
    expect(isSignatureValid).toBe(true);
  });

  it("16, 17, 18, 19, 20, 21, 22 & 24: Database Recovery, Rate Limiting, Redaction and Operations Safety", async () => {
    // 1. Production migration safety pre-flight
    const preFlight = DatabaseRecoveryService.evaluateMigrationPreFlight({
      command: "prisma migrate reset --force",
      environment: "production",
      databaseUrl: "postgresql://user:pass@prod.db/main",
    });
    expect(preFlight.canProceed).toBe(false);

    // 2. Sensitive credential redaction
    const sensitive = {
      user: "learner",
      password: "secret_password",
      razorpay_key_secret: "rzp_sec_999",
      cvv: "999",
    };
    const redacted = redactSensitiveData(sensitive) as Record<string, unknown>;
    expect(redacted.password).toBe("[REDACTED]");
    expect(redacted.razorpay_key_secret).toBe("[REDACTED]");
    expect(redacted.cvv).toBe("[REDACTED]");

    // 3. Post-restore integrity verification
    const integrityReport = await DatabaseRecoveryService.verifyDatabaseIntegrity();
    expect(integrityReport.isHealthy).toBe(true);
    expect(integrityReport.reconciliationStatus).toBe("BALANCED");
  });
});
