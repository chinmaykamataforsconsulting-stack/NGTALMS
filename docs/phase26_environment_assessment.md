# NextGen Testing Academy (NGTA) LMS - Phase 26 Environment & Provider Assessment

**Document Version:** 1.0  
**Phase:** Phase 26 — Production Environment Provisioning, Deployment Validation & Real-World Go-Live Readiness  
**Date:** August 31, 2026  

---

## 1. Environment Topology & Provider Audit

The NGTA LMS runtime is structured into 4 distinct execution environments: `development`, `test`, `staging`, and `production`.

### Provider Resolution Matrix:

| Domain Subsystem | Development Mode | Staging Mode | Production Mode | Production Resolution Policy |
| :--- | :--- | :--- | :--- | :--- |
| **Payment Gateway** | `MockPaymentProvider` | Razorpay Sandbox | `RazorpayPaymentProvider` | Active when `RAZORPAY_KEY_SECRET` is configured. `ENABLE_MOCK_PAYMENTS` is ignored in production. |
| **Email Delivery** | Console / Mock Email | Resend Sandbox | `ResendEmailProvider` | Active when `RESEND_API_KEY` is configured. |
| **WhatsApp Messages** | Mock WhatsApp Output | Meta Sandbox Number | `MetaWhatsAppProvider` | Active when `WHATSAPP_ACCESS_TOKEN` is configured. |
| **Virtual Classroom** | `MockMeetingProvider` | Zoom Sandbox App | `ZoomMeetingProvider` | Active when `ZOOM_CLIENT_SECRET` is configured with Server-to-Server OAuth. |
| **Rate Limiting** | In-Memory Sliding Window | Upstash Redis REST | `UpstashRedisRateLimitProvider` | Active when `UPSTASH_REDIS_REST_URL` & `TOKEN` are configured. |
| **Error Monitoring** | Console Structured Log | Sentry Staging | `SentryObservabilityProvider` | Active when `NEXT_PUBLIC_SENTRY_DSN` is configured. |
| **Database Lifecycle** | SQLite / Local PostgreSQL | PostgreSQL Staging | Managed PostgreSQL (PITR) | `prisma migrate deploy` enforced. `migrate reset` strictly blocked. |
