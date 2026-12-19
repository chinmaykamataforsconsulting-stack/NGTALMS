import { NextRequest, NextResponse } from "next/server";
import { PaymentService } from "@/lib/services/payment.service";
import { rateLimitService } from "@/lib/services/rate-limit.service";
import { verifyToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  // 1. Rate Limit Payment Verification Endpoint
  const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const rateLimit = await rateLimitService.check("PAYMENT", `verify:${clientIp}`);
  if (!rateLimit.success) {
    return NextResponse.json(
      { success: false, error: { message: "Too many verification requests. Please retry shortly." } },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const { orderId, gatewayTransactionId, gatewayOrderId, signature, gatewayProvider = "MOCK_SIMULATOR" } = body;

    if (!orderId || !gatewayTransactionId) {
      return NextResponse.json(
        { success: false, error: { message: "Order ID and Gateway Transaction ID are required for verification." } },
        { status: 400 }
      );
    }

    // 2. Extract Authenticated User Context for IDOR Protection
    const sessionCookie = req.cookies.get("ngta_session")?.value;
    let expectedUserId: string | undefined;
    if (sessionCookie) {
      const payload = verifyToken(sessionCookie);
      if (payload) {
        expectedUserId = payload.userId;
      }
    }

    // 3. Authoritative Verification & Course Entitlement
    const result = await PaymentService.verifyAndCompletePayment({
      orderId,
      gatewayTransactionId,
      gatewayOrderId,
      signature,
      gatewayProvider,
      expectedUserId,
    });

    return NextResponse.json({
      success: true,
      data: {
        orderNumber: result.orderNumber,
        isVerified: result.isVerified,
        enrollmentCreated: result.enrollmentCreated,
        redirectUrl: `/checkout/success?orderNumber=${result.orderNumber}`,
        message: result.message,
      },
    });
  } catch (error: any) {
    console.error("Payment verification error:", error);
    const status = error.message?.includes("Forbidden") ? 403 : 400;
    return NextResponse.json(
      { success: false, error: { message: error.message || "Payment verification failed." } },
      { status }
    );
  }
}
