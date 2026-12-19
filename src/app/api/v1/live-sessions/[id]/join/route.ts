import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { LiveTrainingService } from "@/lib/services/live-training.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) userId = payload.userId;
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized: Please log in to join." } },
        { status: 401 }
      );
    }

    // 1. Fetch authorized session details
    const sessionDetails = await LiveTrainingService.getSessionDetails(params.id, userId);

    if (!sessionDetails.meetingUrl) {
      return NextResponse.json(
        {
          success: false,
          error: { message: "Unauthorized: You must be registered to join this live classroom." },
        },
        { status: 403 }
      );
    }

    // 2. Record attendance
    await LiveTrainingService.recordAttendance({
      userId,
      liveSessionId: params.id,
    });

    return NextResponse.json({
      success: true,
      data: {
        meetingUrl: sessionDetails.meetingUrl,
        title: sessionDetails.title,
        status: sessionDetails.status,
      },
    });
  } catch (error: any) {
    console.error("Join live session error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to join live session" } },
      { status }
    );
  }
}
