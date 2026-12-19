import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { AdminGovernanceService } from "@/lib/services/admin-governance.service";

export async function GET(req: NextRequest) {
  try {
    const coupons = await prisma.coupon.findMany({
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({
      success: true,
      data: coupons,
    });
  } catch (error: any) {
    console.error("Admin fetch coupons error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch coupons" } },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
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

    const created = await AdminGovernanceService.createCoupon({
      actorUserId,
      code: body.code,
      discountType: body.discountType || "PERCENTAGE",
      discountValue: parseFloat(body.discountValue) || 10,
      minOrderAmount: body.minOrderAmount ? parseFloat(body.minOrderAmount) : 0,
      maxDiscountCap: body.maxDiscountCap ? parseFloat(body.maxDiscountCap) : undefined,
      validDays: body.validDays ? parseInt(body.validDays) : 30,
    });

    return NextResponse.json({
      success: true,
      data: created,
      message: "Promotional coupon created successfully.",
    });
  } catch (error: any) {
    console.error("Admin coupon create error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to create coupon" } },
      { status: 400 }
    );
  }
}
