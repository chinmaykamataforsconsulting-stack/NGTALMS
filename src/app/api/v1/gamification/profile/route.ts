import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { GamificationService } from "@/lib/services/gamification.service";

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

    const data = await GamificationService.getProfile(userId);

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error: any) {
    console.error("Gamification profile fetch error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch gamification profile" } },
      { status: 500 }
    );
  }
}
