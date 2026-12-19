import { prisma } from "@/lib/prisma";

export interface OperationalMetrics {
  totalLearners: number;
  totalInstructors: number;
  totalCourses: number;
  publishedCourses: number;
  draftCourses: number;
  totalOrders: number;
  totalRevenue: number;
  certificatesIssued: number;
  totalAuditEvents: number;
}

export class AdminGovernanceService {
  /**
   * Retrieves platform-wide operational KPIs from authoritative database models.
   */
  static async getOperationalMetrics(): Promise<OperationalMetrics> {
    const totalLearners = await prisma.user.count({
      where: { roles: { contains: "LEARNER" } },
    });

    const totalInstructors = await prisma.user.count({
      where: { roles: { contains: "INSTRUCTOR" } },
    });

    const totalCourses = await prisma.course.count();
    const publishedCourses = await prisma.course.count({ where: { status: "PUBLISHED" } });
    const draftCourses = await prisma.course.count({ where: { status: "DRAFT" } });

    const totalOrders = await prisma.order.count();
    const revenueAgg = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { status: "SUCCESS" },
    });

    const certificatesIssued = await prisma.certificate.count({
      where: { isRevoked: false },
    });

    const totalAuditEvents = await prisma.auditEvent.count();

    return {
      totalLearners,
      totalInstructors,
      totalCourses,
      publishedCourses,
      draftCourses,
      totalOrders,
      totalRevenue: revenueAgg._sum.totalAmount || 0,
      certificatesIssued,
      totalAuditEvents,
    };
  }

  /**
   * Updates a user's system role with privilege escalation guards and audit logging.
   */
  static async updateUserRole(params: {
    actorUserId: string;
    targetUserId: string;
    newRole: string;
  }) {
    const { actorUserId, targetUserId, newRole } = params;

    // 1. Verify actor has administrative permissions
    const actor = await prisma.user.findUnique({
      where: { id: actorUserId },
      select: { id: true, email: true, roles: true },
    });

    if (!actor) {
      throw new Error("Unauthorized: Actor identity could not be verified.");
    }

    const actorRoles = actor.roles.split(",").map((r) => r.trim());
    const isSuperAdmin = actorRoles.includes("SUPER_ADMIN");
    const isAdmin = actorRoles.includes("ADMIN") || isSuperAdmin;

    if (!isAdmin) {
      throw new Error("Unauthorized: Only administrators may modify user roles.");
    }

    // 2. Privilege Escalation Protection: Only SUPER_ADMIN can assign SUPER_ADMIN or ADMIN roles
    if ((newRole.includes("SUPER_ADMIN") || newRole.includes("ADMIN")) && !isSuperAdmin) {
      throw new Error("Forbidden: Only a Super Administrator can assign administrative roles.");
    }

    // 3. Update Target User Role and Audit Transactionally
    return await prisma.$transaction(async (tx) => {
      const targetUser = await tx.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) throw new Error("Target user not found.");

      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { roles: newRole },
      });

      await tx.auditEvent.create({
        data: {
          actorUserId,
          action: "ROLE_CHANGED",
          entityType: "User",
          entityId: targetUserId,
          metadata: JSON.stringify({
            previousRoles: targetUser.roles,
            newRoles: newRole,
            targetEmail: targetUser.email,
          }),
        },
      });

      return updated;
    });
  }

  /**
   * Toggles a user's active/suspended status with audit logging.
   */
  static async toggleUserStatus(params: {
    actorUserId: string;
    targetUserId: string;
    isActive: boolean;
  }) {
    const { actorUserId, targetUserId, isActive } = params;

    return await prisma.$transaction(async (tx) => {
      const targetUser = await tx.user.findUnique({ where: { id: targetUserId } });
      if (!targetUser) throw new Error("Target user not found.");

      const updated = await tx.user.update({
        where: { id: targetUserId },
        data: { isActive },
      });

      await tx.auditEvent.create({
        data: {
          actorUserId,
          action: isActive ? "USER_RESTORED" : "USER_SUSPENDED",
          entityType: "User",
          entityId: targetUserId,
          metadata: JSON.stringify({ targetEmail: targetUser.email, isActive }),
        },
      });

      return updated;
    });
  }

  /**
   * Manages course lifecycle status (PUBLISHED, DRAFT, ARCHIVED) with audit logging.
   */
  static async manageCourseStatus(params: {
    actorUserId: string;
    courseId: string;
    status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  }) {
    const { actorUserId, courseId, status } = params;

    return await prisma.$transaction(async (tx) => {
      const course = await tx.course.findUnique({ where: { id: courseId } });
      if (!course) throw new Error("Course not found.");

      const updated = await tx.course.update({
        where: { id: courseId },
        data: { status, updatedAt: new Date() },
      });

      await tx.auditEvent.create({
        data: {
          actorUserId,
          action: `COURSE_${status}`,
          entityType: "Course",
          entityId: courseId,
          metadata: JSON.stringify({ courseTitle: course.title, previousStatus: course.status, newStatus: status }),
        },
      });

      return updated;
    });
  }

  /**
   * Revokes an issued certificate with mandatory reason and immutable audit log.
   */
  static async revokeCertificate(params: {
    actorUserId: string;
    certificateId: string;
    reason: string;
  }) {
    const { actorUserId, certificateId, reason } = params;

    return await prisma.$transaction(async (tx) => {
      const cert = await tx.certificate.findFirst({
        where: {
          OR: [{ id: certificateId }, { certificateNumber: certificateId }],
        },
      });

      if (!cert) throw new Error("Certificate not found.");

      const updated = await tx.certificate.update({
        where: { id: cert.id },
        data: {
          isRevoked: true,
          revokedReason: reason.trim(),
          revokedAt: new Date(),
        },
      });

      await tx.auditEvent.create({
        data: {
          actorUserId,
          action: "CERTIFICATE_REVOKED",
          entityType: "Certificate",
          entityId: cert.id,
          metadata: JSON.stringify({
            certificateNumber: cert.certificateNumber,
            recipientName: cert.recipientName,
            reason,
          }),
        },
      });

      return updated;
    });
  }

  /**
   * Creates a promotional coupon with validation and audit logging.
   */
  static async createCoupon(params: {
    actorUserId: string;
    code: string;
    discountType: "PERCENTAGE" | "FIXED";
    discountValue: number;
    minOrderAmount?: number;
    maxDiscountCap?: number;
    validDays?: number;
  }) {
    const { actorUserId, code, discountType, discountValue, minOrderAmount, maxDiscountCap, validDays } = params;

    const normalizedCode = code.toUpperCase().trim();
    const existing = await prisma.coupon.findUnique({ where: { code: normalizedCode } });
    if (existing) throw new Error("Coupon code already exists.");

    const now = new Date();
    const validUntil = new Date();
    validUntil.setDate(now.getDate() + (validDays || 30));

    return await prisma.$transaction(async (tx) => {
      const coupon = await tx.coupon.create({
        data: {
          code: normalizedCode,
          discountType,
          discountValue,
          minOrderAmount: minOrderAmount || 0.0,
          maxDiscountCap: maxDiscountCap || null,
          validFrom: now,
          validUntil,
          isActive: true,
        },
      });

      await tx.auditEvent.create({
        data: {
          actorUserId,
          action: "COUPON_CREATED",
          entityType: "Coupon",
          entityId: coupon.id,
          metadata: JSON.stringify({ code: normalizedCode, discountType, discountValue }),
        },
      });

      return coupon;
    });
  }
}
