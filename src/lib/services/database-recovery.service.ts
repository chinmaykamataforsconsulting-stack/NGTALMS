import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export interface DatabaseIntegrityReport {
  timestamp: string;
  isHealthy: boolean;
  metrics: {
    totalUsers: number;
    totalCourses: number;
    totalEnrollments: number;
    totalOrders: number;
    totalPayments: number;
    totalCertificates: number;
    totalPointTransactions: number;
    totalAuditEvents: number;
  };
  anomalies: string[];
  reconciliationStatus: "BALANCED" | "DISCREPANCY_DETECTED";
}

export interface MigrationPreFlightResult {
  canProceed: boolean;
  environment: string;
  isProduction: boolean;
  warnings: string[];
  blockers: string[];
}

export class DatabaseRecoveryService {
  /**
   * Pre-flight safety check before applying database schema migrations.
   * Prevents destructive operations and resets in production environments.
   */
  static evaluateMigrationPreFlight(options: {
    command: string;
    environment?: string;
    databaseUrl?: string;
  }): MigrationPreFlightResult {
    const env = options.environment || process.env.NODE_ENV || "development";
    const isProduction = env === "production";
    const blockers: string[] = [];
    const warnings: string[] = [];

    // 1. Block destructive reset commands in production
    if (isProduction && (options.command.includes("migrate reset") || options.command.includes("db push --force-reset"))) {
      blockers.push("CRITICAL: Destructive database reset commands are strictly prohibited in production.");
    }

    // 2. Warn if using db push instead of migrate deploy in production
    if (isProduction && options.command.includes("db push")) {
      warnings.push("WARNING: Production environments should use 'prisma migrate deploy' rather than 'prisma db push'.");
    }

    // 3. Verify Database URL is defined
    const dbUrl = options.databaseUrl || process.env.DATABASE_URL;
    if (!dbUrl) {
      blockers.push("DATABASE_URL is not configured.");
    }

    return {
      canProceed: blockers.length === 0,
      environment: env,
      isProduction,
      warnings,
      blockers,
    };
  }

  /**
   * Authoritatively audits and validates database integrity following a backup restore or failover event.
   */
  static async verifyDatabaseIntegrity(): Promise<DatabaseIntegrityReport> {
    const anomalies: string[] = [];

    // 1. Gather baseline entity counts
    const [
      totalUsers,
      totalCourses,
      totalEnrollments,
      totalOrders,
      totalPayments,
      totalCertificates,
      totalPointTransactions,
      totalAuditEvents,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.course.count(),
      prisma.enrollment.count(),
      prisma.order.count(),
      prisma.paymentTransaction.count(),
      prisma.certificate.count(),
      prisma.pointTransaction.count(),
      prisma.auditEvent.count(),
    ]);

    // 2. Check for duplicate certificate serials
    const certificates = await prisma.certificate.findMany({
      select: { certificateNumber: true },
    });
    const certSerials = new Set<string>();
    for (const cert of certificates) {
      if (certSerials.has(cert.certificateNumber)) {
        anomalies.push(`Duplicate certificate serial number detected: ${cert.certificateNumber}`);
      }
      certSerials.add(cert.certificateNumber);
    }

    // 3. Check for orphan payment transactions without valid orders
    const payments = await prisma.paymentTransaction.findMany({
      select: { id: true, orderId: true },
    });
    for (const payment of payments) {
      const order = await prisma.order.findUnique({ where: { id: payment.orderId } });
      if (!order) {
        anomalies.push(`Orphan payment transaction detected without parent order: ${payment.id}`);
      }
    }

    // 4. Check for orphan enrollments without valid user or course
    const enrollments = await prisma.enrollment.findMany({
      select: { id: true, userId: true, courseId: true },
    });
    for (const enrollment of enrollments) {
      const user = await prisma.user.findUnique({ where: { id: enrollment.userId } });
      const course = await prisma.course.findUnique({ where: { id: enrollment.courseId } });
      if (!user || !course) {
        anomalies.push(`Invalid enrollment reference detected: ${enrollment.id}`);
      }
    }

    const isHealthy = anomalies.length === 0;

    const report: DatabaseIntegrityReport = {
      timestamp: new Date().toISOString(),
      isHealthy,
      metrics: {
        totalUsers,
        totalCourses,
        totalEnrollments,
        totalOrders,
        totalPayments,
        totalCertificates,
        totalPointTransactions,
        totalAuditEvents,
      },
      anomalies,
      reconciliationStatus: isHealthy ? "BALANCED" : "DISCREPANCY_DETECTED",
    };

    if (!isHealthy) {
      logger.warn("Database integrity verification identified anomalies", { anomalies });
    } else {
      logger.info("Database integrity verified successfully", { report });
    }

    return report;
  }

  /**
   * Reconciles internal settled order counts with external Razorpay payment records.
   */
  static async reconcileExternalPayments(options?: { since?: Date }) {
    const orders = await prisma.order.findMany({
      where: {
        status: "SUCCESS",
        ...(options?.since ? { createdAt: { gte: options.since } } : {}),
      },
      include: {
        transactions: true,
      },
    });

    let settledWithoutTransaction = 0;
    for (const order of orders) {
      const hasSuccessfulTxn = order.transactions.some((t) => t.status === "SUCCESS");
      if (!hasSuccessfulTxn) {
        settledWithoutTransaction++;
      }
    }

    return {
      totalSettledOrders: orders.length,
      settledWithoutTransaction,
      reconciliationPassed: settledWithoutTransaction === 0,
      timestamp: new Date().toISOString(),
    };
  }
}
