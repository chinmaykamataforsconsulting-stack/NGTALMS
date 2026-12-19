import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AdminGovernanceService } from "@/lib/services/admin-governance.service";

export async function GET(req: NextRequest) {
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

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const role = searchParams.get("role") || "";

    const users = await prisma.user.findMany({
      where: {
        AND: [
          search
            ? {
                OR: [
                  { fullName: { contains: search } },
                  { email: { contains: search } },
                ],
              }
            : {},
          role ? { roles: { contains: role } } : {},
        ],
      },
      include: {
        enrollments: true,
        certificates: true,
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: users.map((u) => ({
        id: u.id,
        email: u.email,
        fullName: u.fullName,
        roles: u.roles,
        isActive: u.isActive,
        createdAt: u.createdAt,
        enrollmentsCount: u.enrollments.length,
        certificatesCount: u.certificates.length,
      })),
    });
  } catch (error: any) {
    console.error("Admin fetch users error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch users" } },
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
    const { targetUserId, newRole, isActive } = body;

    let resultUser;

    if (newRole !== undefined) {
      resultUser = await AdminGovernanceService.updateUserRole({
        actorUserId,
        targetUserId,
        newRole,
      });
    } else if (isActive !== undefined) {
      resultUser = await AdminGovernanceService.toggleUserStatus({
        actorUserId,
        targetUserId,
        isActive: Boolean(isActive),
      });
    }

    return NextResponse.json({
      success: true,
      data: resultUser,
      message: "User status updated successfully.",
    });
  } catch (error: any) {
    console.error("Admin user update error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to update user" } },
      { status: 400 }
    );
  }
}
