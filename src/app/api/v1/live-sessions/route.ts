import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { LiveTrainingService } from "@/lib/services/live-training.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const sessions = await LiveTrainingService.getPublicSessions();
    return NextResponse.json({
      success: true,
      data: sessions,
    });
  } catch (error: any) {
    console.error("Fetch live sessions error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch live sessions" } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let actorUserId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) actorUserId = payload.userId;
    }

    if (!actorUserId) {
      const instructor = await prisma.user.findFirst({
        where: { roles: { contains: "INSTRUCTOR" } },
      });
      if (instructor) actorUserId = instructor.id;
      else {
        return NextResponse.json(
          { success: false, error: { message: "Unauthorized" } },
          { status: 401 }
        );
      }
    }

    const body = await req.json();
    const { title, description, sessionType, courseId, scheduledStart, scheduledEnd, maxCapacity } = body;

    if (!title || !scheduledStart || !scheduledEnd) {
      return NextResponse.json(
        { success: false, error: { message: "Title, start time, and end time are required." } },
        { status: 400 }
      );
    }

    const session = await LiveTrainingService.createSession({
      actorUserId,
      title,
      description,
      sessionType,
      courseId,
      scheduledStart: new Date(scheduledStart),
      scheduledEnd: new Date(scheduledEnd),
      maxCapacity: maxCapacity ? parseInt(maxCapacity) : 100,
    });

    return NextResponse.json({
      success: true,
      data: session,
      message: "Live session scheduled successfully!",
    });
  } catch (error: any) {
    console.error("Create live session error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to create live session" } },
      { status }
    );
  }
}
