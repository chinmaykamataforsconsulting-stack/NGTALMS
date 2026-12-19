import { prisma } from "@/lib/prisma";

export interface CourseCompletionStatus {
  isComplete: boolean;
  progressPercentage: number;
  completedLessonsCount: number;
  totalLessonsCount: number;
  passedQuizzes: boolean;
  enrollmentStatus?: string;
}

export class CourseCompletionService {
  /**
   * Authoritatively evaluates whether a learner has met all completion requirements for a course.
   */
  static async evaluate(userId: string, courseId: string): Promise<CourseCompletionStatus> {
    // 1. Verify user enrollment
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: {
          userId,
          courseId,
        },
      },
      include: {
        course: {
          include: {
            modules: {
              include: {
                chapters: {
                  include: {
                    lessons: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!enrollment) {
      return {
        isComplete: false,
        progressPercentage: 0,
        completedLessonsCount: 0,
        totalLessonsCount: 0,
        passedQuizzes: false,
        enrollmentStatus: "NOT_ENROLLED",
      };
    }

    // 2. Collect all published learning lessons in course
    const lessonIds: string[] = [];
    const quizLessons: { id: string }[] = [];

    for (const mod of enrollment.course.modules) {
      for (const chap of mod.chapters) {
        for (const les of chap.lessons) {
          lessonIds.push(les.id);
          if (les.lessonType === "QUIZ") {
            quizLessons.push(les);
          }
        }
      }
    }

    const totalLessonsCount = lessonIds.length;

    // 3. Query actual completed lessons for this enrollment from LessonProgress
    const completedProgress = await prisma.lessonProgress.findMany({
      where: {
        enrollmentId: enrollment.id,
        lessonId: { in: lessonIds },
        isCompleted: true,
      },
    });

    const completedLessonsCount = completedProgress.length;

    // 4. Calculate dynamic course progress percentage: completed / total * 100
    const progressPercentage =
      totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;

    // 5. Evaluate Quiz Pass State
    let passedQuizzes = false;
    if (quizLessons.length === 0) {
      passedQuizzes = true;
    } else {
      const passedAttempts = await prisma.quizAttempt.findMany({
        where: {
          userId,
          isPassed: true,
          quiz: {
            lessonId: { in: quizLessons.map((q) => q.id) },
          },
        },
      });
      passedQuizzes = passedAttempts.length >= quizLessons.length;
    }

    // 6. Course is complete only when all lessons are completed AND all quizzes passed
    const isComplete =
      totalLessonsCount > 0 && completedLessonsCount >= totalLessonsCount && passedQuizzes;

    // 7. Update enrollment status and completionPercentage in database
    if (isComplete && enrollment.status !== "COMPLETED") {
      await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: {
          status: "COMPLETED",
          completionPercentage: 100.0,
          completedAt: new Date(),
        },
      });
    } else if (!isComplete && enrollment.completionPercentage !== progressPercentage) {
      await prisma.enrollment.update({
        where: { id: enrollment.id },
        data: {
          completionPercentage: progressPercentage,
        },
      });
    }

    return {
      isComplete,
      progressPercentage: isComplete ? 100 : progressPercentage,
      completedLessonsCount,
      totalLessonsCount,
      passedQuizzes,
      enrollmentStatus: isComplete ? "COMPLETED" : enrollment.status,
    };
  }
}
