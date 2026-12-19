import { describe, it, expect } from "vitest";
import { CourseCompletionService } from "../src/lib/services/course-completion.service";
import { CertificateService } from "../src/lib/services/certificate.service";
import { AssessmentService } from "../src/lib/services/assessment.service";
import { prisma } from "../src/lib/prisma";

describe("Assessment, Course Completion & Certificate Decoupling", () => {
  it("should calculate authoritative quiz scores server-side", async () => {
    // 1. Resolve or create sample user
    let user = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email: "learner.test@nextgentestingacademy.com",
          fullName: "Test Learner",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    // 2. Submit quiz attempt with correct answers
    const passResult = await AssessmentService.submitQuizAttempt({
      userId: user.id,
      quizId: "demo-quiz",
      answers: {
        q1: "W3C WebDriver Protocol",
        q2: "ThreadLocal<WebDriver>",
      },
    });

    expect(passResult).toBeDefined();
    expect(passResult.scorePercentage).toBe(100);
    expect(passResult.isPassed).toBe(true);
    expect(passResult.correctCount).toBe(2);
    expect(passResult.totalQuestions).toBe(2);
  });

  it("should correctly fail a quiz attempt when answers are incorrect", async () => {
    let user = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (!user) {
      user = await prisma.user.findFirst();
    }

    if (user) {
      const failResult = await AssessmentService.submitQuizAttempt({
        userId: user.id,
        quizId: "demo-quiz",
        answers: {
          q1: "Legacy JSON Wire Protocol",
          q2: "Static Global Singleton",
        },
      });

      expect(failResult.scorePercentage).toBe(0);
      expect(failResult.isPassed).toBe(false);
      expect(failResult.correctCount).toBe(0);
    }
  });

  it("should evaluate certificate eligibility and issue certificates idempotently", async () => {
    let user = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    const course = await prisma.course.findFirst({
      where: { status: "PUBLISHED" },
    });

    if (user && course) {
      // 1. Evaluate Eligibility
      const eligibility = await CertificateService.evaluateEligibility(user.id, course.id);
      expect(eligibility).toBeDefined();

      if (eligibility.isEligible) {
        // 2. Issue First Certificate
        const cert1 = await CertificateService.issueCertificate(user.id, course.id);
        expect(cert1).toBeDefined();
        expect(cert1.certificateNumber).toContain("NGTA-2026-");

        // 3. Issue Second Certificate (Must return same existing certificate - Idempotency)
        const cert2 = await CertificateService.issueCertificate(user.id, course.id);
        expect(cert2).toBeDefined();
        expect(cert2.id).toBe(cert1.id);
        expect(cert2.certificateNumber).toBe(cert1.certificateNumber);
      }
    }
  });
});
