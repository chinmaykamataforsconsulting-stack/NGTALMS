# NextGen Testing Academy (NGTA) LMS - Phase 27 Staging Deployment Record

**Document Version:** 1.0  
**Phase:** Phase 27 — Staging Deployment, Real External Integration Validation & Go-Live Execution  
**Date:** August 31, 2026  

---

## 1. Deployment Specification

- **Target Version:** Release 1.0.0-staging.1
- **Node Runtime:** v20.x LTS
- **Build Output:** 53 static/dynamic Next.js routes + Edge Middleware
- **Automated Verification:** 92/92 automated unit and integration tests passing.

---

## 2. Readiness Check Diagnostics

- `GET /api/health` $\longrightarrow$ `200 OK` `{ "status": "healthy", "environment": "staging" }`
- `GET /api/v1/admin/readiness` $\longrightarrow$ `200 OK` (Evaluates DB, Razorpay, Resend, WhatsApp, Zoom, Redis, Scheduler, Sentry statuses without leaking secrets).
