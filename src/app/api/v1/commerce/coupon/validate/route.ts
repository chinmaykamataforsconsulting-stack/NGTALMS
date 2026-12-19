import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: NextRequest) {
  try {
    const { code, originalAmount } = await req.json();

    if (!code) {
      return NextResponse.json(
        { success: false, error: { message: "Coupon code is required" } },
        { status: 400 }
      );
    }

    const coupon = await prisma.coupon.findUnique({
      where: { code: code.toUpperCase().trim() },
    });

    if (!coupon || !coupon.isActive) {
      return NextResponse.json(
        { success: false, error: { message: "Invalid or inactive coupon code" } },
        { status: 400 }
      );
    }

    const now = new Date();
    if (now < coupon.validFrom || now > coupon.validUntil) {
      return NextResponse.json(
        { success: false, error: { message: "This coupon has expired" } },
        { status: 400 }
      );
    }

    if (originalAmount < coupon.minOrderAmount) {
      return NextResponse.json(
        {
          success: false,
          error: { message: `Minimum order value of ₹${coupon.minOrderAmount} required for this coupon` },
        },
        { status: 400 }
      );
    }

    let discountAmount = 0;
    if (coupon.discountType === "PERCENTAGE") {
      discountAmount = (originalAmount * coupon.discountValue) / 100;
      if (coupon.maxDiscountCap && discountAmount > coupon.maxDiscountCap) {
        discountAmount = coupon.maxDiscountCap;
      }
    } else {
      discountAmount = coupon.discountValue;
    }

    const finalAmount = Math.max(0, originalAmount - discountAmount);

    return NextResponse.json({
      success: true,
      data: {
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: coupon.discountValue,
        discountAmount,
        finalAmount,
      },
    });
  } catch (error: any) {
    console.error("Coupon validation error:", error);
    return NextResponse.json(
      { success: false, error: { message: "Failed to validate coupon" } },
      { status: 500 }
    );
  }
}
