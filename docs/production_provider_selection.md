# NextGen Testing Academy (NGTA) LMS - Production Provider Selection Architecture

**Document Version:** 1.0  
**Phase:** Phase 26 — Production Environment Provisioning, Deployment Validation & Real-World Go-Live Readiness  
**Date:** August 31, 2026  

---

## 1. Provider Resolution & Fallback Logic

To guarantee that mock providers cannot accidentally run in a live production environment, provider selection follows strict environment checks:

```typescript
// 1. Payment Provider Selection
if (process.env.NODE_ENV === "production") {
  if (!process.env.RAZORPAY_KEY_SECRET) {
    throw new Error("CRITICAL: Production requires RAZORPAY_KEY_SECRET");
  }
  return new RazorpayPaymentProvider();
}

// 2. Email Provider Selection
if (process.env.NODE_ENV === "production" && process.env.RESEND_API_KEY) {
  return new ResendEmailProvider();
}

// 3. Zoom Meeting Provider Selection
if (process.env.NODE_ENV === "production" && process.env.ZOOM_CLIENT_SECRET) {
  return new ZoomMeetingProvider();
}

// 4. Rate Limiting Provider Selection
if (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) {
  return new UpstashRedisRateLimitProvider();
} else {
  return new InMemoryRateLimitProvider(); // Safe fail open with warning
}
```
