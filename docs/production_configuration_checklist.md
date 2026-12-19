# NextGen Testing Academy (NGTA) LMS - Production Configuration Checklist

**Document Version:** 1.0  
**Phase:** Phase 19 — Production Infrastructure Foundation & External Integration Readiness  
**Date:** August 31, 2026  

---

## 1. Overview & Security Mandate

This document specifies the exact configuration checklist required to take the NGTA LMS codebase into a live, production-grade cloud deployment.

> [!WARNING]
> Never commit actual secret keys, API tokens, or production database credentials to source control. All production values must be provisioned via secret managers (e.g. AWS Secrets Manager, Vercel Environment Variables, or HashiCorp Vault).

---

## 2. Infrastructure & Provider Configuration Matrix

| Component | Target Service | Environment Variable | Configuration Location | Verification Method | Launch Blocker? |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Database** | Managed PostgreSQL (Supabase / AWS RDS) | `DATABASE_URL` | Cloud Secret Store | `GET /api/health` returns `database: HEALTHY` | **YES** |
| **Authentication** | 256-bit Random Secret | `JWT_SECRET` | Vercel / App Runner | JWT signing and validation tests | **YES** |
| **Payments** | Razorpay Live Gateway | `NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Secret Store | Razorpay Test/Live signature verification | **YES** |
| **Payment Webhooks** | Razorpay Webhook Endpoint | `RAZORPAY_WEBHOOK_SECRET` | Razorpay Dashboard & Env | Send test `payment.captured` payload to `/api/v1/commerce/webhooks/razorpay` | **YES** |
| **Transactional Email** | Resend API | `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS` | Resend Dashboard & Env | Domain DNS SPF/DKIM verification & test send | **YES** |
| **Transactional WhatsApp** | Meta Cloud API | `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID` | Meta Business Suite & Env | Dispatch template test via Meta Graph API | Optional |
| **Virtual Classroom** | Zoom Server-to-Server OAuth | `ZOOM_ACCOUNT_ID`, `ZOOM_CLIENT_ID`, `ZOOM_CLIENT_SECRET` | Zoom Marketplace & Env | Create test live workshop session | Optional |
| **Rate Limiting** | Upstash / Redis | `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Upstash Console & Env | 6th rapid auth request returns 429 | Recommended |
| **Background Cron** | Vercel Cron / Cloud Scheduler | `CRON_SECRET` | Vercel Project Settings & Env | Trigger `POST /api/v1/cron/reminders` with Bearer auth | Recommended |
| **Observability** | Sentry Error Tracking | `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_AUTH_TOKEN` | Sentry Project Settings | Trigger test error event | Recommended |
| **Asset Storage** | AWS S3 / Cloudflare R2 | `STORAGE_BUCKET_NAME`, `STORAGE_ACCESS_KEY_ID` | Cloud Console & Env | Upload / stream certificate PDF & course assets | Optional |

---

## 3. Production Verification Procedure

1. **Check Readiness Endpoint:**
   - Execute `GET /api/v1/admin/readiness` as an authenticated Admin.
   - Confirm that core items (`database`, `authentication`, `paymentsRazorpay`, `emailResend`) report `CONFIGURED`.
2. **Execute Non-Destructive Smoke Test:**
   - Follow [`docs/production_smoke_test_plan.md`](file:///e:/NextGen%20LMS/docs/production_smoke_test_plan.md).
3. **Verify Observability Stream:**
   - Verify that structured logs flow to standard output and Sentry captures unhandled exceptions without leaking sensitive credentials or PII.
