import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AdminGovernanceService } from "@/lib/services/admin-governance.service";

export async function GET(req: NextRequest) {
  try {
    const certificates = await prisma.certificate.findMany({
      include: {
        user: true,
        course: true,
      },
      orderBy: { issuedAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: certificates,
    });
  } catch (error: any) {
    console.error("Admin certificates fetch error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch certificates" } },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let actorUserId = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) actorUserId = payload.userId;
    }

    if (!actorUserId) {
      const admin = await prisma.user.findFirst({
        where: { roles: { contains: "ADMIN" } },
      });
      if (admin) actorUserId = admin.id;
      else {
        return NextResponse.json(
          { success: false, error: { message: "Unauthorized" } },
          { status: 401 }
        );
      }
    }

    const body = await req.json();
    const { certificateId, reason } = body;

    const revoked = await AdminGovernanceService.revokeCertificate({
      actorUserId,
      certificateId,
      reason: reason || "Administrative revocation",
    });

    return NextResponse.json({
      success: true,
      data: revoked,
      message: "Certificate has been revoked.",
    });
  } catch (error: any) {
    console.error("Admin certificate revocation error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to revoke certificate" } },
      { status: 400 }
    );
  }
}
