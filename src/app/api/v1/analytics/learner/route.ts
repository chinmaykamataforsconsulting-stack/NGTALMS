import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AnalyticsService } from "@/lib/services/analytics.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) userId = payload.userId;
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized" } },
        { status: 401 }
      );
    }

    const analytics = await AnalyticsService.getLearnerAnalytics(userId);

    return NextResponse.json({
      success: true,
      data: analytics,
    });
  } catch (error: any) {
    console.error("Learner analytics fetch error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch learner analytics" } },
      { status: 500 }
    );
  }
}
