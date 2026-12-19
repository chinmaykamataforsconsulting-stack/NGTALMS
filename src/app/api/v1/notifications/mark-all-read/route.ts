import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { NotificationService } from "@/lib/services/notification.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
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

    await NotificationService.markAllAsRead(userId);

    return NextResponse.json({
      success: true,
      message: "All notifications marked as read.",
    });
  } catch (error: any) {
    console.error("Mark all notifications read error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to mark all as read" } },
      { status: 500 }
    );
  }
}
