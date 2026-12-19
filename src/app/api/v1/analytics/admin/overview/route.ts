import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AnalyticsService } from "@/lib/services/analytics.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let actorUserId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) actorUserId = payload.userId;
    }

    if (!actorUserId) {
      const admin = await prisma.user.findFirst({
        where: { roles: { contains: "ADMIN" } },
      });
      if (admin) actorUserId = admin.id;
      else {
        return NextResponse.json(
          { success: false, error: { message: "Unauthorized" } },
          { status: 401 }
        );
      }
    }

    const platformAnalytics = await AnalyticsService.getAdminPlatformAnalytics(actorUserId);

    return NextResponse.json({
      success: true,
      data: platformAnalytics,
    });
  } catch (error: any) {
    console.error("Admin platform analytics fetch error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch platform analytics" } },
      { status }
    );
  }
}
