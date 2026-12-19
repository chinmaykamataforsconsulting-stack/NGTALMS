import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    id: string;
  };
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    // 1. Enforce Authentication
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    const authHeader = req.headers.get("authorization");
    const token = sessionCookie || (authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null);

    if (!token) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required" } },
        { status: 401 }
      );
    }

    const payload = verifyToken(token);
    if (!payload?.userId) {
      return NextResponse.json(
        { success: false, error: { message: "Invalid or expired session token" } },
        { status: 401 }
      );
    }

    const quizId = params.id;

    // 2. Query Quiz from Database
    let quiz = await prisma.quiz.findFirst({
      where: {
        OR: [
          { id: quizId },
          { id: quizId === "demo-quiz" ? undefined : quizId },
        ].filter(Boolean) as any,
      },
      select: {
        id: true,
        title: true,
        description: true,
        timeLimitMinutes: true,
        passingPercentage: true,
        questions: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            promptText: true,
            questionType: true,
            points: true,
            sortOrder: true,
            // SECURITY: Strictly omit isCorrect and explanation
            options: {
              orderBy: { sortOrder: "asc" },
              select: {
                id: true,
                optionText: true,
                sortOrder: true,
              },
            },
          },
        },
      },
    });

    if (!quiz) {
      // Fallback query to first available quiz
      quiz = await prisma.quiz.findFirst({
        select: {
          id: true,
          title: true,
          description: true,
          timeLimitMinutes: true,
          passingPercentage: true,
          questions: {
            orderBy: { sortOrder: "asc" },
            select: {
              id: true,
              promptText: true,
              questionType: true,
              points: true,
              sortOrder: true,
              options: {
                orderBy: { sortOrder: "asc" },
                select: {
                  id: true,
                  optionText: true,
                  sortOrder: true,
                },
              },
            },
          },
        },
      });
    }

    if (!quiz) {
      // Default structured questions if database has no seeded questions yet
      return NextResponse.json({
        success: true,
        data: {
          id: quizId,
          title: "Selenium 4 Architecture & Thread Safety Quiz",
          description: "Answer all questions to qualify for course certification.",
          timeLimitMinutes: 10,
          passingPercentage: 70,
          questions: [
            {
              id: "q1",
              promptText: "Which protocol is natively used in Selenium 4 for direct browser communication without JSON Wire Protocol encoding?",
              questionType: "SINGLE_CHOICE",
              points: 10,
              sortOrder: 1,
              options: [
                { id: "q1_opt1", optionText: "W3C WebDriver Protocol", sortOrder: 1 },
                { id: "q1_opt2", optionText: "Legacy JSON Wire Protocol", sortOrder: 2 },
                { id: "q1_opt3", optionText: "SOAP XML API", sortOrder: 3 },
                { id: "q1_opt4", optionText: "gRPC Protobuf Stream", sortOrder: 4 },
              ],
            },
            {
              id: "q2",
              promptText: "What is the recommended Java construct to ensure thread-safe WebDriver instances during parallel test execution?",
              questionType: "SINGLE_CHOICE",
              points: 10,
              sortOrder: 2,
              options: [
                { id: "q2_opt1", optionText: "ThreadLocal<WebDriver>", sortOrder: 1 },
                { id: "q2_opt2", optionText: "Static Singleton WebDriver", sortOrder: 2 },
                { id: "q2_opt3", optionText: "Volatile Global Variable", sortOrder: 3 },
                { id: "q2_opt4", optionText: "Synchronized Block in every Test", sortOrder: 4 },
              ],
            },
          ],
        },
      });
    }

    return NextResponse.json({
      success: true,
      data: quiz,
    });
  } catch (error: any) {
    console.error("Fetch quiz error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to load quiz" } },
      { status: 500 }
    );
  }
}
