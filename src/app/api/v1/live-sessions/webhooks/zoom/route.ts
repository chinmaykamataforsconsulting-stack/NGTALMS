import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { LiveTrainingService } from "@/lib/services/live-training.service";
import { rateLimitService } from "@/lib/services/rate-limit.service";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  // 1. Rate Limit Webhook Endpoint
  const clientIp = req.headers.get("x-forwarded-for") || "127.0.0.1";
  const rateLimit = await rateLimitService.check("WEBHOOK", `zoom:${clientIp}`);
  if (!rateLimit.success) {
    return NextResponse.json(
      { success: false, error: { message: "Too many webhook requests" } },
      { status: 429 }
    );
  }

  try {
    const rawBody = await req.text();
    const timestamp = req.headers.get("x-zm-request-timestamp") || "";
    const signature = req.headers.get("x-zm-signature") || "";
    const webhookSecret = process.env.ZOOM_WEBHOOK_SECRET;

    // 2. Cryptographic HMAC-SHA256 Signature Verification if secret configured
    if (webhookSecret && timestamp && signature) {
      const message = `v0:${timestamp}:${rawBody}`;
      const hash = crypto.createHmac("sha256", webhookSecret).update(message).digest("hex");
      const expectedSignature = `v0=${hash}`;

      const isValid =
        signature.length === expectedSignature.length &&
        crypto.timingSafeEqual(Buffer.from(signature, "utf-8"), Buffer.from(expectedSignature, "utf-8"));

      if (!isValid) {
        logger.warn("Invalid Zoom webhook signature received", { clientIp });
        return NextResponse.json({ success: false, error: "Invalid signature" }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody);

    // 3. Zoom URL Validation Challenge handling
    if (payload.event === "endpoint.url_validation" && payload.payload?.plainToken) {
      const plainToken = payload.payload.plainToken;
      const hashForValidation = crypto
        .createHmac("sha256", webhookSecret || "sandbox_secret")
        .update(plainToken)
        .digest("hex");

      return NextResponse.json({
        plainToken,
        encryptedToken: hashForValidation,
      });
    }

    // 4. Authoritative Webhook Event Processing
    const result = await LiveTrainingService.processZoomWebhook(payload);

    return NextResponse.json({
      success: true,
      result,
    });
  } catch (error: any) {
    logger.error("Zoom webhook processing error", { error: String(error) });
    return NextResponse.json(
      { success: false, error: error.message || "Webhook processing failed" },
      { status: 400 }
    );
  }
}
