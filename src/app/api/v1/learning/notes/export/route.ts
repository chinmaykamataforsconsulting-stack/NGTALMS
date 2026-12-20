import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NotesService, NotesServiceError } from "@/lib/services/notes.service";
import { generateNotesPdf, buildNotesPdfFilename } from "@/lib/pdf/notes-pdf";

export const dynamic = "force-dynamic";

function extractUserId(req: NextRequest): string | null {
  const sessionCookie = req.cookies.get("ngta_session")?.value;
  const authHeader = req.headers.get("authorization");
  const token = sessionCookie || (authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null);
  if (!token) return null;
  const payload = verifyToken(token);
  return payload?.userId || null;
}

export async function GET(req: NextRequest) {
  try {
    const userId = extractUserId(req);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required" } },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    let courseId = searchParams.get("courseId");
    const courseSlug = searchParams.get("courseSlug") || searchParams.get("slug");
    const rawScope = searchParams.get("scope") || "course";
    const moduleId = searchParams.get("moduleId");
    const lessonId = searchParams.get("lessonId");

    if (!courseId && courseSlug) {
      const course = await prisma.course.findUnique({
        where: { slug: courseSlug },
        select: { id: true },
      });
      if (!course) {
        return NextResponse.json(
          { success: false, error: { message: "Course not found" } },
          { status: 404 }
        );
      }
      courseId = course.id;
    }

    if (!courseId) {
      return NextResponse.json(
        { success: false, error: { message: "courseId or courseSlug parameter is required" } },
        { status: 400 }
      );
    }

    const scope: "course" | "module" | "lecture" =
      rawScope === "module" || rawScope === "lecture" ? rawScope : "course";

    const exportPayload = await NotesService.getNotesForPdfExport({
      userId,
      courseId,
      scope,
      moduleId,
      lessonId,
    });

    const pdfBuffer = generateNotesPdf({
      courseTitle: exportPayload.courseTitle,
      learnerName: exportPayload.learnerName,
      exportDate: new Date(),
      totalNotes: exportPayload.totalNotes,
      scopeLabel: exportPayload.scopeLabel,
      modules: exportPayload.modules,
    });

    const filename = buildNotesPdfFilename({
      courseTitle: exportPayload.courseTitle,
      learnerName: exportPayload.learnerName,
      scope,
      scopeName: exportPayload.scopeName,
    });

    return new NextResponse(new Uint8Array(pdfBuffer), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": pdfBuffer.length.toString(),
        "Cache-Control": "private, no-cache, no-store, must-revalidate",
      },
    });
  } catch (error: any) {
    const status = error instanceof NotesServiceError ? error.status : 500;
    console.error("Export notes PDF error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to export notes PDF" } },
      { status }
    );
  }
}
