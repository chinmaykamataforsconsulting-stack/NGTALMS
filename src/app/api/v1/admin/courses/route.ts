import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AdminGovernanceService } from "@/lib/services/admin-governance.service";

export async function GET(req: NextRequest) {
  try {
    const courses = await prisma.course.findMany({
      include: {
        category: true,
        instructors: { include: { user: true } },
        enrollments: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: courses,
    });
  } catch (error: any) {
    console.error("Admin fetch courses error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch courses" } },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let actorUserId = "";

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

    const body = await req.json();
    const { courseId, status } = body;

    const updated = await AdminGovernanceService.manageCourseStatus({
      actorUserId,
      courseId,
      status,
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: `Course status changed to ${status}.`,
    });
  } catch (error: any) {
    console.error("Admin course update error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to update course" } },
      { status: 400 }
    );
  }
}
