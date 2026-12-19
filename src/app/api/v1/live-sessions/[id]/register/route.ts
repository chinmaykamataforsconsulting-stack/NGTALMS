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
        { success: false, error: { message: "Unauthorized: Please log in to register." } },
        { status: 401 }
      );
    }

    const result = await LiveTrainingService.registerLearner({
      userId,
      liveSessionId: params.id,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: result.message,
    });
  } catch (error: any) {
    console.error("Register live session error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to register for session" } },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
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

    const result = await LiveTrainingService.cancelRegistration({
      userId,
      liveSessionId: params.id,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Cancel registration error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to cancel registration" } },
      { status: 400 }
    );
  }
}
