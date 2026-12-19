import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  // 1. Enforce Admin Authorization
  const sessionCookie = req.cookies.get("ngta_session")?.value;
  if (!sessionCookie) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const session = verifyToken(sessionCookie);
  if (!session || !session.roles.some((r) => r === "ADMIN" || r === "SUPER_ADMIN")) {
    return NextResponse.json({ success: false, error: "Forbidden: Admin access required" }, { status: 403 });
  }

  const isProd = process.env.NODE_ENV === "production";

  // 2. Assess Component Readiness Without Leaking Secret Values
  const readiness = {
    environment: process.env.NODE_ENV || "development",
    evaluatedAt: new Date().toISOString(),
    capabilities: {
      database: {
        configured: Boolean(process.env.DATABASE_URL),
        status: process.env.DATABASE_URL ? "CONFIGURED" : "MISSING",
      },
      authentication: {
        configured: Boolean(process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 16),
        status: process.env.JWT_SECRET ? "CONFIGURED" : "MISSING",
      },
      paymentsRazorpay: {
        configured: Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
        webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
        status: process.env.RAZORPAY_KEY_SECRET ? "CONFIGURED" : isProd ? "CAPABILITY_REQUIRED" : "NOT_CONFIGURED",
      },
      emailResend: {
        configured: Boolean(process.env.RESEND_API_KEY),
        status: process.env.RESEND_API_KEY ? "CONFIGURED" : isProd ? "CAPABILITY_REQUIRED" : "NOT_CONFIGURED",
      },
      whatsappMeta: {
        configured: Boolean(process.env.WHATSAPP_ACCESS_TOKEN),
        status: process.env.WHATSAPP_ACCESS_TOKEN ? "CONFIGURED" : isProd ? "CAPABILITY_REQUIRED" : "NOT_CONFIGURED",
      },
      zoomVirtualClassroom: {
        configured: Boolean(process.env.ZOOM_CLIENT_ID && process.env.ZOOM_CLIENT_SECRET),
        status: process.env.ZOOM_CLIENT_SECRET ? "CONFIGURED" : isProd ? "CAPABILITY_REQUIRED" : "NOT_CONFIGURED",
      },
      redisRateLimiting: {
        configured: Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN),
        status: process.env.UPSTASH_REDIS_REST_URL ? "CONFIGURED" : isProd ? "CAPABILITY_REQUIRED" : "NOT_CONFIGURED",
      },
      schedulerCron: {
        configured: Boolean(process.env.CRON_SECRET),
        status: process.env.CRON_SECRET ? "CONFIGURED" : isProd ? "CAPABILITY_REQUIRED" : "NOT_CONFIGURED",
      },
      sentryObservability: {
        configured: Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN),
        status: process.env.NEXT_PUBLIC_SENTRY_DSN ? "CONFIGURED" : isProd ? "CAPABILITY_REQUIRED" : "NOT_CONFIGURED",
      },
    },
  };

  return NextResponse.json({
    success: true,
    data: readiness,
  });
}
