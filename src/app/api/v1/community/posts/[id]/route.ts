import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CommunityService } from "@/lib/services/community.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const post = await CommunityService.getPostById(params.id);
    return NextResponse.json({
      success: true,
      data: post,
    });
  } catch (error: any) {
    console.error("Fetch single post error:", error);
    const status = error.message?.includes("not found") ? 404 : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch post" } },
      { status }
    );
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let actorUserId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) actorUserId = payload.userId;
    }

    if (!actorUserId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized" } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { title, content } = body;

    const updated = await CommunityService.updatePost({
      actorUserId,
      postId: params.id,
      title,
      content,
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Discussion updated successfully.",
    });
  } catch (error: any) {
    console.error("Update post error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to update post" } },
      { status }
    );
  }
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let actorUserId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) actorUserId = payload.userId;
    }

    if (!actorUserId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized" } },
        { status: 401 }
      );
    }

    await CommunityService.deletePost({
      actorUserId,
      postId: params.id,
    });

    return NextResponse.json({
      success: true,
      message: "Discussion deleted successfully.",
    });
  } catch (error: any) {
    console.error("Delete post error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to delete post" } },
      { status }
    );
  }
}
