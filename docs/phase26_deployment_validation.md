# NextGen Testing Academy (NGTA) LMS - Phase 26 Deployment Validation & Health Verification

**Document Version:** 1.0  
**Phase:** Phase 26 — Production Environment Provisioning, Deployment Validation & Real-World Go-Live Readiness  
**Date:** August 31, 2026  

---

## 1. 12-Step Production Deployment Protocol

1. **Infrastructure Provisioning:** Verify Managed PostgreSQL database, Upstash Redis cluster, and Cloud Storage buckets.
2. **Environment Variable Injection:** Inject secrets via AWS Secrets Manager / Vercel Environment Configuration.
3. **Application Build:** Execute `npm test` and `npx next build`.
4. **Database Schema Deployment:** Run `prisma migrate deploy` with pre-flight check.
5. **Readiness Probe:** Call `GET /api/v1/admin/readiness` with Admin session to verify capabilities.
6. **Health Probe:** Call `GET /api/health` to confirm server status.
7. **Public Website Verification:** Verify Homepage, Course Catalog, and SEO tags.
8. **Authentication Verification:** Test user login and token generation.
9. **Academics & Course Player:** Verify video player and quiz engine.
10. **External Integrations:** Verify Razorpay checkout modal, Resend email dispatch, and Zoom meeting links.
11. **Telemetry & Log Stream:** Verify correlation IDs and credential redaction.
12. **Enable Production Ingress:** Direct live DNS traffic to the deployment.

---

## 2. Health & Readiness Endpoint Verification

- **Health Endpoint:** `GET /api/health` returns `200 OK` `{ "status": "healthy", "timestamp": "...", "environment": "production" }` without leaking internal credentials.
- **Admin Readiness Endpoint:** `GET /api/v1/admin/readiness` verifies DB, Razorpay, Resend, WhatsApp, Zoom, Redis, Scheduler, and Sentry readiness.
