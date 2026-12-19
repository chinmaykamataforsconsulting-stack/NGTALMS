import { NextRequest, NextResponse } from "next/server";
import { ConsultationService } from "@/lib/services/consultation.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const instructors = await ConsultationService.getAvailableInstructors();
    return NextResponse.json({
      success: true,
      data: instructors,
    });
  } catch (error: any) {
    console.error("Fetch instructors error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch instructors" } },
      { status: 500 }
    );
  }
}
