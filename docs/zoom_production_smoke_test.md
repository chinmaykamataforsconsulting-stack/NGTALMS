# NextGen Testing Academy (NGTA) LMS - Zoom Production Smoke Test Plan

**Document Version:** 1.0  
**Phase:** Phase 22 — Production Zoom Virtual Classroom, Meeting Lifecycle & Webhook Integration  
**Date:** August 31, 2026  

---

## 1. Automated Test Matrix

| Test Suite | File | Tests | Coverage |
| :--- | :--- | :--- | :--- |
| **Zoom Production** | `tests/zoom-production.test.ts` | 5 tests | Creation, update, cancellation, private URL protection, join authorization, HMAC-SHA256 signature verification, webhook attendance, audit logging |
| **Live Training** | `tests/live-training.test.ts` | 4 tests | Capacity enforcement, registration idempotency, meeting provider abstraction |

---

## 2. Sandbox & Live Verification Steps

1. **OAuth Authentication Test:**
   - Execute token grant request with test credentials; verify 200 OK and valid JWT access token.
2. **Meeting Creation Test:**
   - Create live workshop from Instructor Workspace; verify meeting is provisioned in Zoom account.
3. **Learner Join Test:**
   - Log in as registered learner; verify join link is accessible.
   - Verify unauthenticated or unregistered users receive 403 Forbidden / null meetingUrl.
4. **Webhook Attendance Test:**
   - Send test `meeting.participant_joined` webhook from Zoom Marketplace.
   - Verify learner attendance updated in database and +20 XP awarded in Gamification profile.
