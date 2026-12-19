import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CommunityService } from "@/lib/services/community.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let authorId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) authorId = payload.userId;
    }

    if (!authorId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized: Please log in to comment." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { content, parentCommentId } = body;

    if (!content || !content.trim()) {
      return NextResponse.json(
        { success: false, error: { message: "Comment content is required." } },
        { status: 400 }
      );
    }

    const comment = await CommunityService.addComment({
      authorId,
      postId: params.id,
      content,
      parentCommentId,
    });

    return NextResponse.json({
      success: true,
      data: comment,
      message: "Comment added (+10 XP awarded)!",
    });
  } catch (error: any) {
    console.error("Create comment error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to add comment" } },
      { status: 400 }
    );
  }
}
