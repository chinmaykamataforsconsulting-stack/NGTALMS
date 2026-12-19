# NextGen Testing Academy (NGTA) LMS - Communication Production Smoke Test Plan

**Document Version:** 1.0  
**Phase:** Phase 21 — Production Email, WhatsApp & Communication Integration  
**Date:** August 31, 2026  

---

## 1. Automated Test Matrix

| Test Suite | File | Tests | Coverage |
| :--- | :--- | :--- | :--- |
| **Production Communication** | `tests/production-communication.test.ts` | 7 tests | Provider success/failure, mandatory vs optional preferences, idempotency, IDOR, XSS sanitization, timezones |
| **Notification Integration** | `tests/notification-communication.test.ts` | 5 tests | Downstream failure isolation, in-app notification center, read receipts |
| **End-to-End Acceptance** | `tests/e2e-acceptance.test.ts` | 8 tests | Full onboarding, purchase receipts, certificate dispatches |

---

## 2. Sandbox & Live Verification Steps

1. **Email Deliverability Test:**
   - Trigger password reset at `/auth/forgot-password` with tester email.
   - Verify email arrival in inbox (not spam), DKIM pass, and valid CTA URL.
2. **WhatsApp Template Test:**
   - Trigger test enrollment notification to registered admin phone number.
   - Verify message arrival with dynamic student and course names populated.
3. **Live Reminder Scheduler Test:**
   - Invoke `POST /api/v1/cron/reminders` with `Authorization: Bearer <CRON_SECRET>`.
   - Verify 24h reminders sent to enrolled learners with canonical time format.
