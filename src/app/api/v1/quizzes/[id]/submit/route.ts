import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AssessmentService } from "@/lib/services/assessment.service";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // 1. Resolve Authenticated User Identity
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) {
        userId = payload.userId;
      }
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized: Active session required" } },
        { status: 401 }
      );
    }

    const { answers } = await req.json(); // Map of { questionId: selectedOptionText }

    // 2. Delegate to Centralized Assessment Domain Service
    const result = await AssessmentService.submitQuizAttempt({
      userId,
      quizId: params.id,
      answers: answers || {},
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Quiz submission error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to process quiz submission" } },
      { status: 500 }
    );
  }
}
