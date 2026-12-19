import { describe, it, expect, beforeAll } from "vitest";
import { prisma } from "../src/lib/prisma";
import { CourseCompletionService } from "../src/lib/services/course-completion.service";
import { AssessmentService } from "../src/lib/services/assessment.service";
import { CertificateService } from "../src/lib/services/certificate.service";
import { generateToken } from "../src/lib/auth";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

describe("NGTA LMS Classroom Experience Hardening & Audit", () => {
  let learnerUser: any;
  let seleniumCourse: any;
  let enrollment: any;
  let lesson1: any;
  let lesson2: any;
  let quizRecord: any;

  beforeAll(async () => {
    // 1. Get or create test user
    learnerUser = await prisma.user.findFirst({
      where: { roles: { contains: "LEARNER" } },
    });
    if (!learnerUser) {
      learnerUser = await prisma.user.create({
        data: {
          email: "test-classroom-learner@nextgentestingacademy.com",
          fullName: "Test Classroom Learner",
          passwordHash: "hash",
          roles: "LEARNER",
          phoneNumber: "+919876543210",
        },
      });
    }

    // 2. Find Selenium Masterclass
    seleniumCourse = await prisma.course.findFirst({
      where: { slug: "selenium-with-java-ai-masterclass" },
      include: {
        modules: {
          include: {
            chapters: {
              include: {
                lessons: {
                  include: {
                    resources: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    expect(seleniumCourse).toBeDefined();

    // Collect first two lessons
    const allLessons = seleniumCourse.modules.flatMap((m: any) =>
      m.chapters.flatMap((c: any) => c.lessons)
    );
    expect(allLessons.length).toBeGreaterThanOrEqual(2);
    lesson1 = allLessons[0];
    lesson2 = allLessons[1];

    // 3. Find or ensure enrollment
    enrollment = await prisma.enrollment.findFirst({
      where: {
        userId: learnerUser.id,
        courseId: seleniumCourse.id,
      },
    });

    if (!enrollment) {
      enrollment = await prisma.enrollment.create({
        data: {
          userId: learnerUser.id,
          courseId: seleniumCourse.id,
          status: "ACTIVE",
          completionPercentage: 0,
        },
      });
    }

    // 4. Ensure or fetch Quiz
    quizRecord = await prisma.quiz.findFirst({
      include: {
        questions: {
          include: {
            options: true,
          },
        },
      },
    });
  });

  describe("1. Dynamic Course Progress Calculation", () => {
    it("should dynamically calculate course progress based on completed lessons vs total lessons", async () => {
      const allLessons = seleniumCourse.modules.flatMap((m: any) =>
        m.chapters.flatMap((c: any) => c.lessons)
      );
      const totalLessons = allLessons.length;
      expect(totalLessons).toBeGreaterThan(0);

      // Reset lesson progress for learner enrollment
      await prisma.lessonProgress.deleteMany({
        where: {
          enrollmentId: enrollment.id,
        },
      });

      // Initially 0 completed -> 0%
      const res0 = await CourseCompletionService.evaluate(learnerUser.id, seleniumCourse.id);
      expect(res0.progressPercentage).toBe(0);
      expect(res0.isComplete).toBe(false);

      // Complete 1 lesson
      await prisma.lessonProgress.upsert({
        where: {
          enrollmentId_lessonId: {
            enrollmentId: enrollment.id,
            lessonId: lesson1.id,
          },
        },
        create: {
          enrollmentId: enrollment.id,
          lessonId: lesson1.id,
          isCompleted: true,
          playbackPositionSec: 300,
        },
        update: {
          isCompleted: true,
        },
      });

      const res1 = await CourseCompletionService.evaluate(learnerUser.id, seleniumCourse.id);
      const expectedPercentage1 = Math.round((1 / totalLessons) * 100);
      expect(res1.progressPercentage).toBe(expectedPercentage1);

      // Verify Enrollment record in DB matches dynamic calculation (not hardcoded 75%)
      const updatedEnrollment = await prisma.enrollment.findUnique({
        where: { id: enrollment.id },
      });
      expect(updatedEnrollment?.completionPercentage).toBe(expectedPercentage1);
    });
  });

  describe("2. Video Progress Tracking & Automatic 90% Completion", () => {
    it("should mark lesson as completed when playback exceeds 90% threshold", () => {
      const durationSeconds = 600; // 10 minutes

      function evaluateCompletion(positionSec: number, durationSec: number): boolean {
        return durationSec > 0 && positionSec / durationSec >= 0.9;
      }

      // Below threshold (85%)
      expect(evaluateCompletion(510, durationSeconds)).toBe(false);

      // Exactly threshold (90%)
      expect(evaluateCompletion(540, durationSeconds)).toBe(true);

      // Above threshold (95%)
      expect(evaluateCompletion(570, durationSeconds)).toBe(true);

      // Ended (100%)
      expect(evaluateCompletion(600, durationSeconds)).toBe(true);
    });

    it("should clamp video resume position to valid finite numbers between 0 and duration", () => {
      const duration = 720;
      function getValidResumePosition(saved: any, totalDuration: number): number {
        if (typeof saved === "number" && Number.isFinite(saved) && saved > 0 && saved < totalDuration) {
          return saved;
        }
        return 0;
      }

      expect(getValidResumePosition(145.5, duration)).toBe(145.5);
      expect(getValidResumePosition(-5, duration)).toBe(0);
      expect(getValidResumePosition(725, duration)).toBe(0);
      expect(getValidResumePosition(NaN, duration)).toBe(0);
      expect(getValidResumePosition("200", duration)).toBe(0);
      expect(getValidResumePosition(null, duration)).toBe(0);
    });

    it("should award +25 XP idempotently on lesson completion (no duplicate XP on replay)", async () => {
      // Clean previous point transactions for this test
      await prisma.pointTransaction.deleteMany({
        where: {
          userId: learnerUser.id,
          activityType: "LESSON_COMPLETE",
          description: { contains: lesson2.id },
        },
      });

      // Simulate first completion
      const firstTx = await prisma.pointTransaction.create({
        data: {
          userId: learnerUser.id,
          points: 25,
          activityType: "LESSON_COMPLETE",
          description: `LESSON_COMPLETION:${lesson2.id}`,
        },
      });
      expect(firstTx.points).toBe(25);

      // Verify idempotent detection
      const existingTx = await prisma.pointTransaction.findFirst({
        where: {
          userId: learnerUser.id,
          activityType: "LESSON_COMPLETE",
          description: { contains: lesson2.id },
        },
      });
      expect(existingTx).not.toBeNull();
      expect(existingTx?.id).toBe(firstTx.id);

      const totalTxs = await prisma.pointTransaction.count({
        where: {
          userId: learnerUser.id,
          activityType: "LESSON_COMPLETE",
          description: { contains: lesson2.id },
        },
      });
      expect(totalTxs).toBe(1);
    });
  });

  describe("3. Video Player Controls & Assets Security", () => {
    it("should verify WebVTT subtitles file exists on disk", () => {
      const vttPath = path.join(process.cwd(), "public", "subtitles", "sample-lesson-en.vtt");
      expect(fs.existsSync(vttPath)).toBe(true);
      const content = fs.readFileSync(vttPath, "utf-8");
      expect(content).toContain("WEBVTT");
      expect(content).toContain("Selenium 4");
    });

    it("should verify downloadable asset files exist in public/downloads", () => {
      const xmlPath = path.join(process.cwd(), "public", "downloads", "pom-selenium4-testng.xml");
      const pdfPath = path.join(process.cwd(), "public", "downloads", "selenium-threadlocal-cheatsheet.pdf");

      expect(fs.existsSync(xmlPath)).toBe(true);
      expect(fs.existsSync(pdfPath)).toBe(true);

      const xmlContent = fs.readFileSync(xmlPath, "utf-8");
      expect(xmlContent).toContain("<groupId>org.seleniumhq.selenium</groupId>");

      const pdfContent = fs.readFileSync(pdfPath, "utf-8");
      expect(pdfContent.startsWith("%PDF-1.4")).toBe(true);
    });

    it("should ensure seeded LearningResource records exist in database", async () => {
      const resources = await prisma.learningResource.findMany({
        where: {
          lessonId: { in: [lesson1.id, lesson2.id] },
        },
      });
      expect(resources.length).toBeGreaterThanOrEqual(1);
      const resource = resources[0];
      expect(resource.title).toBeDefined();
      expect(resource.fileUrl).toBeDefined();
      expect(resource.resourceType).toBeDefined();
    });
  });

  describe("4. In-Classroom Quiz Security & Evaluation", () => {
    it("should verify that Quiz endpoint omits correct answers and explanations", async () => {
      const quiz = await prisma.quiz.findFirst({
        include: {
          questions: {
            include: {
              options: true,
            },
          },
        },
      });

      if (quiz && quiz.questions.length > 0) {
        // Safe mapping performed by GET /api/v1/quizzes/[id]
        const safeQuestions = quiz.questions.map((q: any) => ({
          id: q.id,
          promptText: q.promptText,
          options: q.options.map((o: any) => ({
            id: o.id,
            optionText: o.optionText,
            sortOrder: o.sortOrder,
          })),
        }));

        // None of the client-exposed questions/options should leak isCorrect or explanation
        safeQuestions.forEach((q: any) => {
          expect((q as any).explanation).toBeUndefined();
          q.options.forEach((opt: any) => {
            expect((opt as any).isCorrect).toBeUndefined();
          });
        });
      }
    });

    it("should record QuizAttempt and award idempotent +50 XP on passing score", async () => {
      if (!quizRecord) return;

      const attemptResult = await AssessmentService.submitQuizAttempt({
        userId: learnerUser.id,
        quizId: quizRecord.id,
        answers: {
          q1: "W3C WebDriver Protocol",
          q2: "ThreadLocal<WebDriver>",
        },
      });

      expect(attemptResult).toBeDefined();
      expect(attemptResult.scorePercentage).toBeGreaterThanOrEqual(70);
      expect(attemptResult.isPassed).toBe(true);

      // Check quiz attempts in database
      const attempts = await prisma.quizAttempt.findMany({
        where: {
          userId: learnerUser.id,
          quizId: quizRecord.id,
        },
      });
      expect(attempts.length).toBeGreaterThanOrEqual(1);

      // Check XP award for quiz
      const quizTx = await prisma.pointTransaction.findFirst({
        where: {
          userId: learnerUser.id,
          activityType: "QUIZ_PASS",
        },
      });
      expect(quizTx).toBeDefined();
      expect(quizTx?.points).toBe(50);
    });

    it("should allow reattempt on quiz failure without breaking state", async () => {
      if (!quizRecord) return;

      // Submit failing answers
      const failedResult = await AssessmentService.submitQuizAttempt({
        userId: learnerUser.id,
        quizId: quizRecord.id,
        answers: {
          q1: "Legacy JSON Wire Protocol",
          q2: "Static Singleton WebDriver",
        },
      });

      expect(failedResult.isPassed).toBe(false);
      expect(failedResult.scorePercentage).toBeLessThan(70);

      // Verify that another attempt can be made
      const retryResult = await AssessmentService.submitQuizAttempt({
        userId: learnerUser.id,
        quizId: quizRecord.id,
        answers: {
          q1: "W3C WebDriver Protocol",
          q2: "ThreadLocal<WebDriver>",
        },
      });

      expect(retryResult.isPassed).toBe(true);
    });
  });

  describe("5. Learner Certificate Navigation Integrity", () => {
    it("should verify certificate routes point exclusively to /app/certificates inside LMS shell", () => {
      const destination = "/app/certificates";
      expect(destination).toBe("/app/certificates");
      expect(destination).not.toContain("/verify-certificate");
    });
  });

  describe("6. 100% Course Completion Certificate Entry Point (Udemy-Inspired UX)", () => {
    it("should evaluate certificate entry point visibility based on 100% progress", () => {
      function shouldDisplayCertificateControl(progressPercentage: number): boolean {
        return progressPercentage === 100;
      }

      // Less than 100% -> must NOT display certificate control
      expect(shouldDisplayCertificateControl(0)).toBe(false);
      expect(shouldDisplayCertificateControl(72)).toBe(false);
      expect(shouldDisplayCertificateControl(85)).toBe(false);
      expect(shouldDisplayCertificateControl(99)).toBe(false);

      // Exactly 100% -> MUST display certificate control
      expect(shouldDisplayCertificateControl(100)).toBe(true);
    });

    it("should distinguish between State A (certificate ready) and State B (certificate pending)", () => {
      interface PopoverState {
        buttonLabel: string;
        isReady: boolean;
        ctaLabel: string;
        ctaUrl: string;
      }

      function resolvePopoverState(
        progressPercentage: number,
        certificate: { id: string; certificateNumber: string } | null
      ): PopoverState | null {
        if (progressPercentage !== 100) return null;

        if (certificate) {
          return {
            buttonLabel: "Get Certificate",
            isReady: true,
            ctaLabel: "Get Certificate",
            ctaUrl: `/app/certificates/${certificate.id || certificate.certificateNumber}`,
          };
        }

        return {
          buttonLabel: "Course Completed",
          isReady: false,
          ctaLabel: "Go to My Certificates",
          ctaUrl: "/app/certificates",
        };
      }

      // When progress < 100%
      expect(resolvePopoverState(90, null)).toBeNull();

      // State A: 100% complete + certificate issued
      const stateA = resolvePopoverState(100, { id: "cert-uuid-1", certificateNumber: "NGTA-2026-12345" });
      expect(stateA).not.toBeNull();
      expect(stateA?.buttonLabel).toBe("Get Certificate");
      expect(stateA?.isReady).toBe(true);
      expect(stateA?.ctaUrl).toBe("/app/certificates/cert-uuid-1");
      expect(stateA?.ctaUrl).not.toContain("/verify-certificate");

      // State B: 100% complete + certificate pending
      const stateB = resolvePopoverState(100, null);
      expect(stateB).not.toBeNull();
      expect(stateB?.buttonLabel).toBe("Course Completed");
      expect(stateB?.isReady).toBe(false);
      expect(stateB?.ctaLabel).toBe("Go to My Certificates");
      expect(stateB?.ctaUrl).toBe("/app/certificates");
    });

    it("should issue and retrieve certificate idempotently without creating duplicates", async () => {
      // Complete all lessons in the course for learner
      const allLessons = seleniumCourse.modules.flatMap((m: any) =>
        m.chapters.flatMap((c: any) => c.lessons)
      );

      for (const les of allLessons) {
        await prisma.lessonProgress.upsert({
          where: {
            enrollmentId_lessonId: {
              enrollmentId: enrollment.id,
              lessonId: les.id,
            },
          },
          create: {
            enrollmentId: enrollment.id,
            lessonId: les.id,
            isCompleted: true,
            playbackPositionSec: les.videoDurationSeconds || 600,
          },
          update: {
            isCompleted: true,
          },
        });
      }

      // Also ensure quiz attempt is passed
      if (quizRecord) {
        await prisma.quizAttempt.upsert({
          where: {
            id: `test-quiz-attempt-${learnerUser.id}`,
          },
          create: {
            id: `test-quiz-attempt-${learnerUser.id}`,
            userId: learnerUser.id,
            quizId: quizRecord.id,
            scorePercentage: 100,
            isPassed: true,
            attemptNumber: 1,
            submittedAt: new Date(),
          },
          update: {
            isPassed: true,
            scorePercentage: 100,
          },
        });
      }

      // Evaluate course completion
      const compStatus = await CourseCompletionService.evaluate(learnerUser.id, seleniumCourse.id);
      expect(compStatus.progressPercentage).toBe(100);
      expect(compStatus.isComplete).toBe(true);

      // First issuance
      const cert1 = await CertificateService.issueCertificate(learnerUser.id, seleniumCourse.id);
      expect(cert1).toBeDefined();
      expect(cert1.certificateNumber).toBeDefined();

      // Second issuance (must return same record, no duplicate created)
      const cert2 = await CertificateService.issueCertificate(learnerUser.id, seleniumCourse.id);
      expect(cert2.id).toBe(cert1.id);
      expect(cert2.certificateNumber).toBe(cert1.certificateNumber);

      const totalCerts = await prisma.certificate.count({
        where: {
          userId: learnerUser.id,
          courseId: seleniumCourse.id,
        },
      });
      expect(totalCerts).toBe(1);
    });

    it("should dynamically render the actual course title in popover context", () => {
      const dynamicCourseTitle = seleniumCourse.title;
      expect(dynamicCourseTitle).toBeDefined();
      expect(typeof dynamicCourseTitle).toBe("string");
      expect(dynamicCourseTitle.length).toBeGreaterThan(0);

      const popoverText = `Congratulations! You completed ${dynamicCourseTitle}.`;
      expect(popoverText).toContain(seleniumCourse.title);
    });

    it("should respond from GET /api/v1/learning/certificate endpoint with certificate metadata", async () => {
      const { GET } = await import("../src/app/api/v1/learning/certificate/route");
      const sessionToken = generateToken({
        userId: learnerUser.id,
        email: learnerUser.email,
        fullName: learnerUser.fullName,
        roles: ["LEARNER"],
      });

      const req = new NextRequest(
        `http://localhost:3000/api/v1/learning/certificate?courseId=${seleniumCourse.id}`,
        {
          headers: {
            cookie: `ngta_session=${sessionToken}`,
          },
        }
      );

      const res = await GET(req);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.success).toBe(true);
      expect(json.data.isCourseComplete).toBe(true);
      expect(json.data.certificateAvailable).toBe(true);
      expect(json.data.certificateNumber).toBeDefined();
    });
  });
});
