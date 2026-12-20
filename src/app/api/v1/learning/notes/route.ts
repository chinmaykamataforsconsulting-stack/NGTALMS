import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NotesService, NotesServiceError, type NotesSortOrder } from "@/lib/services/notes.service";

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
    const moduleId = searchParams.get("moduleId");
    const lessonId = searchParams.get("lessonId");
    const search = searchParams.get("search");
    const rawSort = searchParams.get("sort");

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

    const sort: NotesSortOrder =
      rawSort === "oldest" || rawSort === "lecture" || rawSort === "recent" ? rawSort : "recent";

    const result = await NotesService.listNotesForCourse({
      userId,
      courseId,
      moduleId,
      lessonId,
      search,
      sort,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    const status = error instanceof NotesServiceError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch notes" } },
      { status }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const userId = extractUserId(req);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required" } },
        { status: 401 }
      );
    }

    let body: any;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { success: false, error: { message: "Invalid JSON request body" } },
        { status: 400 }
      );
    }

    const { lessonId, content, videoTimestamp } = body || {};

    if (!lessonId || typeof lessonId !== "string") {
      return NextResponse.json(
        { success: false, error: { message: "lessonId is required" } },
        { status: 400 }
      );
    }

    if (typeof content !== "string" || !content.trim()) {
      return NextResponse.json(
        { success: false, error: { message: "Note content cannot be empty" } },
        { status: 400 }
      );
    }

    const { note, deduplicated } = await NotesService.createNote({
      userId,
      lessonId,
      content,
      videoTimestamp,
    });

    return NextResponse.json(
      {
        success: true,
        data: note,
        meta: { deduplicated },
      },
      { status: deduplicated ? 200 : 201 }
    );
  } catch (error: any) {
    const status = error instanceof NotesServiceError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to save note" } },
      { status }
    );
  }
}
