import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { CommunityService } from "@/lib/services/community.service";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) userId = payload.userId;
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized: Please log in to react." } },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const { reaction = "UPVOTE" } = body;

    const result = await CommunityService.reactToPost({
      userId,
      postId: params.id,
      reaction,
    });

    return NextResponse.json({
      success: true,
      data: result,
    });
  } catch (error: any) {
    console.error("React to post error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to process reaction" } },
      { status: 500 }
    );
  }
}
