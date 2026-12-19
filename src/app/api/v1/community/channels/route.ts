import { NextRequest, NextResponse } from "next/server";
import { CommunityService } from "@/lib/services/community.service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const channels = await CommunityService.getChannels();
    return NextResponse.json({
      success: true,
      data: channels,
    });
  } catch (error: any) {
    console.error("Fetch channels error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch channels" } },
      { status: 500 }
    );
  }
}
