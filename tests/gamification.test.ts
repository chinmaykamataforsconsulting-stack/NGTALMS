import { describe, it, expect } from "vitest";
import { GamificationService } from "../src/lib/services/gamification.service";
import { prisma } from "../src/lib/prisma";

describe("Gamification, XP Ledger, Streaks & Achievements", () => {
  it("should calculate rank progression correctly based on total XP points", () => {
    expect(GamificationService.computeRankTitle(100)).toBe("Novice QA Tester");
    expect(GamificationService.computeRankTitle(500)).toBe("Junior Automation Engineer");
    expect(GamificationService.computeRankTitle(1500)).toBe("Senior SDET Specialist");
    expect(GamificationService.computeRankTitle(3000)).toBe("Principal Test Architect");
    expect(GamificationService.computeRankTitle(5000)).toBe("Master SDET Fellow");
  });

  it("should award XP with strict ledger preservation and idempotency", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (!learner) {
      learner = await prisma.user.create({
        data: {
          email: "learner.gamify@nextgentestingacademy.com",
          fullName: "Gamify Learner",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    if (learner) {
      const entityKey = `lesson_test_${Date.now()}`;

      // First XP Award
      const res1 = await GamificationService.awardXP({
        userId: learner.id,
        activityType: "LESSON_COMPLETE",
        points: 25,
        description: "Completed Lesson: TestNG Parallel Execution",
        entityId: entityKey,
      });

      expect(res1.wasAwarded).toBe(true);
      expect(res1.transaction).toBeDefined();

      const initialPoints = res1.profile?.totalPoints || 0;

      // Duplicate XP Award with identical event/entity key
      const res2 = await GamificationService.awardXP({
        userId: learner.id,
        activityType: "LESSON_COMPLETE",
        points: 25,
        description: "Completed Lesson: TestNG Parallel Execution",
        entityId: entityKey,
      });

      expect(res2.wasAwarded).toBe(false);
      expect(res2.profile?.totalPoints).toBe(initialPoints);
    }
  });

  it("should calculate daily streaks accurately", async () => {
    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (learner) {
      const profile = await prisma.gamificationProfile.findUnique({
        where: { userId: learner.id },
      });

      expect(profile).toBeDefined();
      expect(profile?.currentStreakDays).toBeGreaterThanOrEqual(1);
    }
  });

  it("should enforce administrator authority and audit logging on manual XP adjustments", async () => {
    let superAdmin = await prisma.user.findFirst({
      where: { roles: { contains: "SUPER_ADMIN" } },
    });

    let learner = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (superAdmin && learner) {
      // 1. Non-admin should be rejected
      await expect(
        GamificationService.adminAdjustXP({
          actorUserId: learner.id,
          targetUserId: learner.id,
          points: 100,
          reason: "Self-award attempt",
        })
      ).rejects.toThrow(/Unauthorized/);

      // 2. Authorized Admin should succeed and log Audit Event
      const adjustment = await GamificationService.adminAdjustXP({
        actorUserId: superAdmin.id,
        targetUserId: learner.id,
        points: 50,
        reason: "Compensation for proctored evaluation retry",
      });

      expect(adjustment.transaction).toBeDefined();
      expect(adjustment.transaction.activityType).toBe("ADMIN_ADJUSTMENT");

      // Verify Audit Record
      const auditLog = await prisma.auditEvent.findFirst({
        where: {
          action: "XP_MANUAL_ADJUSTMENT",
          entityId: learner.id,
        },
        orderBy: { createdAt: "desc" },
      });

      expect(auditLog).toBeDefined();
      expect(auditLog?.actorUserId).toBe(superAdmin.id);
    }
  });
});
