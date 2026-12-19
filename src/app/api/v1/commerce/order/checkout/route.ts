import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { verifyToken } from "@/lib/auth";
import { OrderService } from "@/lib/services/order.service";
import { PaymentService } from "@/lib/services/payment.service";
import { rateLimitService } from "@/lib/services/rate-limit.service";

export async function POST(req: NextRequest) {
  // 1. Rate Limit Checkout Endpoint
  const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const rateLimit = await rateLimitService.check("PAYMENT", `checkout:${clientIp}`);
  if (!rateLimit.success) {
    return NextResponse.json(
      { success: false, error: { message: "Too many checkout requests. Please slow down." } },
      { status: 429 }
    );
  }

  try {
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let userId: string | null = null;

    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) {
        userId = payload.userId;
      }
    }

    if (!userId) {
      return NextResponse.json(
        { success: false, error: { message: "Authentication required for checkout" } },
        { status: 401 }
      );
    }

    const { productType, productId, couponCode, paymentMethod = "UPI", provider = "MOCK_SIMULATOR", metadata } = await req.json();

    if (!productType || !productId) {
      return NextResponse.json(
        { success: false, error: { message: "Product type and ID are required" } },
        { status: 400 }
      );
    }

    // Authoritative Consultation Validation
    let validatedMetadata: Record<string, any> | undefined = undefined;
    if (productType === "CONSULTATION") {
      if (!metadata?.holdId) {
        return NextResponse.json(
          { success: false, error: { message: "A valid slot hold is required to book a consultation." } },
          { status: 400 }
        );
      }

      const hold = await prisma.consultationHold.findUnique({
        where: { id: metadata.holdId },
      });

      if (!hold) {
        return NextResponse.json(
          { success: false, error: { message: "Slot hold not found or has already expired. Please reselect a slot." } },
          { status: 409 }
        );
      }

      if (hold.learnerId !== userId) {
        return NextResponse.json(
          { success: false, error: { message: "Forbidden: Slot hold belongs to another user." } },
          { status: 403 }
        );
      }

      if (hold.instructorId !== productId) {
        return NextResponse.json(
          { success: false, error: { message: "Slot hold does not match the selected instructor." } },
          { status: 400 }
        );
      }

      if (hold.expiresAt.getTime() <= Date.now()) {
        await prisma.consultationHold.delete({ where: { id: hold.id } });
        return NextResponse.json(
          { success: false, error: { message: "Slot hold has expired. Please select the slot again." } },
          { status: 409 }
        );
      }

      const sanitizedNotes = typeof metadata.notes === "string" ? metadata.notes.trim().slice(0, 500) : null;

      validatedMetadata = {
        holdId: hold.id,
        instructorId: hold.instructorId,
        scheduledTime: hold.scheduledTime.toISOString(),
        durationMinutes: hold.durationMinutes,
        notes: sanitizedNotes,
      };
    }

    // 2. Create Authoritative Order (Status: INITIATED)
    const order = await OrderService.createOrder({
      userId,
      productType,
      productId,
      couponCode,
      metadata: validatedMetadata,
    });

    // 3. Initiate Payment (Transaction: PENDING)
    const paymentInitiation = await PaymentService.initiatePayment({
      orderId: order.id,
      paymentMethod,
      provider,
    });

    return NextResponse.json({
      success: true,
      data: {
        orderId: order.id,
        orderNumber: order.orderNumber,
        productTitle: order.productTitle,
        totalAmount: order.totalAmount,
        currency: order.currency,
        gatewayTransactionId: paymentInitiation.gatewayTransactionId,
        gatewayOrderId: paymentInitiation.gatewayOrderId,
        provider: paymentInitiation.provider,
        redirectVerificationUrl: `/api/v1/commerce/order/verify`,
      },
    });
  } catch (error: any) {
    console.error("Checkout order creation error:", error);
    return NextResponse.json(
      { success: false, error: { message: error.message || "Failed to initiate order checkout" } },
      { status: 500 }
    );
  }
}
