import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { OrderService } from "@/lib/services/order.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string = "";

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) userId = payload.userId;
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Unauthorized" } },
        { status: 401 }
      );
    }

    const order = await OrderService.getOrderById(params.id, userId);

    return NextResponse.json({
      success: true,
      data: order,
    });
  } catch (error: any) {
    console.error("Fetch single order error:", error);
    const status = error.message?.includes("Unauthorized") ? 403 : error.message?.includes("not found") ? 404 : 500;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to fetch order" } },
      { status }
    );
  }
}
