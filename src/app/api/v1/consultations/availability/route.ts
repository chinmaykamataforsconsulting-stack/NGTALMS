import { NextRequest, NextResponse } from "next/server";
import { ConsultationService } from "@/lib/services/consultation.service";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const instructorId = searchParams.get("instructorId");
    const date = searchParams.get("date");
    const timezone = searchParams.get("timezone") || "Asia/Kolkata";

    if (!instructorId || !date) {
      return NextResponse.json(
        { success: false, error: { message: "instructorId and date (YYYY-MM-DD) are required parameters." } },
        { status: 400 }
      );
    }

    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let requestingUserId: string | undefined = undefined;
    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) {
        requestingUserId = payload.userId;
      }
    }

    const result = await ConsultationService.getAvailableSlots({
      instructorId,
      date,
      timezone,
      requestingUserId,
    });

    return NextResponse.json({
      success: true,
      data: result.slots,
      message: result.message,
    });
  } catch (error: any) {
    console.error("Availability calculation error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to calculate slot availability" } },
      { status: 400 }
    );
  }
}
