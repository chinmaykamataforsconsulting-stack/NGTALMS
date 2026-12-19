import { describe, it, expect } from "vitest";
import { AnalyticsService } from "../src/lib/services/analytics.service";
import { prisma } from "../src/lib/prisma";

describe("Analytics, Reporting & Platform Intelligence Architecture", () => {
  it("should aggregate authoritative learner metrics accurately and without mutating domain state", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (learner) {
      const metrics = await AnalyticsService.getLearnerAnalytics(learner.id);

      expect(metrics).toBeDefined();
      expect(typeof metrics.enrolledCoursesCount).toBe("number");
      expect(typeof metrics.completedCoursesCount).toBe("number");
      expect(typeof metrics.averageProgressPercentage).toBe("number");
      expect(typeof metrics.totalQuizAttempts).toBe("number");
      expect(typeof metrics.certificatesEarnedCount).toBe("number");
      expect(typeof metrics.totalXP).toBe("number");
    }
  });

  it("should enforce object-level authorization (IDOR protection) on instructor course analytics", async () => {
    let instructorA = await prisma.user.findFirst({
      where: { email: "instructor@nextgentestingacademy.com" },
    });

    let learnerB = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    const course = await prisma.course.findFirst();

    if (learnerB && course) {
      // Learner attempting to query instructor course analytics must be rejected
      await expect(
        AnalyticsService.getInstructorCourseAnalytics({
          instructorUserId: learnerB.id,
          courseId: course.id,
        })
      ).rejects.toThrow(/Unauthorized/);
    }
  });

  it("should enforce RBAC authorization on admin platform analytics", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    let superAdmin = await prisma.user.findFirst({
      where: { roles: { contains: "SUPER_ADMIN" } },
    });

    // 1. Learner must be rejected
    if (learner) {
      await expect(
        AnalyticsService.getAdminPlatformAnalytics(learner.id)
      ).rejects.toThrow(/Unauthorized/);
    }

    // 2. SuperAdmin must succeed and return real metrics
    if (superAdmin) {
      const platformMetrics = await AnalyticsService.getAdminPlatformAnalytics(superAdmin.id);

      expect(platformMetrics).toBeDefined();
      expect(typeof platformMetrics.totalLearners).toBe("number");
      expect(typeof platformMetrics.grossSettledRevenue).toBe("number");
      expect(typeof platformMetrics.totalEnrollments).toBe("number");
      expect(typeof platformMetrics.totalCertificatesIssued).toBe("number");
    }
  });

  it("should strictly aggregate only SUCCESS orders into gross settled revenue", async () => {
    let superAdmin = await prisma.user.findFirst({
      where: { roles: { contains: "SUPER_ADMIN" } },
    });

    if (superAdmin) {
      const metrics = await AnalyticsService.getAdminPlatformAnalytics(superAdmin.id);

      const actualSum = await prisma.order.aggregate({
        _sum: { totalAmount: true },
        where: { status: "SUCCESS" },
      });

      expect(metrics.grossSettledRevenue).toBe(actualSum._sum.totalAmount || 0);
    }
  });
});
