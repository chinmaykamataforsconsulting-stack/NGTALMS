import { prisma } from "@/lib/prisma";

export interface LearnerAnalyticsSummary {
  enrolledCoursesCount: number;
  completedCoursesCount: number;
  averageProgressPercentage: number;
  completedLessonsCount: number;
  totalQuizAttempts: number;
  averageQuizScore: number;
  passedQuizCount: number;
  certificatesEarnedCount: number;
  totalXP: number;
  currentStreakDays: number;
  currentRankTitle: string;
}

export interface InstructorCourseAnalyticsSummary {
  courseId: string;
  courseTitle: string;
  totalEnrollments: number;
  completedEnrollments: number;
  completionRatePercentage: number;
  averageProgressPercentage: number;
  certificatesIssuedCount: number;
  totalQuizAttempts: number;
  averageQuizScorePercentage: number;
}

export interface AdminPlatformAnalyticsSummary {
  totalLearners: number;
  totalInstructors: number;
  totalCourses: number;
  publishedCourses: number;
  totalEnrollments: number;
  completedCoursesCount: number;
  totalCertificatesIssued: number;
  totalCertificatesRevoked: number;
  grossSettledRevenue: number;
  totalOrdersCount: number;
  paidOrdersCount: number;
  failedOrdersCount: number;
  couponsRedeemedCount: number;
  totalAuditEventsCount: number;
  unreadNotificationsCount: number;
}

export class AnalyticsService {
  /**
   * Retrieves authoritative learner performance and learning progress.
   */
  static async getLearnerAnalytics(userId: string): Promise<LearnerAnalyticsSummary> {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId },
      include: { course: true },
    });

    const enrolledCoursesCount = enrollments.length;
    const completedCoursesCount = enrollments.filter((e) => e.completionPercentage >= 100.0).length;

    const averageProgressPercentage =
      enrolledCoursesCount > 0
        ? Math.round(
            enrollments.reduce((acc, curr) => acc + (curr.completionPercentage || 0), 0) / enrolledCoursesCount
          )
        : 0;

    const completedLessonsCount = await prisma.lessonProgress.count({
      where: { enrollment: { userId }, isCompleted: true },
    });

    const quizAttempts = await prisma.quizAttempt.findMany({
      where: { userId },
    });

    const totalQuizAttempts = quizAttempts.length;
    const passedQuizCount = quizAttempts.filter((q) => q.isPassed).length;
    const averageQuizScore =
      totalQuizAttempts > 0
        ? Math.round(
            quizAttempts.reduce((acc, curr) => acc + (curr.scorePercentage || 0), 0) / totalQuizAttempts
          )
        : 0;

    const certificatesEarnedCount = await prisma.certificate.count({
      where: { userId, isRevoked: false },
    });

    const gamificationProfile = await prisma.gamificationProfile.findUnique({
      where: { userId },
    });

    return {
      enrolledCoursesCount,
      completedCoursesCount,
      averageProgressPercentage,
      completedLessonsCount,
      totalQuizAttempts,
      averageQuizScore,
      passedQuizCount,
      certificatesEarnedCount,
      totalXP: gamificationProfile?.totalPoints || 0,
      currentStreakDays: gamificationProfile?.currentStreakDays || 0,
      currentRankTitle: gamificationProfile?.currentRankTitle || "Novice QA Tester",
    };
  }

  /**
   * Retrieves instructor course analytics with object-level authorization (IDOR protection).
   */
  static async getInstructorCourseAnalytics(params: {
    instructorUserId: string;
    courseId: string;
  }): Promise<InstructorCourseAnalyticsSummary> {
    const { instructorUserId, courseId } = params;

    // 1. Verify user identity & authorization
    const instructor = await prisma.user.findUnique({
      where: { id: instructorUserId },
      select: { id: true, roles: true },
    });

    if (!instructor) {
      throw new Error("Unauthorized: Instructor identity could not be verified.");
    }

    const isAdmin = instructor.roles.includes("ADMIN") || instructor.roles.includes("SUPER_ADMIN");

    // Check course ownership
    const courseInstructor = await prisma.courseInstructor.findUnique({
      where: {
        courseId_userId: {
          courseId,
          userId: instructorUserId,
        },
      },
    });

    if (!courseInstructor && !isAdmin) {
      throw new Error("Unauthorized: Access to this course analytics is forbidden.");
    }

    // 2. Query Authoritative Course Data
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        enrollments: true,
        certificates: { where: { isRevoked: false } },
      },
    });

    if (!course) {
      throw new Error("Course not found.");
    }

    const totalEnrollments = course.enrollments.length;
    const completedEnrollments = course.enrollments.filter((e) => e.completionPercentage >= 100.0).length;
    const completionRatePercentage =
      totalEnrollments > 0 ? Math.round((completedEnrollments / totalEnrollments) * 100) : 0;

    const averageProgressPercentage =
      totalEnrollments > 0
        ? Math.round(
            course.enrollments.reduce((acc, curr) => acc + (curr.completionPercentage || 0), 0) / totalEnrollments
          )
        : 0;

    const certificatesIssuedCount = course.certificates.length;

    // Query all quiz attempts for lessons belonging to this course
    const allQuizAttempts = await prisma.quizAttempt.findMany({
      where: {
        quiz: {
          lesson: {
            chapter: {
              module: {
                courseId,
              },
            },
          },
        },
      },
      select: {
        scorePercentage: true,
        isPassed: true,
      },
    });

    const totalQuizAttempts = allQuizAttempts.length;
    const averageQuizScorePercentage =
      totalQuizAttempts > 0
        ? Math.round(allQuizAttempts.reduce((acc, curr) => acc + curr.scorePercentage, 0) / totalQuizAttempts)
        : 0;

    return {
      courseId: course.id,
      courseTitle: course.title,
      totalEnrollments,
      completedEnrollments,
      completionRatePercentage,
      averageProgressPercentage,
      certificatesIssuedCount,
      totalQuizAttempts,
      averageQuizScorePercentage,
    };
  }

  /**
   * Retrieves platform-wide analytics for administrators with RBAC protection.
   */
  static async getAdminPlatformAnalytics(actorUserId: string): Promise<AdminPlatformAnalyticsSummary> {
    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, roles: true },
    });

    if (!actor || (!actor.roles.includes("ADMIN") && !actor.roles.includes("SUPER_ADMIN"))) {
      throw new Error("Unauthorized: Only administrators may access platform-wide analytics.");
    }

    const totalLearners = await prisma.user.count({
      where: { roles: { contains: "LEARNER" } },
    });

    const totalInstructors = await prisma.user.count({
      where: { roles: { contains: "INSTRUCTOR" } },
    });

    const totalCourses = await prisma.course.count();
    const publishedCourses = await prisma.course.count({ where: { status: "PUBLISHED" } });

    const totalEnrollments = await prisma.enrollment.count();
    const completedCoursesCount = await prisma.enrollment.count({
      where: { completionPercentage: { gte: 100.0 } },
    });

    const totalCertificatesIssued = await prisma.certificate.count({ where: { isRevoked: false } });
    const totalCertificatesRevoked = await prisma.certificate.count({ where: { isRevoked: true } });

    const revenueAgg = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { status: "SUCCESS" },
    });

    const totalOrdersCount = await prisma.order.count();
    const paidOrdersCount = await prisma.order.count({ where: { status: "SUCCESS" } });
    const failedOrdersCount = await prisma.order.count({ where: { status: "FAILED" } });

    const couponsRedeemedCount = await prisma.order.count({
      where: { couponCode: { not: null }, status: "SUCCESS" },
    });

    const totalAuditEventsCount = await prisma.auditEvent.count();
    const unreadNotificationsCount = await prisma.notification.count({ where: { isRead: false } });

    return {
      totalLearners,
      totalInstructors,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      completedCoursesCount,
      totalCertificatesIssued,
      totalCertificatesRevoked,
      grossSettledRevenue: revenueAgg._sum.totalAmount || 0,
      totalOrdersCount,
      paidOrdersCount,
      failedOrdersCount,
      couponsRedeemedCount,
      totalAuditEventsCount,
      unreadNotificationsCount,
    };
  }
}
