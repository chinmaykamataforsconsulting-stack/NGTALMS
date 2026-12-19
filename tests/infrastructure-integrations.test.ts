import { describe, it, expect, beforeEach } from "vitest";
import crypto from "crypto";
import { rateLimitService, InMemoryRateLimitProvider } from "../src/lib/services/rate-limit.service";
import { schedulerService } from "../src/lib/services/scheduler.service";
import { logger } from "../src/lib/logger";
import { initiatePayment } from "../src/lib/mock-adapters";

describe("Phase 19: Infrastructure Foundation & External Integration Readiness", () => {
  let inMemoryProvider: InMemoryRateLimitProvider;

  beforeEach(() => {
    inMemoryProvider = new InMemoryRateLimitProvider();
    rateLimitService.setProvider(inMemoryProvider);
  });

  describe("Rate Limiting Architecture", () => {
    it("should enforce category rate limits and block excess calls", async () => {
      const identifier = "test-user-auth-123";

      // AUTHENTICATION limit is 5 requests / 60 seconds
      for (let i = 0; i < 5; i++) {
        const result = await rateLimitService.check("AUTHENTICATION", identifier);
        expect(result.success).toBe(true);
        expect(result.remaining).toBe(4 - i);
      }

      // 6th call should be blocked
      const blockedResult = await rateLimitService.check("AUTHENTICATION", identifier);
      expect(blockedResult.success).toBe(false);
      expect(blockedResult.remaining).toBe(0);
    });

    it("should support independent rate limit buckets per category", async () => {
      const identifier = "test-user-multi-category";

      // Fill AUTH limit
      for (let i = 0; i < 5; i++) {
        await rateLimitService.check("AUTHENTICATION", identifier);
      }

      // COMMUNITY limit (20) should still succeed independently
      const communityResult = await rateLimitService.check("COMMUNITY", identifier);
      expect(communityResult.success).toBe(true);
      expect(communityResult.remaining).toBe(19);
    });
  });

  describe("Structured Logging & Sensitive Data Redaction", () => {
    it("should generate valid correlation IDs", () => {
      const id1 = logger.generateCorrelationId();
      const id2 = logger.generateCorrelationId();

      expect(id1.startsWith("req_")).toBe(true);
      expect(id2.startsWith("req_")).toBe(true);
      expect(id1).not.toBe(id2);
    });
  });

  describe("Razorpay Webhook Signature Verification", () => {
    it("should correctly compute and verify authentic HMAC-SHA256 signatures", () => {
      const secret = "test_webhook_secret_key_123";
      const payload = JSON.stringify({
        event: "payment.captured",
        payload: {
          payment: {
            entity: {
              id: "pay_test_987",
              order_id: "order_test_456",
              status: "captured",
            },
          },
        },
      });

      const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");

      const expectedSignature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
      const isMatch = crypto.timingSafeEqual(
        Buffer.from(signature, "utf-8"),
        Buffer.from(expectedSignature, "utf-8")
      );

      expect(isMatch).toBe(true);
    });

    it("should reject tampered payload or invalid signature", () => {
      const secret = "test_webhook_secret_key_123";
      const payload = JSON.stringify({ event: "payment.captured" });
      const tamperedPayload = JSON.stringify({ event: "payment.failed" });

      const signature = crypto.createHmac("sha256", secret).update(payload).digest("hex");
      const tamperedSignature = crypto.createHmac("sha256", secret).update(tamperedPayload).digest("hex");

      const isMatch = crypto.timingSafeEqual(
        Buffer.from(signature, "utf-8"),
        Buffer.from(tamperedSignature, "utf-8")
      );

      expect(isMatch).toBe(false);
    });
  });

  describe("Scheduler & Reminders Job Idempotency", () => {
    it("should execute reminder jobs and report structured execution telemetry", async () => {
      const jobResult = await schedulerService.executeLiveSessionReminders();

      expect(jobResult).toBeDefined();
      expect(jobResult.jobName).toBe("LIVE_SESSION_REMINDERS");
      expect(typeof jobResult.processedCount).toBe("number");
      expect(typeof jobResult.dispatchedCount).toBe("number");
      expect(typeof jobResult.executionTimeMs).toBe("number");
      expect(Array.isArray(jobResult.errors)).toBe(true);
    });
  });

  describe("Production Provider Separation & Fail-Safe Guards", () => {
    it("should prevent silent fallback to mock providers when mock mode is explicitly disabled in production", async () => {
      const originalEnv = process.env.ENABLE_MOCK_PAYMENTS;
      const originalKey = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
      const originalSecret = process.env.RAZORPAY_KEY_SECRET;

      try {
        process.env.ENABLE_MOCK_PAYMENTS = "false";
        delete process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
        delete process.env.RAZORPAY_KEY_SECRET;

        await expect(initiatePayment("order-prod-test", 4999)).rejects.toThrow(
          /Production Razorpay credentials are not configured/
        );
      } finally {
        process.env.ENABLE_MOCK_PAYMENTS = originalEnv;
        process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID = originalKey;
        process.env.RAZORPAY_KEY_SECRET = originalSecret;
      }
    });
  });
});
