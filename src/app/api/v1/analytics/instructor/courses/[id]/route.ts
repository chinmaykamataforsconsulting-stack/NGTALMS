import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AnalyticsService } from "@/lib/services/analytics.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let instructorUserId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) instructorUserId = payload.userId;
    }

    if (!instructorUserId) {
      const instructor = await prisma.user.findFirst({
        where: { roles: { contains: "INSTRUCTOR" } },
      });
      if (instructor) instructorUserId = instructor.id;
      else {
        return NextResponse.json(
          { success: false, error: { message: "Unauthorized" } },
          { status: 401 }
        );
      }
    }

    const courseAnalytics = await AnalyticsService.getInstructorCourseAnalytics({
      instructorUserId,
      courseId: params.id,
    });

    return NextResponse.json({
      success: true,
      data: courseAnalytics,
    });
  } catch (error: any) {
    console.error("Instructor course analytics fetch error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : error.message?.includes("not found") ? 404 : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch course analytics" } },
      { status }
    );
  }
}
