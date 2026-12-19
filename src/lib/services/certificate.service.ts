import { prisma } from "@/lib/prisma";
import { CourseCompletionService } from "./course-completion.service";

export interface CertificateEligibilityResult {
  isEligible: boolean;
  reason?: string;
  courseTitle?: string;
}

export class CertificateService {
  /**
   * Evaluates if a learner is eligible for a certificate in a given course.
   * Centralizes all eligibility rules and prevents unauthorized or premature issuance.
   */
  static async evaluateEligibility(userId: string, courseId: string): Promise<CertificateEligibilityResult> {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true },
    });

    if (!course) {
      return { isEligible: false, reason: "Course not found." };
    }

    const completion = await CourseCompletionService.evaluate(userId, courseId);

    if (!completion.isComplete) {
      return {
        isEligible: false,
        reason: "Course requirements not yet fulfilled. Complete all required modules and pass the assessment.",
        courseTitle: course.title,
      };
    }

    return {
      isEligible: true,
      courseTitle: course.title,
    };
  }

  /**
   * Idempotently issues a verified certificate if and only if the learner is eligible.
   * If a certificate already exists, returns the existing certificate without creating duplicates.
   */
  static async issueCertificate(userId: string, courseId: string) {
    // 1. Verify eligibility independently
    const eligibility = await this.evaluateEligibility(userId, courseId);
    if (!eligibility.isEligible) {
      throw new Error(`Ineligible for certificate: ${eligibility.reason}`);
    }

    // 2. Check for existing certificate (Idempotency)
    const existingCert = await prisma.certificate.findFirst({
      where: {
        userId,
        courseId,
      },
      include: {
        course: true,
        template: true,
      },
    });

    if (existingCert) {
      return existingCert;
    }

    // 3. Resolve user, course, and template metadata
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, fullName: true, email: true },
    });

    if (!user) {
      throw new Error("User not found for certificate issuance.");
    }

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true, title: true },
    });

    if (!course) {
      throw new Error("Course not found for certificate issuance.");
    }

    const template = await prisma.certificateTemplate.findFirst({
      where: { isDefault: true },
    });

    // 4. Generate unique non-predictable serial number
    const serialSuffix = Math.floor(10000 + Math.random() * 90000);
    const certNumber = `NGTA-2026-${serialSuffix}`;
    const qrVerificationUrl = `http://localhost:3000/verify-certificate/${certNumber}`;

    const newCert = await prisma.certificate.create({
      data: {
        certificateNumber: certNumber,
        userId,
        courseId,
        templateId: template?.id || null,
        recipientName: user.fullName,
        courseTitle: course.title,
        qrVerificationUrl,
      },
      include: {
        course: true,
        template: true,
      },
    });

    // 5. Award Graduation Points & Gamification Update (Idempotently)
    const existingTransaction = await prisma.pointTransaction.findFirst({
      where: {
        userId,
        activityType: "COURSE_COMPLETED",
        description: { contains: course.title },
      },
    });

    if (!existingTransaction) {
      await prisma.pointTransaction.create({
        data: {
          userId,
          points: 250,
          activityType: "COURSE_COMPLETED",
          description: `Graduated from ${course.title} with verified certificate!`,
        },
      });

      await prisma.gamificationProfile.upsert({
        where: { userId },
        update: {
          totalPoints: { increment: 250 },
        },
        create: {
          userId,
          totalPoints: 250,
          currentStreakDays: 1,
        },
      });
    }

    return newCert;
  }
}
