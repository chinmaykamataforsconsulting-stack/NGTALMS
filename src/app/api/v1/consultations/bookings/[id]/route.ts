import { NextRequest, NextResponse } from "next/server";
import { ConsultationService } from "@/lib/services/consultation.service";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string | null = null;
    let userRoles: string = "";
    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) {
        userId = payload.userId;
        userRoles = payload.roles.join(",");
      }
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required." } },
        { status: 401 }
      );
    }

    const booking = await ConsultationService.getBookingById(params.id, userId, userRoles);

    return NextResponse.json({
      success: true,
      data: booking,
    });
  } catch (error: any) {
    console.error("Fetch booking error:", error);
    const status = error.message?.includes("Forbidden") ? 403 : error.message?.includes("not found") ? 404 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch booking" } },
      { status }
    );
  }
}
