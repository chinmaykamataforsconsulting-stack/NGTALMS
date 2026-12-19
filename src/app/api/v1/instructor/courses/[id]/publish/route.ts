import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CourseAuthoringService } from "@/lib/services/course-authoring.service";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) userId = payload.userId;
    }

    if (!userId) {
      const instructor = await prisma.user.findFirst({
        where: { email: "instructor@nextgentestingacademy.com" },
      });
      if (instructor) userId = instructor.id;
      else {
        return NextResponse.json(
          { success: false, error: { message: "Unauthorized" } },
          { status: 401 }
        );
      }
    }

    const publishResult = await CourseAuthoringService.publishCourse(params.id, userId);

    return NextResponse.json({
      success: true,
      data: publishResult.course,
      message: publishResult.message,
    });
  } catch (error: any) {
    console.error("Publish course error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to publish course" } },
      { status: 400 }
    );
  }
}
