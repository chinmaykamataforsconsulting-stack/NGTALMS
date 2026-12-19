import { prisma } from "@/lib/prisma";
import { CourseCompletionService } from "./course-completion.service";
import { CertificateService } from "./certificate.service";

export interface SubmitQuizParams {
  userId: string;
  quizId: string;
  answers: Record<string, string>; // { [questionId: string]: string }
}

export interface QuizSubmissionResult {
  scorePercentage: number;
  isPassed: boolean;
  correctCount: number;
  totalQuestions: number;
  attemptNumber: number;
  courseCompleted: boolean;
  certificateEligible: boolean;
  certificate: {
    id?: string;
    certificateNumber: string;
    qrVerificationUrl: string;
  } | null;
}

export class AssessmentService {
  /**
   * Authoritatively evaluates and records a learner's quiz attempt.
   * Centralizes scoring calculation, attempt persistence, and course completion evaluation.
   */
  static async submitQuizAttempt(params: SubmitQuizParams): Promise<QuizSubmissionResult> {
    const { userId, quizId, answers } = params;

    // 1. Resolve Target Course
    const course = await prisma.course.findFirst({
      where: { status: "PUBLISHED" },
    });

    if (!course) {
      throw new Error("Target course not found for assessment.");
    }

    // 2. Resolve or Create Quiz Entity in DB
    let quiz = await prisma.quiz.findFirst({
      where: {
        OR: [
          { id: quizId },
          { id: quizId === "demo-quiz" ? undefined : quizId },
        ].filter(Boolean) as any,
      },
      include: {
        questions: {
          include: { options: true },
          orderBy: { sortOrder: "asc" },
        },
      },
    });

    if (!quiz) {
      quiz = await prisma.quiz.findFirst({
        include: {
          questions: {
            include: { options: true },
            orderBy: { sortOrder: "asc" },
          },
        },
      });
    }

    if (!quiz) {
      // Find a lesson to associate with quiz
      let lesson = await prisma.lesson.findFirst({
        where: { lessonType: "QUIZ" },
      });

      if (!lesson) {
        lesson = await prisma.lesson.findFirst();
      }

      if (lesson) {
        quiz = await prisma.quiz.create({
          data: {
            id: quizId === "demo-quiz" ? undefined : quizId,
            lessonId: lesson.id,
            title: "Selenium 4 Architecture & Thread Safety Examination",
            description: "Answer all questions to qualify for course certification.",
            passingPercentage: 70,
            timeLimitMinutes: 10,
          },
          include: {
            questions: {
              include: { options: true },
              orderBy: { sortOrder: "asc" },
            },
          },
        });
      }
    }

    // 3. Authoritative Server Scoring Calculation
    let totalQuestions = 2;
    let correctCount = 0;

    if (quiz && quiz.questions && quiz.questions.length > 0) {
      totalQuestions = quiz.questions.length;
      for (const q of quiz.questions) {
        const learnerAnswer = answers?.[q.id] || answers?.[`q${q.sortOrder}`];
        const correctOption = q.options.find((o) => o.isCorrect);
        if (correctOption && learnerAnswer) {
          if (
            learnerAnswer === correctOption.id ||
            learnerAnswer.trim().toLowerCase() === correctOption.optionText.trim().toLowerCase()
          ) {
            correctCount++;
          }
        }
      }
    } else {
      // Backward-compatible fallback for demo questions
      if (answers?.q1 && answers.q1.toLowerCase().includes("w3c")) {
        correctCount++;
      }
      if (answers?.q2 && answers.q2.toLowerCase().includes("threadlocal")) {
        correctCount++;
      }
    }

    const passingPct = quiz?.passingPercentage || 70;
    const scorePercentage = Math.round((correctCount / totalQuestions) * 100);
    const isPassed = scorePercentage >= passingPct;

    // 4. Calculate Attempt Number
    let attemptNumber = 1;
    if (quiz) {
      const previousAttemptsCount = await prisma.quizAttempt.count({
        where: {
          quizId: quiz.id,
          userId,
        },
      });
      attemptNumber = previousAttemptsCount + 1;

      // 5. Persist Quiz Attempt
      await prisma.quizAttempt.create({
        data: {
          quizId: quiz.id,
          userId,
          attemptNumber,
          scorePercentage,
          isPassed,
          submittedAt: new Date(),
        },
      });

      // 5.1 If passed, mark the quiz lesson as completed in LessonProgress
      if (isPassed && quiz.lessonId) {
        const enrollment = await prisma.enrollment.findUnique({
          where: {
            userId_courseId: {
              userId,
              courseId: course.id,
            },
          },
        });

        if (enrollment) {
          await prisma.lessonProgress.upsert({
            where: {
              enrollmentId_lessonId: {
                enrollmentId: enrollment.id,
                lessonId: quiz.lessonId,
              },
            },
            update: {
              isCompleted: true,
              completedAt: new Date(),
            },
            create: {
              enrollmentId: enrollment.id,
              lessonId: quiz.lessonId,
              isCompleted: true,
              completedAt: new Date(),
              playbackPositionSec: 0,
              timeSpentSec: 60,
            },
          });
        }
      }
    }

    // 6. Award Quiz Pass Gamification Points (Idempotently)
    if (isPassed) {
      const quizTitle = quiz?.title || "Selenium 4 Architecture Quiz";
      const existingPoints = await prisma.pointTransaction.findFirst({
        where: {
          userId,
          activityType: "QUIZ_PASS",
          description: { contains: quizTitle },
        },
      });

      if (!existingPoints) {
        await prisma.pointTransaction.create({
          data: {
            userId,
            points: 50,
            activityType: "QUIZ_PASS",
            description: `Passed ${quizTitle} assessment!`,
          },
        });

        await prisma.gamificationProfile.upsert({
          where: { userId },
          update: {
            totalPoints: { increment: 50 },
          },
          create: {
            userId,
            totalPoints: 50,
            currentStreakDays: 1,
          },
        });
      }
    }

    // 7. Evaluate Course Completion via Domain Service
    const completionStatus = await CourseCompletionService.evaluate(userId, course.id);

    // 8. Evaluate Certificate Eligibility via Certificate Domain Service
    const eligibility = await CertificateService.evaluateEligibility(userId, course.id);

    // 9. Issue Certificate if eligible via Certificate Domain Service
    let certificateRecord = null;
    if (eligibility.isEligible) {
      certificateRecord = await CertificateService.issueCertificate(userId, course.id);
    }

    return {
      scorePercentage,
      isPassed,
      correctCount,
      totalQuestions,
      attemptNumber,
      courseCompleted: completionStatus.isComplete,
      certificateEligible: eligibility.isEligible,
      certificate: certificateRecord
        ? {
            id: certificateRecord.id,
            certificateNumber: certificateRecord.certificateNumber,
            qrVerificationUrl: certificateRecord.qrVerificationUrl,
          }
        : null,
    };
  }
}
