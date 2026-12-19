import { prisma } from "@/lib/prisma";

export type GamificationActivityType =
  | "ENROLLMENT_BONUS"
  | "LESSON_COMPLETE"
  | "QUIZ_PASS"
  | "COURSE_COMPLETE"
  | "CERTIFICATE_ISSUED"
  | "DAILY_STREAK_BONUS"
  | "COMMUNITY_HELP"
  | "LIVE_ATTEND"
  | "ADMIN_ADJUSTMENT";

export class GamificationService {
  /**
   * Authoritatively computes rank title from total XP points.
   * Business Rule Classification: EXISTING_IMPLEMENTATION_RULE
   */
  static computeRankTitle(totalPoints: number): string {
    if (totalPoints >= 5000) return "Master SDET Fellow";
    if (totalPoints >= 3000) return "Principal Test Architect";
    if (totalPoints >= 1500) return "Senior SDET Specialist";
    if (totalPoints >= 500) return "Junior Automation Engineer";
    return "Novice QA Tester";
  }

  /**
   * Formats a Date object to YYYY-MM-DD string in UTC/local calendar day.
   */
  static getCalendarDateString(date: Date = new Date()): string {
    return date.toISOString().split("T")[0];
  }

  /**
   * Awards XP points to a learner with strict idempotency and ledger preservation.
   * Protects against client-side XP tampering.
   */
  static async awardXP(params: {
    userId: string;
    activityType: GamificationActivityType;
    points: number;
    description: string;
    entityId?: string;
  }) {
    const { userId, activityType, points, description, entityId } = params;

    // 1. Check idempotency: If point transaction exists for this specific action/entity, do not duplicate
    const deduplicationKey = entityId ? `${description} [Entity: ${entityId}]` : description;

    const existingTx = await prisma.pointTransaction.findFirst({
      where: {
        userId,
        activityType,
        description: deduplicationKey,
      },
    });

    if (existingTx) {
      console.log(`[GAMIFICATION IDEMPOTENCY] Skipped duplicate XP award for ${userId} (${activityType})`);
      const profile = await prisma.gamificationProfile.findUnique({ where: { userId } });
      return { transaction: existingTx, profile, wasAwarded: false };
    }

    // 2. Atomic Transaction: Record Ledger, Increment Points, Maintain Streak & Update Rank
    return await prisma.$transaction(async (tx) => {
      // Create Ledger Entry
      const transaction = await tx.pointTransaction.create({
        data: {
          userId,
          points,
          activityType,
          description: deduplicationKey,
        },
      });

      // Update Streak and Profile
      const today = this.getCalendarDateString();
      const existingProfile = await tx.gamificationProfile.findUnique({
        where: { userId },
      });

      let currentStreakDays = 1;
      let longestStreakDays = 1;
      let totalPoints = points;

      if (existingProfile) {
        totalPoints = existingProfile.totalPoints + points;
        const lastDate = existingProfile.lastActivityDate;

        if (lastDate === today) {
          // Same day activity - preserve streak
          currentStreakDays = existingProfile.currentStreakDays;
          longestStreakDays = existingProfile.longestStreakDays;
        } else {
          // Check if last activity was yesterday
          const yesterday = new Date();
          yesterday.setDate(yesterday.getDate() - 1);
          const yesterdayStr = this.getCalendarDateString(yesterday);

          if (lastDate === yesterdayStr) {
            currentStreakDays = existingProfile.currentStreakDays + 1;
            longestStreakDays = Math.max(existingProfile.longestStreakDays, currentStreakDays);
          } else {
            // Missed a day: reset streak to 1
            currentStreakDays = 1;
            longestStreakDays = existingProfile.longestStreakDays;
          }
        }
      }

      const rankTitle = this.computeRankTitle(totalPoints);

      const profile = await tx.gamificationProfile.upsert({
        where: { userId },
        update: {
          totalPoints,
          currentStreakDays,
          longestStreakDays,
          lastActivityDate: today,
          currentRankTitle: rankTitle,
        },
        create: {
          userId,
          totalPoints,
          currentStreakDays: 1,
          longestStreakDays: 1,
          lastActivityDate: today,
          currentRankTitle: rankTitle,
        },
      });

      return { transaction, profile, wasAwarded: true };
    });
  }

  /**
   * Idempotently awards a badge to a learner.
   */
  static async awardBadge(userId: string, badgeSlug: string) {
    const badge = await prisma.badge.findUnique({
      where: { slug: badgeSlug },
    });

    if (!badge) return null;

    const existingBadge = await prisma.userBadge.findUnique({
      where: {
        userId_badgeId: {
          userId,
          badgeId: badge.id,
        },
      },
    });

    if (existingBadge) {
      return { badge, isNew: false };
    }

    const userBadge = await prisma.userBadge.create({
      data: {
        userId,
        badgeId: badge.id,
      },
    });

    return { badge, isNew: true };
  }

  /**
   * Retrieves full gamification profile, XP history, and badges for a learner.
   */
  static async getProfile(userId: string) {
    let profile = await prisma.gamificationProfile.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, fullName: true, email: true } },
      },
    });

    if (!profile) {
      profile = await prisma.gamificationProfile.create({
        data: {
          userId,
          totalPoints: 0,
          currentStreakDays: 0,
          longestStreakDays: 0,
          currentRankTitle: "Novice QA Tester",
        },
        include: {
          user: { select: { id: true, fullName: true, email: true } },
        },
      });
    }

    const recentTransactions = await prisma.pointTransaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    const userBadges = await prisma.userBadge.findMany({
      where: { userId },
      include: { badge: true },
      orderBy: { awardedAt: "desc" },
    });

    return {
      profile,
      recentTransactions,
      userBadges,
    };
  }

  /**
   * Retrieves global leaderboard with privacy safeguards.
   */
  static async getLeaderboard(limit: number = 10) {
    const profiles = await prisma.gamificationProfile.findMany({
      orderBy: { totalPoints: "desc" },
      take: limit,
      include: {
        user: { select: { id: true, fullName: true } },
      },
    });

    return profiles.map((p, index) => ({
      rank: index + 1,
      userId: p.userId,
      name: p.user?.fullName || "Learner",
      totalXP: p.totalPoints,
      streak: p.currentStreakDays,
      rankTitle: p.currentRankTitle,
    }));
  }

  /**
   * Admin-authorized manual XP adjustments with mandatory audit logging.
   */
  static async adminAdjustXP(params: {
    actorUserId: string;
    targetUserId: string;
    points: number;
    reason: string;
  }) {
    const { actorUserId, targetUserId, points, reason } = params;

    // Verify administrator authority
    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, roles: true },
    });

    if (!actor || (!actor.roles.includes("ADMIN") && !actor.roles.includes("SUPER_ADMIN"))) {
      throw new Error("Unauthorized: Only administrators may execute manual XP adjustments.");
    }

    return await prisma.$transaction(async (tx) => {
      // 1. Ledger Entry
      const transaction = await tx.pointTransaction.create({
        data: {
          userId: targetUserId,
          points,
          activityType: "ADMIN_ADJUSTMENT",
          description: `Admin Adjustment: ${reason.trim()}`,
        },
      });

      // 2. Profile Update
      const profile = await tx.gamificationProfile.upsert({
        where: { userId: targetUserId },
        update: {
          totalPoints: { increment: points },
        },
        create: {
          userId: targetUserId,
          totalPoints: Math.max(0, points),
          currentStreakDays: 1,
          longestStreakDays: 1,
        },
      });

      // 3. Audit Event
      await tx.auditEvent.create({
        data: {
          actorUserId,
          action: "XP_MANUAL_ADJUSTMENT",
          entityType: "User",
          entityId: targetUserId,
          metadata: JSON.stringify({
            pointsAdjusted: points,
            reason: reason.trim(),
            newTotalPoints: profile.totalPoints,
          }),
        },
      });

      return { transaction, profile };
    });
  }
}
