# NextGen Testing Academy (NGTA) LMS - Production Smoke Test Plan

**Document Version:** 1.0  
**Phase:** Phase 19 — Production Infrastructure Foundation & External Integration Readiness  
**Date:** August 31, 2026  

---

## 1. Objective

To validate the primary end-to-end user journeys in a live pre-production or staging deployment using non-destructive verification procedures.

---

## 2. Core Journey Smoke Tests

### Test 1: System Health & Diagnostic Endpoints
- **Action:** Send `GET /api/health`
- **Expected Outcome:** HTTP 200, JSON `{ status: "UP", components: { application: "UP", database: "HEALTHY" } }`.
- **Action:** Send `GET /api/v1/admin/readiness` with Admin session cookie.
- **Expected Outcome:** HTTP 200, JSON readiness assessment of all configured external capabilities without exposing secrets.

### Test 2: Learner Authentication & Course Discovery
- **Action:** Register new test learner account via `POST /api/v1/auth/register`.
- **Action:** Authenticate via `POST /api/v1/auth/login`. Verify `ngta_session` cookie is received with `HttpOnly`, `SameSite=Lax`, and `Path=/`.
- **Action:** Navigate to `/courses` and inspect catalog rendering.

### Test 3: Checkout & Authoritative Payment Verification
- **Action:** Create course order via `POST /api/v1/commerce/order/checkout`.
- **Expected Outcome:** Order created in `INITIATED` status with server-calculated price (no client tampering possible).
- **Action:** Execute test sandbox verification with Razorpay Test Keys via `POST /api/v1/commerce/order/verify`.
- **Expected Outcome:** Payment verified, status changes to `SUCCESS`, enrollment record created, receipt email dispatched.

### Test 4: Learning Progress, Quiz & Certificate Eligibility
- **Action:** Mark lessons complete in `/app/learning/[slug]`.
- **Action:** Submit module quiz answers via `POST /api/v1/quizzes/[id]/submit`.
- **Expected Outcome:** Quiz score calculated server-side. Passed score triggers enrollment completion.
- **Action:** Verify certificate issuance via `CertificateService.evaluateEligibility()`.
- **Action:** Navigate to public verification page `/verify-certificate/[id]` to inspect public credential badge.

### Test 5: Community & Discussion Collaboration
- **Action:** Create channel post via `POST /api/v1/community/posts`.
- **Expected Outcome:** HTML content is sanitized, gamification XP awarded, post visible in feed.

### Test 6: Rate Limiting & Throttling
- **Action:** Send 6 rapid authentication requests with same identifier.
- **Expected Outcome:** 6th request receives HTTP 429 Too Many Requests.
