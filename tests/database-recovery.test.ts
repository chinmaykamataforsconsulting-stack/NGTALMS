import { describe, it, expect } from "vitest";
import { DatabaseRecoveryService } from "../src/lib/services/database-recovery.service";
import { prisma } from "../src/lib/prisma";

describe("Phase 24: Database Backup, Restore, Disaster Recovery & Migration Safety", () => {
  it("1, 2, 3, 4 & 26: Production migration command safety and reset protection", () => {
    // 1. In production, destructive migrate reset must be blocked
    const dangerousCheck = DatabaseRecoveryService.evaluateMigrationPreFlight({
      command: "prisma migrate reset --force",
      environment: "production",
      databaseUrl: "postgresql://user:pass@db.example.com/production",
    });

    expect(dangerousCheck.canProceed).toBe(false);
    expect(dangerousCheck.blockers.length).toBeGreaterThan(0);
    expect(dangerousCheck.blockers[0]).toContain("Destructive database reset");

    // 2. Safe production migrate deploy is allowed
    const safeCheck = DatabaseRecoveryService.evaluateMigrationPreFlight({
      command: "prisma migrate deploy",
      environment: "production",
      databaseUrl: "postgresql://user:pass@db.example.com/production",
    });

    expect(safeCheck.canProceed).toBe(true);
    expect(safeCheck.blockers.length).toBe(0);
  });

  it("9, 10, 11, 12, 13, 14 & 15: Post-restore database integrity verification", async () => {
    const report = await DatabaseRecoveryService.verifyDatabaseIntegrity();

    expect(report).toBeDefined();
    expect(report.isHealthy).toBe(true);
    expect(report.reconciliationStatus).toBe("BALANCED");
    expect(report.metrics.totalUsers).toBeGreaterThan(0);
    expect(report.metrics.totalCourses).toBeGreaterThan(0);
    expect(report.anomalies.length).toBe(0);
  });

  it("16, 17, 18 & 19: Duplicate detection across Certificates and Enrollments", async () => {
    // Database schema enforces unique constraints on certificateNumber and userId_courseId
    const certs = await prisma.certificate.findMany({ select: { certificateNumber: true } });
    const serialSet = new Set(certs.map((c) => c.certificateNumber));
    expect(serialSet.size).toBe(certs.length);

    const enrollments = await prisma.enrollment.findMany({ select: { userId: true, courseId: true } });
    const enrollmentKeys = new Set(enrollments.map((e) => `${e.userId}_${e.courseId}`));
    expect(enrollmentKeys.size).toBe(enrollments.length);
  });

  it("25: External payment gateway settlement reconciliation", async () => {
    const recon = await DatabaseRecoveryService.reconcileExternalPayments();

    expect(recon).toBeDefined();
    expect(recon.reconciliationPassed).toBe(true);
    expect(recon.settledWithoutTransaction).toBe(0);
  });
});
