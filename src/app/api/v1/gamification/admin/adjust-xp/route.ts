import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { GamificationService } from "@/lib/services/gamification.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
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

    const body = await req.json();
    const { targetUserId, points, reason } = body;

    if (!targetUserId || points === undefined || !reason) {
      return NextResponse.json(
        { success: false, error: { message: "Target user ID, points amount, and reason are required." } },
        { status: 400 }
      );
    }

    const result = await GamificationService.adminAdjustXP({
      actorUserId,
      targetUserId,
      points: parseInt(points),
      reason: String(reason),
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: "XP adjustment recorded in ledger and audited.",
    });
  } catch (error: any) {
    console.error("Admin XP adjustment error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to adjust XP" } },
      { status }
    );
  }
}
