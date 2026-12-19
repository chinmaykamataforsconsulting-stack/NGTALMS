# NextGen Testing Academy (NGTA) LMS - Scheduler Operations Runbook

**Document Version:** 1.0  
**Phase:** Phase 23 — Production Rate Limiting, Scheduler, Observability & Operational Monitoring  
**Date:** August 31, 2026  

---

## 1. Scheduler Lifecycle & Endpoints

The NGTA LMS scheduler executes automated background cron jobs via authenticated HTTP triggers:
- **Endpoint:** `POST /api/v1/cron/reminders`
- **Authentication:** `Authorization: Bearer <CRON_SECRET>`
- **Cadence:** Hourly (`0 * * * *`)
- **Operations:** Dispatches 24-hour and 1-hour reminders for upcoming live workshops.

---

## 2. Idempotency & Suppression Rules

- **Deterministic Keys:** `session-reminder-24h-{sessionId}-{userId}`
- **Cancellation Suppression:** Cancelled sessions (`status === "CANCELLED"`) and cancelled registrations are excluded from reminder processing.
- **Partial Failure Resilience:** An error sending an email to a single learner is recorded in `errors[]` while the scheduler continues processing all remaining attendees.

---

## 3. Incident Management & Recovery

1. **Trigger Timeout or 504:**
   - Because all dispatches are tagged with deterministic database idempotency keys, re-triggering the endpoint manually or via scheduler is 100% safe and will not send duplicate messages.
2. **Missing CRON_SECRET:**
   - Requests without a valid bearer token return HTTP 401 Unauthorized. Verify secret consistency between Cloud Scheduler and server environment variables.
