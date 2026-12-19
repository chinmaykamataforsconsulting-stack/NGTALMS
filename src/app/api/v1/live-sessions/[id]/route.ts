import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { LiveTrainingService } from "@/lib/services/live-training.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let actorUserId: string | undefined = undefined;

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) actorUserId = payload.userId;
    }

    const session = await LiveTrainingService.getSessionDetails(params.id, actorUserId);

    return NextResponse.json({
      success: true,
      data: session,
    });
  } catch (error: any) {
    console.error("Fetch session detail error:", error);
    const status = error.message?.includes("not found") ? 404 : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch session" } },
      { status }
    );
  }
}
