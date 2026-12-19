import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { PaymentService } from "@/lib/services/payment.service";
import { rateLimitService } from "@/lib/services/rate-limit.service";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  const correlationId = logger.generateCorrelationId();

  // 1. Rate Limit Webhook Endpoint
  const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const rateLimit = await rateLimitService.check("WEBHOOK", `webhook:razorpay:${clientIp}`);
  if (!rateLimit.success) {
    return NextResponse.json(
      { error: "Webhook rate limit exceeded" },
      { status: 429 }
    );
  }

  // 2. Read Raw Payload & Signature Header
  const signature = req.headers.get("x-razorpay-signature");
  const rawBody = await req.text();

  if (!signature || !rawBody) {
    logger.warn("Razorpay webhook received without signature or body", { requestId: correlationId });
    return NextResponse.json({ error: "Missing signature or body" }, { status: 400 });
  }

  // 3. Verify Signature
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || "dev-webhook-secret";
  
  if (process.env.NODE_ENV === "production" && !process.env.RAZORPAY_WEBHOOK_SECRET) {
    logger.error("RAZORPAY_WEBHOOK_SECRET is not configured in production", { requestId: correlationId });
    return NextResponse.json(
      { error: "Webhook signature secret not configured" },
      { status: 503 }
    );
  }

  try {
    const expectedSignature = crypto
      .createHmac("sha256", webhookSecret)
      .update(rawBody)
      .digest("hex");

    const isMatch = crypto.timingSafeEqual(
      Buffer.from(signature, "utf-8"),
      Buffer.from(expectedSignature, "utf-8")
    );

    if (!isMatch) {
      logger.warn("Invalid Razorpay webhook signature", { requestId: correlationId });
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
  } catch (err: unknown) {
    logger.error("Error during webhook signature validation", { requestId: correlationId, error: String(err) });
    return NextResponse.json({ error: "Signature validation failed" }, { status: 400 });
  }

  // 4. Parse Event
  let eventPayload: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; status?: string } } } };
  try {
    eventPayload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const eventType = eventPayload.event;
  logger.info(`Received Razorpay webhook event: ${eventType}`, {
    requestId: correlationId,
    event: eventType,
  });

  // 5. Authoritative Domain Service Dispatch
  if (eventType === "payment.captured" || eventType === "order.paid") {
    const paymentEntity = eventPayload.payload?.payment?.entity;
    if (paymentEntity?.id && paymentEntity?.order_id) {
      try {
        await PaymentService.verifyAndCompletePayment({
          orderId: paymentEntity.order_id,
          gatewayTransactionId: paymentEntity.id,
          gatewayOrderId: paymentEntity.order_id,
          signature,
          gatewayProvider: "RAZORPAY",
        });
      } catch (err: unknown) {
        logger.error("Error verifying payment from webhook dispatch", {
          requestId: correlationId,
          error: String(err),
        });
      }
    }
  }

  return NextResponse.json({ status: "ok", received: true });
}
