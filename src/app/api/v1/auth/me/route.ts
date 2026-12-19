import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";

export async function GET(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    if (!sessionCookie) {
      return NextResponse.json({ success: false, data: null }, { status: 401 });
    }

    const payload = verifyToken(sessionCookie);
    if (!payload) {
      return NextResponse.json({ success: false, data: null }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: {
        gamificationProfile: true,
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ success: false, data: null }, { status: 401 });
    }

    return NextResponse.json({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        roles: user.roles.split(",").map((r) => r.trim()),
        avatarUrl: user.avatarUrl,
        gamificationProfile: user.gamificationProfile,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, data: null }, { status: 500 });
  }
}
