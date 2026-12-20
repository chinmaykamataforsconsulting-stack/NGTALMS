import { NextRequest, NextResponse } from "next/server";
import { verifyToken } from "@/lib/auth";
import { NotesService, NotesServiceError } from "@/lib/services/notes.service";

export const dynamic = "force-dynamic";

interface RouteParams {
  params: {
    id: string;
  };
}

function extractUserId(req: NextRequest): string | null {
  const sessionCookie = req.cookies.get("ngta_session")?.value;
  const authHeader = req.headers.get("authorization");
  const token = sessionCookie || (authHeader?.startsWith("Bearer ") ? authHeader.substring(7) : null);
  if (!token) return null;
  const payload = verifyToken(token);
  return payload?.userId || null;
}

export async function GET(req: NextRequest, { params }: RouteParams) {
  try {
    const userId = extractUserId(req);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required" } },
        { status: 401 }
      );
    }

    const note = await NotesService.getNoteById({
      userId,
      noteId: params.id,
    });

    return NextResponse.json({
      success: true,
      data: note,
    });
  } catch (error: any) {
    const status = error instanceof NotesServiceError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to retrieve note" } },
      { status }
    );
  }
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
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

    const { content } = body || {};
    if (typeof content !== "string" || !content.trim()) {
      return NextResponse.json(
        { success: false, error: { message: "Note content cannot be empty" } },
        { status: 400 }
      );
    }

    const updated = await NotesService.updateNote({
      userId,
      noteId: params.id,
      content,
    });

    return NextResponse.json({
      success: true,
      data: updated,
    });
  } catch (error: any) {
    const status = error instanceof NotesServiceError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to update note" } },
      { status }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: RouteParams) {
  try {
    const userId = extractUserId(req);
    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required" } },
        { status: 401 }
      );
    }

    const result = await NotesService.deleteNote({
      userId,
      noteId: params.id,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    const status = error instanceof NotesServiceError ? error.status : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to delete note" } },
      { status }
    );
  }
}
