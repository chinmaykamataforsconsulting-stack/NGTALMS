import { NextRequest, NextResponse } from "next/server";
import { GamificationService } from "@/lib/services/gamification.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get("limit") || "10");

    const leaderboard = await GamificationService.getLeaderboard(limit);

    return NextResponse.json({
      success: true,
      data: leaderboard,
    });
  } catch (error: any) {
    console.error("Leaderboard fetch error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch leaderboard" } },
      { status: 500 }
    );
  }
}
