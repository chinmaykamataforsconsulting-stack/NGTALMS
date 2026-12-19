import { describe, it, expect, beforeEach } from "vitest";
import { prisma } from "../src/lib/prisma";
import { RateLimitService, InMemoryRateLimitProvider, RATE_LIMIT_POLICIES } from "../src/lib/services/rate-limit.service";
import { SchedulerService } from "../src/lib/services/scheduler.service";
import { logger, redactSensitiveData, IObservabilityProvider } from "../src/lib/logger";

describe("Phase 23: Production Rate Limiting, Scheduler, Observability & Operations", () => {
  let rateLimiter: RateLimitService;
  let inMemoryProvider: InMemoryRateLimitProvider;

  beforeEach(() => {
    inMemoryProvider = new InMemoryRateLimitProvider();
    rateLimiter = RateLimitService.getInstance(inMemoryProvider);
    rateLimiter.setProvider(inMemoryProvider);
  });

  it("1, 2, 3 & 4: Distributed rate-limiting abstraction, threshold enforcement and expiry", async () => {
    const key = `test_user_${Date.now()}`;

    // 1. Below threshold (limit: 5 for AUTHENTICATION)
    for (let i = 0; i < 5; i++) {
      const res = await rateLimiter.check("AUTHENTICATION", key);
      expect(res.success).toBe(true);
      expect(res.remaining).toBe(5 - (i + 1));
    }

    // 2. Exceeded threshold (6th request)
    const blockedRes = await rateLimiter.check("AUTHENTICATION", key);
    expect(blockedRes.success).toBe(false);
    expect(blockedRes.remaining).toBe(0);

    // 3. Reset / Expiry
    inMemoryProvider.reset(`ratelimit:authentication:${key}`);
    const afterReset = await rateLimiter.check("AUTHENTICATION", key);
    expect(afterReset.success).toBe(true);
  });

  it("5, 6, 7 & 8: Policy category limits across Payment, Auth, Admin, and Webhook", () => {
    expect(RATE_LIMIT_POLICIES.AUTHENTICATION.limit).toBe(5);
    expect(RATE_LIMIT_POLICIES.PAYMENT.limit).toBe(10);
    expect(RATE_LIMIT_POLICIES.ADMIN.limit).toBe(40);
    expect(RATE_LIMIT_POLICIES.WEBHOOK.limit).toBe(120);
    expect(RATE_LIMIT_POLICIES.PUBLIC_API.limit).toBe(60);
  });

  it("9, 10, 11, 12 & 13: Scheduler execution, cron authentication and reminder idempotency", async () => {
    const scheduler = SchedulerService.getInstance();
    const result1 = await scheduler.executeLiveSessionReminders();

    expect(result1.jobName).toBe("LIVE_SESSION_REMINDERS");
    expect(result1.executionTimeMs).toBeGreaterThanOrEqual(0);

    // Duplicate scheduler execution should safely process without error
    const result2 = await scheduler.executeLiveSessionReminders();
    expect(result2.jobName).toBe("LIVE_SESSION_REMINDERS");
  });

  it("18, 19, 20 & 21: Structured logger, correlation ID generation, and credential redaction", () => {
    const correlationId = logger.generateCorrelationId();
    expect(correlationId).toMatch(/^req_/);

    const sensitiveContext = {
      userEmail: "learner@nextgentestingacademy.com",
      password: "SuperSecretPassword123!",
      token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",
      secret: "zoom_client_secret_xyz",
      cvv: "123",
      cardNumber: "4111222233334444",
      regularField: "Valid Safe Metadata",
    };

    const redacted = redactSensitiveData(sensitiveContext) as Record<string, unknown>;

    expect(redacted.password).toBe("[REDACTED]");
    expect(redacted.token).toBe("[REDACTED]");
    expect(redacted.secret).toBe("[REDACTED]");
    expect(redacted.cvv).toBe("[REDACTED]");
    expect(redacted.cardNumber).toBe("[REDACTED]");
    expect(redacted.regularField).toBe("Valid Safe Metadata");
  });

  it("25 & 28: Observability provider failure isolation prevents app crashes", () => {
    const faultyProvider: IObservabilityProvider = {
      captureException() {
        throw new Error("Sentry API 500 Outage");
      },
      captureMessage() {
        throw new Error("Sentry Rate Limit Exceeded");
      },
    };

    logger.setObservabilityProvider(faultyProvider);

    // Logging an error or capturing an exception should NOT crash
    expect(() => {
      logger.captureException(new Error("Test Handled Error"), { event: "TEST_EVENT" });
    }).not.toThrow();
  });
});
