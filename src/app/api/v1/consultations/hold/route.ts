import { NextRequest, NextResponse } from "next/server";
import { ConsultationService } from "@/lib/services/consultation.service";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string | null = null;
    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) userId = payload.userId;
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required to reserve a slot." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { instructorId, scheduledTime, timezone } = body;

    if (!instructorId || !scheduledTime) {
      return NextResponse.json(
        { success: false, error: { message: "instructorId and scheduledTime are required." } },
        { status: 400 }
      );
    }

    const hold = await ConsultationService.createSlotHold({
      instructorId,
      learnerId: userId,
      scheduledTime,
      timezone,
    });

    return NextResponse.json({
      success: true,
      data: hold,
    });
  } catch (error: any) {
    console.error("Hold creation error:", error);
    const status = error.message?.includes("held by another") || error.message?.includes("already been booked") ? 409 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to reserve slot hold" } },
      { status }
    );
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string | null = null;
    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) userId = payload.userId;
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required." } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const holdId = searchParams.get("holdId");

    if (!holdId) {
      return NextResponse.json(
        { success: false, error: { message: "holdId is required." } },
        { status: 400 }
      );
    }

    const result = await ConsultationService.releaseSlotHold({
      holdId,
      learnerId: userId,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Hold release error:", error);
    const status = error.message?.includes("Forbidden") ? 403 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to release hold" } },
      { status }
    );
  }
}
