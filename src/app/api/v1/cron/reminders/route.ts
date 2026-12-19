import { NextRequest, NextResponse } from "next/server";
import { schedulerService } from "@/lib/services/scheduler.service";
import { rateLimitService } from "@/lib/services/rate-limit.service";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  const correlationId = logger.generateCorrelationId();

  // 1. Rate Limit Enforcement
  const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const rateLimit = await rateLimitService.check("WEBHOOK", `cron:${clientIp}`);
  if (!rateLimit.success) {
    return NextResponse.json(
      { success: false, error: "Too many cron trigger requests. Please retry later." },
      { status: 429 }
    );
  }

  // 2. Authorization Check (Bearer CRON_SECRET)
  const authHeader = req.headers.get("authorization");
  const cronSecretHeader = req.headers.get("x-cron-secret");
  const expectedSecret = process.env.CRON_SECRET || "dev-cron-secret";

  const bearerToken = authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null;
  const providedSecret = bearerToken || cronSecretHeader;

  if (process.env.NODE_ENV === "production" && !process.env.CRON_SECRET) {
    logger.error("CRON_SECRET is not configured in production", { requestId: correlationId });
    return NextResponse.json(
      { success: false, error: "Scheduler service is not configured for production." },
      { status: 503 }
    );
  }

  if (providedSecret !== expectedSecret) {
    logger.warn("Unauthorized cron trigger attempt", { requestId: correlationId });
    return NextResponse.json(
      { success: false, error: "Unauthorized cron trigger." },
      { status: 401 }
    );
  }

  // 3. Execute Scheduled Jobs
  logger.info("Executing scheduled reminders job", { requestId: correlationId });
  const result = await schedulerService.executeLiveSessionReminders();

  return NextResponse.json({
    success: true,
    data: result,
  });
}
