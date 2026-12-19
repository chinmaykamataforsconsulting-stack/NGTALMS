import { describe, it, expect } from "vitest";
import { AdminGovernanceService } from "../src/lib/services/admin-governance.service";
import { prisma } from "../src/lib/prisma";

describe("Admin Control Center & Governance Operations", () => {
  it("should calculate authoritative platform-wide operational KPIs", async () => {
    const metrics = await AdminGovernanceService.getOperationalMetrics();
    expect(metrics).toBeDefined();
    expect(typeof metrics.totalLearners).toBe("number");
    expect(typeof metrics.totalCourses).toBe("number");
    expect(typeof metrics.totalOrders).toBe("number");
    expect(typeof metrics.totalRevenue).toBe("number");
    expect(typeof metrics.certificatesIssued).toBe("number");
  });

  it("should prevent privilege escalation when a non-SuperAdmin attempts to assign SUPER_ADMIN role", async () => {
    // 1. Resolve or create non-SuperAdmin actor (e.g. standard ADMIN)
    let standardAdmin = await prisma.user.findFirst({
      where: { roles: "ADMIN" },
    });

    if (!standardAdmin) {
      standardAdmin = await prisma.user.create({
        data: {
          email: "admin.standard@nextgentestingacademy.com",
          fullName: "Standard Admin",
          passwordHash: "hash123",
          roles: "ADMIN",
        },
      });
    }

    // 2. Resolve a target user
    let targetUser = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (!targetUser) {
      targetUser = await prisma.user.create({
        data: {
          email: "target.test@nextgentestingacademy.com",
          fullName: "Target User",
          passwordHash: "hash123",
          roles: "LEARNER",
        },
      });
    }

    // Attempting to grant SUPER_ADMIN as a standard ADMIN must be rejected
    await expect(
      AdminGovernanceService.updateUserRole({
        actorUserId: standardAdmin.id,
        targetUserId: targetUser.id,
        newRole: "SUPER_ADMIN",
      })
    ).rejects.toThrow(/Forbidden/);
  });

  it("should successfully update roles and create an immutable AuditEvent when authorized", async () => {
    let superAdmin = await prisma.user.findFirst({
      where: { roles: { contains: "SUPER_ADMIN" } },
    });

    if (!superAdmin) {
      superAdmin = await prisma.user.create({
        data: {
          email: "superadmin.test@nextgentestingacademy.com",
          fullName: "Super Admin",
          passwordHash: "hash123",
          roles: "SUPER_ADMIN",
        },
      });
    }

    let targetUser = await prisma.user.findFirst({
      where: { email: "learner@nextgentestingacademy.com" },
    });

    if (superAdmin && targetUser) {
      const updatedUser = await AdminGovernanceService.updateUserRole({
        actorUserId: superAdmin.id,
        targetUserId: targetUser.id,
        newRole: "CONTENT_MANAGER",
      });

      expect(updatedUser.roles).toBe("CONTENT_MANAGER");

      // Verify Audit Event created
      const auditLog = await prisma.auditEvent.findFirst({
        where: {
          action: "ROLE_CHANGED",
          entityId: targetUser.id,
        },
        orderBy: { createdAt: "desc" },
      });

      expect(auditLog).toBeDefined();
      expect(auditLog?.actorUserId).toBe(superAdmin.id);
    }
  });

  it("should revoke a certificate with audit trail and immediate invalidation", async () => {
    let superAdmin = await prisma.user.findFirst({
      where: { roles: { contains: "SUPER_ADMIN" } },
    });

    if (!superAdmin) {
      superAdmin = await prisma.user.findFirst();
    }

    // Always create a dedicated isolated test certificate so we never mutate real learner certificates
    const course = await prisma.course.findFirst();
    const testCertNumber = `NGTA-2026-GOV-TEST-${Date.now()}`;
    const cert = await prisma.certificate.create({
      data: {
        certificateNumber: testCertNumber,
        userId: superAdmin!.id,
        courseId: course?.id || "demo-course",
        recipientName: "Governance Test Student",
        courseTitle: course?.title || "Selenium with Java - AI Integrated Masterclass",
        qrVerificationUrl: `http://localhost:3000/verify-certificate/${testCertNumber}`,
      },
    });

    if (superAdmin && cert) {
      const revoked = await AdminGovernanceService.revokeCertificate({
        actorUserId: superAdmin.id,
        certificateId: cert.id,
        reason: "Academic integrity violation during proctored evaluation",
      });

      expect(revoked.isRevoked).toBe(true);
      expect(revoked.revokedReason).toContain("Academic integrity violation");

      // Verify Audit Event
      const auditLog = await prisma.auditEvent.findFirst({
        where: {
          action: "CERTIFICATE_REVOKED",
          entityId: cert.id,
        },
        orderBy: { createdAt: "desc" },
      });

      expect(auditLog).toBeDefined();
    }
  });
});
