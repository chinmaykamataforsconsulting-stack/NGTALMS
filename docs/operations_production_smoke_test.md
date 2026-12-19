# NextGen Testing Academy (NGTA) LMS - Operations Production Smoke Test Plan

**Document Version:** 1.0  
**Phase:** Phase 23 — Production Rate Limiting, Scheduler, Observability & Operational Monitoring  
**Date:** August 31, 2026  

---

## 1. Automated Test Matrix

| Test Suite | File | Tests | Coverage |
| :--- | :--- | :--- | :--- |
| **Operations Infrastructure** | `tests/operations-infrastructure.test.ts` | 5 tests | Rate limiting thresholds/expiry, category policies, scheduler execution, idempotency, correlation IDs, sensitive data redaction, Sentry failure isolation |
| **Infrastructure Integrations** | `tests/infrastructure-integrations.test.ts` | 7 tests | Scheduler telemetry, health checks, admin readiness, rate limiting fallback |

---

## 2. Sandbox & Live Verification Steps

1. **Rate Limiting Burst Test:**
   - Execute 6 rapid POST requests to `/api/v1/auth/login`.
   - Verify 6th request returns HTTP 429 `{ success: false, error: "Too many login attempts" }`.
2. **Cron Scheduler Test:**
   - Invoke `POST /api/v1/cron/reminders` with `Authorization: Bearer <CRON_SECRET>`.
   - Verify 200 OK with execution metrics and 0 duplicate messages on re-trigger.
3. **Health & Readiness Diagnostic Test:**
   - Invoke `GET /api/health`; verify lightweight 200 OK `{ status: "ok" }`.
   - Invoke `GET /api/v1/admin/readiness` as Admin; verify non-leaking capability diagnostic report.
