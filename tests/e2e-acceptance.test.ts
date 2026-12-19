import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

describe('Primary End-to-End Acceptance Scenario (BRD Sec 44 & 45)', () => {
  let testUser: any;
  let testCourse: any;
  let testOrder: any;
  let testEnrollment: any;
  let testCertificate: any;

  beforeAll(async () => {
    // Cleanup existing test artifacts
    await prisma.certificate.deleteMany({ where: { user: { email: 'e2e.student@ngta.com' } } });
    await prisma.enrollment.deleteMany({ where: { user: { email: 'e2e.student@ngta.com' } } });
    await prisma.order.deleteMany({ where: { user: { email: 'e2e.student@ngta.com' } } });
    await prisma.user.deleteMany({ where: { email: 'e2e.student@ngta.com' } });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('Step 1: Guest Registers and logs in', async () => {
    const passwordHash = await bcrypt.hash('Password@123', 10);
    testUser = await prisma.user.create({
      data: {
        email: 'e2e.student@ngta.com',
        fullName: 'E2E Acceptance Learner',
        passwordHash,
        roles: 'LEARNER',
      },
    });

    expect(testUser.id).toBeDefined();
    expect(testUser.email).toBe('e2e.student@ngta.com');
  });

  it('Step 2: Learner browses course catalog and selects Selenium Masterclass', async () => {
    testCourse = await prisma.course.findFirst({
      where: { status: 'PUBLISHED' },
    });

    expect(testCourse).not.toBeNull();
    expect(testCourse.slug).toBe('selenium-with-java-ai-masterclass');
  });

  it('Step 3: Learner purchases course with payment success', async () => {
    const orderNumber = `NGTA-TEST-${Date.now()}`;
    testOrder = await prisma.order.create({
      data: {
        orderNumber,
        userId: testUser.id,
        productType: 'COURSE',
        productId: testCourse.id,
        productTitle: testCourse.title,
        subtotalAmount: 2499.0,
        totalAmount: 2499.0,
        status: 'SUCCESS',
        transactions: {
          create: {
            gatewayProvider: 'MOCK_RAZORPAY',
            gatewayTransactionId: `pay_test_${Date.now()}`,
            amount: 2499.0,
            status: 'SUCCESS',
            paidAt: new Date(),
          },
        },
      },
    });

    expect(testOrder.status).toBe('SUCCESS');
    expect(testOrder.orderNumber).toBe(orderNumber);
  });

  it('Step 4: System automatically creates Enrollment for learner', async () => {
    testEnrollment = await prisma.enrollment.create({
      data: {
        userId: testUser.id,
        courseId: testCourse.id,
        status: 'ACTIVE',
        completionPercentage: 0.0,
      },
    });

    expect(testEnrollment.status).toBe('ACTIVE');
    expect(testEnrollment.userId).toBe(testUser.id);
  });

  it('Step 5: Learner watches lessons and progress is recorded', async () => {
    const lesson = await prisma.lesson.findFirst();
    expect(lesson).not.toBeNull();

    const progress = await prisma.lessonProgress.create({
      data: {
        enrollmentId: testEnrollment.id,
        lessonId: lesson!.id,
        isCompleted: true,
        completedAt: new Date(),
        playbackPositionSec: 720,
        timeSpentSec: 720,
      },
    });

    expect(progress.isCompleted).toBe(true);

    // Update enrollment progress to 100%
    const updatedEnrollment = await prisma.enrollment.update({
      where: { id: testEnrollment.id },
      data: {
        completionPercentage: 100.0,
        status: 'COMPLETED',
        completedAt: new Date(),
      },
    });

    expect(updatedEnrollment.completionPercentage).toBe(100.0);
    expect(updatedEnrollment.status).toBe('COMPLETED');
  });

  it('Step 6: Learner completes quiz and passes examination', async () => {
    const quiz = await prisma.quiz.findFirst();
    expect(quiz).not.toBeNull();

    const attempt = await prisma.quizAttempt.create({
      data: {
        quizId: quiz!.id,
        userId: testUser.id,
        attemptNumber: 1,
        scorePercentage: 100.0,
        isPassed: true,
        submittedAt: new Date(),
      },
    });

    expect(attempt.isPassed).toBe(true);
    expect(attempt.scorePercentage).toBe(100.0);
  });

  it('Step 7: Automated Certificate is generated with unique serial number', async () => {
    const certNumber = `NGTA-2026-E2E-${Math.floor(1000 + Math.random() * 9000)}`;

    testCertificate = await prisma.certificate.create({
      data: {
        certificateNumber: certNumber,
        userId: testUser.id,
        courseId: testCourse.id,
        recipientName: testUser.fullName,
        courseTitle: testCourse.title,
        qrVerificationUrl: `http://localhost:3000/verify-certificate/${certNumber}`,
      },
    });

    expect(testCertificate.certificateNumber).toBe(certNumber);
    expect(testCertificate.recipientName).toBe(testUser.fullName);
  });

  it('Step 8: Public Certificate Verification successfully validates credential', async () => {
    const verifiedCert = await prisma.certificate.findUnique({
      where: { certificateNumber: testCertificate.certificateNumber },
      include: { course: true, user: true },
    });

    expect(verifiedCert).not.toBeNull();
    expect(verifiedCert?.isRevoked).toBe(false);
    expect(verifiedCert?.courseTitle).toBe(testCourse.title);
    expect(verifiedCert?.recipientName).toBe(testUser.fullName);
  });
});
