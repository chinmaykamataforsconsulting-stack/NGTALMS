import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { NotificationService } from "@/lib/services/notification.service";

export const dynamic = "force-dynamic";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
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

    const updated = await NotificationService.markAsRead(params.id, userId);

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    console.error("Mark notification read error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : error.message?.includes("not found") ? 404 : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to update notification" } },
      { status }
    );
  }
}
