import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CommunityService } from "@/lib/services/community.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const channelSlug = searchParams.get("channel") || undefined;
    const search = searchParams.get("search") || undefined;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");

    const result = await CommunityService.getPosts({
      channelSlug,
      search,
      page,
      limit,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("Fetch posts error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch posts" } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let authorId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) authorId = payload.userId;
    }

    if (!authorId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized: Please log in to post." } },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { channelSlug, title, content } = body;

    if (!channelSlug || !content) {
      return NextResponse.json(
        { success: false, error: { message: "Channel slug and discussion content are required." } },
        { status: 400 }
      );
    }

    const post = await CommunityService.createPost({
      authorId,
      channelSlug,
      title: title || "Technical Discussion",
      content,
    });

    return NextResponse.json({
      success: true,
      data: post,
      message: "Discussion published (+15 XP awarded)!",
    });
  } catch (error: any) {
    console.error("Create post error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to create post" } },
      { status: 400 }
    );
  }
}
