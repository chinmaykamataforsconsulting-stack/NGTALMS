import { NextRequest, NextResponse } from "next/server";
import { ConsultationService } from "@/lib/services/consultation.service";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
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

    const bookings = await ConsultationService.getLearnerBookings(userId);

    return NextResponse.json({
      success: true,
      data: bookings,
    });
  } catch (error: any) {
    console.error("Fetch learner bookings error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch bookings" } },
      { status: 500 }
    );
  }
}
