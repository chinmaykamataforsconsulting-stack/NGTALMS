# NextGen Testing Academy (NGTA) LMS - Production Rate Limiting Readiness

**Document Version:** 1.0  
**Phase:** Phase 23 — Production Rate Limiting, Scheduler, Observability & Operational Monitoring  
**Date:** August 31, 2026  

---

## 1. Architecture & Policy Overview

The NGTA LMS rate limiting architecture uses a distributed provider model (`UpstashRedisRateLimitProvider`) backed by Upstash Redis REST API in production, with an in-memory sliding window provider for testing and development.

$$\text{Client Request} \longrightarrow \text{RateLimitService.check(category, key)} \longrightarrow \text{Upstash Redis REST API} \longrightarrow \text{429 or Permit}$$

---

## 2. Policy Matrix

| Category | Limit | Window | Key Strategy | Fail-Safe Strategy |
| :--- | :--- | :--- | :--- | :--- |
| `AUTHENTICATION` | 5 req | 60s | `auth:{ip}` | Fail open with structured warning & telemetry |
| `PAYMENT` | 10 req | 60s | `pay:{ip}` | Fail open with structured warning & telemetry |
| `PUBLIC_API` | 60 req | 60s | `api:{ip}` | Fail open with warning |
| `COMMUNITY` | 20 req | 60s | `community:{userId}` | Fail open with warning |
| `ADMIN` | 40 req | 60s | `admin:{userId}` | Fail open with warning |
| `WEBHOOK` | 120 req | 60s | `webhook:{ip}` | Fail open with warning |

---

## 3. Production Configuration Checklist

- [ ] Create an Upstash Redis database (Global Multi-Region).
- [ ] Configure `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` in cloud secret manager.
- [ ] Verify HTTP 429 response formatting on threshold breaches.
